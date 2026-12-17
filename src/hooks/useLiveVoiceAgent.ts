import { useState, useRef, useCallback, useEffect } from 'react';
import type { LivePlaceData } from '../types/pharmacy';
import type {
  TranscriptEntry,
  VoiceAgentStatus,
  VoiceName,
  WebsiteToolAction,
} from '../types/voiceAgent';

function downsampleTo16k(input: Float32Array, inputSampleRate: number): Float32Array {
  if (inputSampleRate === 16000) return input;
  const ratio = inputSampleRate / 16000;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const start = i * ratio;
    const idx = Math.floor(start);
    const frac = start - idx;
    const s0 = input[idx] ?? 0;
    const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
    result[i] = s0 + (s1 - s0) * frac;
  }
  return result;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function pcm16Base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const out = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * 3.2);
}

function nowTimeLabel(): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
}

function formatActionLabel(action: WebsiteToolAction): string {
  switch (action.name) {
    case 'scrollToSection': {
      const names: Record<string, string> = {
        top: 'Top of Page',
        services: 'Clinical Services',
        location: 'Map & Opening Hours',
        reviews: 'Google Reviews',
        consultation: 'Consultation & EPS Desk',
      };
      return `Navigated to ${names[action.args.section] ?? action.args.section}`;
    }
    case 'selectPharmacyService':
      return `Selected service in booking desk`;
    case 'prefillConsultationForm':
      return `Pre-filled ${
        action.args.mode === 'prescription' ? 'prescription' : 'consultation'
      } request form`;
    case 'openMapDirections':
      return action.args.originQuery
        ? `Plotted route from ${action.args.originQuery}`
        : `Opened ${
            action.args.viewMode === 'streetview' ? 'Street View Storefront' : 'Map View'
          }`;
    default:
      return 'Updated page';
  }
}

interface UseLiveVoiceAgentOptions {
  placeData: LivePlaceData | null;
  onToolAction: (action: WebsiteToolAction) => void;
}

export function useLiveVoiceAgent({ placeData, onToolAction }: UseLiveVoiceAgentOptions) {
  const [status, setStatus] = useState<VoiceAgentStatus>('idle');
  const [voiceName, setVoiceName] = useState<VoiceName>('Kore');
  const [micMuted, setMicMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [hasMic, setHasMic] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const outputGainRef = useRef<GainNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const nextStartTimeRef = useRef<number>(0);

  const micMutedRef = useRef(micMuted);
  const speakerMutedRef = useRef(speakerMuted);
  const placeDataRef = useRef(placeData);
  const onToolActionRef = useRef(onToolAction);
  const activeInputMsgIdRef = useRef<string | null>(null);
  const activeOutputMsgIdRef = useRef<string | null>(null);

  useEffect(() => {
    micMutedRef.current = micMuted;
  }, [micMuted]);

  useEffect(() => {
    speakerMutedRef.current = speakerMuted;
    if (outputGainRef.current && outputCtxRef.current) {
      outputGainRef.current.gain.setValueAtTime(
        speakerMuted ? 0 : 1,
        outputCtxRef.current.currentTime
      );
    }
  }, [speakerMuted]);

  useEffect(() => {
    placeDataRef.current = placeData;
  }, [placeData]);

  useEffect(() => {
    onToolActionRef.current = onToolAction;
  }, [onToolAction]);

  const stopPlayback = useCallback(() => {
    activeSourcesRef.current.forEach((node) => {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Node may already have ended
      }
    });
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const teardownResources = useCallback(() => {
    stopPlayback();

    if (processorRef.current) {
      try {
        processorRef.current.onaudioprocess = null;
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }

    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
        // Ignore
      }
      sourceRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
      outputGainRef.current = null;
    }

    if (wsRef.current) {
      const sock = wsRef.current;
      wsRef.current = null;
      if (sock.readyState === WebSocket.OPEN || sock.readyState === WebSocket.CONNECTING) {
        try {
          sock.close();
        } catch {
          // Ignore
        }
      }
    }

    activeInputMsgIdRef.current = null;
    activeOutputMsgIdRef.current = null;
    setHasMic(false);
    setAudioLevel(0);
  }, [stopPlayback]);

  useEffect(() => {
    return () => {
      teardownResources();
    };
  }, [teardownResources]);

  const appendTranscriptChunk = useCallback(
    (role: 'user' | 'agent', chunk: string) => {
      const text = chunk;
      if (!text.trim()) return;

      const refToUse = role === 'user' ? activeInputMsgIdRef : activeOutputMsgIdRef;
      const otherRef = role === 'user' ? activeOutputMsgIdRef : activeInputMsgIdRef;
      otherRef.current = null;

      if (refToUse.current) {
        const targetId = refToUse.current;
        setTranscript((prev) =>
          prev.map((entry) =>
            entry.id === targetId
              ? { ...entry, text: `${entry.text}${text}` }
              : entry
          )
        );
      } else {
        const newId = `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        refToUse.current = newId;
        setTranscript((prev) => [
          ...prev,
          {
            id: newId,
            role,
            text: text.trimStart(),
            timestamp: nowTimeLabel(),
          },
        ]);
      }
    },
    []
  );

  const playAudioChunk = useCallback((base64Audio: string) => {
    const outputCtx = outputCtxRef.current;
    const outputGain = outputGainRef.current;
    if (!outputCtx || !outputGain) return;

    if (outputCtx.state === 'suspended') {
      outputCtx.resume().catch(() => {});
    }

    const float32 = pcm16Base64ToFloat32(base64Audio);
    if (float32.length === 0) return;

    const buffer = outputCtx.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(new Float32Array(float32), 0);

    const source = outputCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(outputGain);

    const startTime = Math.max(outputCtx.currentTime, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + buffer.duration;

    activeSourcesRef.current.push(source);
    setStatus('speaking');
    setAudioLevel(computeRms(float32));

    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((n) => n !== source);
      if (activeSourcesRef.current.length === 0 && wsRef.current?.readyState === WebSocket.OPEN) {
        setStatus('listening');
        setAudioLevel(0);
      }
    };
  }, []);

  const startSession = useCallback(
    async (options?: { allowWithoutMic?: boolean }) => {
      teardownResources();
      setErrorMessage(null);
      setStatus('connecting');
      setMicMuted(false);
      micMutedRef.current = false;

      try {
        // 1. Initialize 24kHz AudioContext for model playback
        const outputCtx = new AudioContext({ sampleRate: 24000 });
        await outputCtx.resume();
        const gainNode = outputCtx.createGain();
        gainNode.gain.setValueAtTime(
          speakerMutedRef.current ? 0 : 1,
          outputCtx.currentTime
        );
        gainNode.connect(outputCtx.destination);
        outputCtxRef.current = outputCtx;
        outputGainRef.current = gainNode;
        nextStartTimeRef.current = outputCtx.currentTime;

        // 2. Capture microphone audio at 16kHz (unless explicitly listen-only mode)
        let micStream: MediaStream | null = null;
        if (!options?.allowWithoutMic) {
          if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error(
              'Microphone capture is not supported in this browser. You can still connect in text & audio mode.'
            );
          }
          try {
            micStream = await navigator.mediaDevices.getUserMedia({
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              },
            });
          } catch {
            throw new Error(
              'Microphone permission was denied or no microphone was detected. Allow microphone access or use Listen & Type mode.'
            );
          }
        }

        if (micStream) {
          streamRef.current = micStream;
          setHasMic(true);
          const inputCtx = new AudioContext({ sampleRate: 16000 });
          await inputCtx.resume();
          inputCtxRef.current = inputCtx;

          const source = inputCtx.createMediaStreamSource(micStream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          source.connect(processor);
          processor.connect(inputCtx.destination);
          sourceRef.current = source;
          processorRef.current = processor;

          processor.onaudioprocess = (event) => {
            const ws = wsRef.current;
            if (!ws || ws.readyState !== WebSocket.OPEN || micMutedRef.current) {
              return;
            }
            const raw = event.inputBuffer.getChannelData(0);
            const samples16k = downsampleTo16k(raw, inputCtx.sampleRate);
            const rms = computeRms(samples16k);
            if (activeSourcesRef.current.length === 0) {
              setAudioLevel(rms);
            }
            const base64 = float32ToPcm16Base64(samples16k);
            ws.send(JSON.stringify({ type: 'audio', data: base64 }));
          };
        }

        // 3. Open WebSocket bridge to server (/api/live-agent)
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-agent`);
        wsRef.current = ws;

        ws.onopen = () => {
          const pd = placeDataRef.current;
          ws.send(
            JSON.stringify({
              type: 'init',
              voiceName,
              placeContext: pd
                ? {
                    displayName: pd.displayName,
                    formattedAddress: pd.formattedAddress,
                    nationalPhoneNumber: pd.nationalPhoneNumber,
                    isOpenNow: pd.isOpenNow,
                    weekdayDescriptions: pd.weekdayDescriptions,
                    rating: pd.rating,
                    userRatingCount: pd.userRatingCount,
                    reviewSummary: pd.reviewSummary?.text ?? null,
                    topReviews: pd.reviews.slice(0, 4).map((r) => ({
                      author: r.authorAttribution?.displayName,
                      rating: r.rating,
                      relativeTime: r.relativePublishTimeDescription,
                      text: r.text,
                    })),
                  }
                : undefined,
            })
          );
        };

        ws.onmessage = (event) => {
          let msg: Record<string, unknown>;
          try {
            msg = JSON.parse(event.data as string) as Record<string, unknown>;
          } catch {
            return;
          }

          switch (msg.type) {
            case 'ready':
              setStatus('listening');
              break;
            case 'audio':
              if (typeof msg.data === 'string') {
                playAudioChunk(msg.data);
              }
              break;
            case 'interrupted':
              stopPlayback();
              activeOutputMsgIdRef.current = null;
              setStatus('listening');
              setAudioLevel(0);
              break;
            case 'turn_complete':
              activeOutputMsgIdRef.current = null;
              if (activeSourcesRef.current.length === 0) {
                setStatus('listening');
                setAudioLevel(0);
              }
              break;
            case 'input_transcript':
              if (typeof msg.text === 'string') {
                appendTranscriptChunk('user', msg.text);
              }
              break;
            case 'output_transcript':
              if (typeof msg.text === 'string') {
                appendTranscriptChunk('agent', msg.text);
              }
              break;
            case 'tool_action':
              if (msg.action && typeof msg.action === 'object') {
                const action = msg.action as WebsiteToolAction;
                onToolActionRef.current(action);
                setTranscript((prev) => [
                  ...prev,
                  {
                    id: `action-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    role: 'action',
                    text: formatActionLabel(action),
                    timestamp: nowTimeLabel(),
                  },
                ]);
              }
              break;
            case 'error':
              setErrorMessage(
                typeof msg.message === 'string'
                  ? msg.message
                  : 'Unable to connect to the live voice agent.'
              );
              setStatus('error');
              teardownResources();
              break;
            case 'closed':
              setStatus((curr) => (curr === 'error' ? 'error' : 'idle'));
              teardownResources();
              break;
          }
        };

        ws.onerror = () => {
          setErrorMessage('WebSocket connection interrupted. Please try again.');
          setStatus('error');
          teardownResources();
        };

        ws.onclose = () => {
          setStatus((curr) => (curr === 'error' || curr === 'idle' ? curr : 'idle'));
        };
      } catch (err) {
        teardownResources();
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to start voice session.'
        );
        setStatus('error');
      }
    },
    [appendTranscriptChunk, playAudioChunk, stopPlayback, teardownResources, voiceName]
  );

  const endSession = useCallback(() => {
    teardownResources();
    setStatus('idle');
  }, [teardownResources]);

  const prevInteractionIdRef = useRef<string | null>(null);

  const sendTextMessage = useCallback(async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      activeInputMsgIdRef.current = null;
      activeOutputMsgIdRef.current = null;
      setTranscript((prev) => [
        ...prev,
        {
          id: `user-${Date.now()}`,
          role: 'user',
          text: clean,
          timestamp: nowTimeLabel(),
        },
      ]);
      ws.send(JSON.stringify({ type: 'text', text: clean }));
      return;
    }

    // Standalone conversational AI chat via /api/chat
    activeInputMsgIdRef.current = null;
    activeOutputMsgIdRef.current = null;
    setTranscript((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        role: 'user',
        text: clean,
        timestamp: nowTimeLabel(),
      },
    ]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          previousInteractionId: prevInteractionIdRef.current,
          placeContext: placeDataRef.current
            ? {
                displayName: placeDataRef.current.displayName,
                formattedAddress: placeDataRef.current.formattedAddress,
                nationalPhoneNumber: placeDataRef.current.nationalPhoneNumber,
                isOpenNow: placeDataRef.current.isOpenNow,
                weekdayDescriptions: placeDataRef.current.weekdayDescriptions,
                rating: placeDataRef.current.rating,
                userRatingCount: placeDataRef.current.userRatingCount,
                reviewSummary: placeDataRef.current.reviewSummary?.text ?? null,
                topReviews: placeDataRef.current.reviews.slice(0, 4).map((r) => ({
                  author: r.authorAttribution?.displayName,
                  rating: r.rating,
                  relativeTime: r.relativePublishTimeDescription,
                  text: r.text,
                })),
              }
            : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to get chat response');
      }

      if (data.interactionId) {
        prevInteractionIdRef.current = data.interactionId;
      }

      if (data.reply) {
        setTranscript((prev) => [
          ...prev,
          {
            id: `agent-${Date.now()}`,
            role: 'agent',
            text: data.reply,
            timestamp: nowTimeLabel(),
          },
        ]);
      }

      if (Array.isArray(data.toolActions)) {
        for (const action of data.toolActions) {
          onToolActionRef.current(action as WebsiteToolAction);
          setTranscript((prev) => [
            ...prev,
            {
              id: `action-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              role: 'action',
              text: formatActionLabel(action as WebsiteToolAction),
              timestamp: nowTimeLabel(),
            },
          ]);
        }
      }
    } catch (err) {
      setTranscript((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'agent',
          text:
            err instanceof Error
              ? err.message
              : 'Sorry, I am having trouble connecting right now. Please call our direct desk.',
          timestamp: nowTimeLabel(),
        },
      ]);
    }
  }, []);

  const clearTranscript = useCallback(() => {
    setTranscript([]);
  }, []);

  return {
    status,
    voiceName,
    setVoiceName,
    micMuted,
    setMicMuted,
    speakerMuted,
    setSpeakerMuted,
    hasMic,
    audioLevel,
    errorMessage,
    transcript,
    startSession,
    endSession,
    sendTextMessage,
    clearTranscript,
  };
}
