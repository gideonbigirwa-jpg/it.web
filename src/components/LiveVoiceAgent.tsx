import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  VolumeX,
  Send,
  ChevronDown,
  AudioLines,
  CheckCircle2,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import type {
  TranscriptEntry,
  VoiceAgentStatus,
  VoiceName,
} from '../types/voiceAgent';

interface LiveVoiceAgentProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  status: VoiceAgentStatus;
  voiceName: VoiceName;
  onVoiceChange: (voice: VoiceName) => void;
  micMuted: boolean;
  onToggleMicMute: () => void;
  speakerMuted: boolean;
  onToggleSpeakerMute: () => void;
  hasMic: boolean;
  audioLevel: number;
  errorMessage: string | null;
  transcript: TranscriptEntry[];
  onStartCall: (options?: { allowWithoutMic?: boolean }) => void;
  onEndCall: () => void;
  onSendText: (text: string) => void;
  onClearTranscript: () => void;
}

const VOICE_OPTIONS: Array<{ value: VoiceName; label: string }> = [
  { value: 'Kore', label: 'Kore · Warm Clinical' },
  { value: 'Zephyr', label: 'Zephyr · Friendly' },
  { value: 'Charon', label: 'Charon · Calm' },
  { value: 'Puck', label: 'Puck · Upbeat' },
  { value: 'Fenrir', label: 'Fenrir · Clear' },
];

const QUICK_PROMPTS = [
  'Are you open right now?',
  'Tell me about Pharmacy First',
  'Show me your Google reviews',
  'Directions from Liverpool Lime Street',
];

const BAR_WEIGHTS = [0.35, 0.65, 0.9, 0.55, 1.0, 0.7, 0.85, 0.5, 0.35];

function WaveformBars({
  level,
  active,
  speaking,
}: {
  level: number;
  active: boolean;
  speaking: boolean;
}) {
  return (
    <div
      className="flex items-center justify-center gap-1 h-8"
      aria-hidden="true"
    >
      {BAR_WEIGHTS.map((weight, idx) => {
        const dynamicPct = active
          ? Math.max(18, Math.min(100, 18 + level * 82 * weight))
          : 18;
        return (
          <span
            key={idx}
            className={`w-1 rounded-sm transition-all duration-75 ${
              speaking
                ? 'bg-emerald-300'
                : active
                  ? 'bg-teal-300'
                  : 'bg-white/25'
            }`}
            style={{ height: `${dynamicPct}%` }}
          />
        );
      })}
    </div>
  );
}

export function LiveVoiceAgent({
  isOpen,
  onOpenChange,
  status,
  voiceName,
  onVoiceChange,
  micMuted,
  onToggleMicMute,
  speakerMuted,
  onToggleSpeakerMute,
  hasMic,
  audioLevel,
  errorMessage,
  transcript,
  onStartCall,
  onEndCall,
  onSendText,
  onClearTranscript,
}: LiveVoiceAgentProps) {
  const [textInput, setTextInput] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const isConnected = status === 'listening' || status === 'speaking';
  const isConnecting = status === 'connecting';

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript, isOpen]);

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = textInput.trim();
    if (!clean) return;
    onSendText(clean);
    setTextInput('');
  };

  const statusLabel = (() => {
    if (status === 'connecting') return 'Connecting to live agent...';
    if (status === 'speaking') return 'Agent speaking';
    if (status === 'listening') {
      if (!hasMic) return 'Connected · Listen & Type';
      return micMuted ? 'Microphone muted' : 'Listening · Speak naturally';
    }
    if (status === 'error') return 'Connection attention needed';
    return 'Ready for live voice conversation';
  })();

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            key="voice-console"
            aria-label="Sedem Pharmacy Live Voice Receptionist"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-[calc(100vw-2.5rem)] sm:w-[416px] max-h-[82vh] bg-white border border-slate-200 rounded-2xl shadow-2xl shadow-slate-950/20 overflow-hidden flex flex-col"
          >
            {/* Emerald Apothecary Console Header */}
            <div className="bg-[#052925] text-white p-5 border-b border-white/10">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold text-emerald-200 tracking-[0.02em]">
                    Live Talking Website Agent
                  </p>
                  <h2 className="font-display text-xl font-medium text-white mt-0.5">
                    Sedem Receptionist
                  </h2>
                  <p className="text-xs text-slate-200/90 mt-1">{statusLabel}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  {transcript.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearTranscript}
                      aria-label="Clear transcript"
                      title="Clear transcript"
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    aria-label="Minimise live voice agent"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <ChevronDown className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Waveform & Voice Selector */}
              <div className="mt-4 bg-white/[0.06] border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
                <WaveformBars
                  level={audioLevel}
                  active={isConnected && (!micMuted || status === 'speaking')}
                  speaking={status === 'speaking'}
                />

                <div className="flex items-center gap-2 shrink-0">
                  <label htmlFor="voice-select" className="sr-only">
                    Agent voice
                  </label>
                  <select
                    id="voice-select"
                    value={voiceName}
                    disabled={isConnected || isConnecting}
                    onChange={(e) => onVoiceChange(e.target.value as VoiceName)}
                    className="bg-[#073630] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-emerald-300"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Primary Call Controls */}
              <div className="mt-3 flex items-center gap-2">
                {!isConnected && !isConnecting ? (
                  <button
                    type="button"
                    onClick={() => onStartCall()}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-950 bg-white hover:bg-emerald-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Mic className="w-4 h-4 text-teal-800" aria-hidden="true" />
                    <span>Start Voice Call</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onEndCall}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <PhoneOff className="w-4 h-4" aria-hidden="true" />
                      <span>End Call</span>
                    </button>

                    {hasMic && (
                      <button
                        type="button"
                        onClick={onToggleMicMute}
                        aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                        title={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                        className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border transition-colors ${
                          micMuted
                            ? 'bg-amber-500/20 border-amber-300/40 text-amber-200'
                            : 'bg-white/10 border-white/15 text-white hover:bg-white/15'
                        }`}
                      >
                        {micMuted ? (
                          <MicOff className="w-4 h-4" />
                        ) : (
                          <Mic className="w-4 h-4" />
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={onToggleSpeakerMute}
                      aria-label={speakerMuted ? 'Unmute agent audio' : 'Mute agent audio'}
                      title={speakerMuted ? 'Unmute agent audio' : 'Mute agent audio'}
                      className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border transition-colors ${
                        speakerMuted
                          ? 'bg-amber-500/20 border-amber-300/40 text-amber-200'
                          : 'bg-white/10 border-white/15 text-white hover:bg-white/15'
                      }`}
                    >
                      {speakerMuted ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Transcript & Interactive Prompts Body */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 min-h-[220px] max-h-[340px]"
            >
              {errorMessage && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-2.5 text-xs text-amber-900">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="leading-relaxed">{errorMessage}</p>
                  </div>
                  {errorMessage.toLowerCase().includes('microphone') && (
                    <button
                      type="button"
                      onClick={() => onStartCall({ allowWithoutMic: true })}
                      className="w-full py-2 px-3 text-xs font-semibold text-teal-900 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg transition-colors"
                    >
                      Connect in Listen &amp; Type Mode
                    </button>
                  )}
                </div>
              )}

              {transcript.length === 0 ? (
                <div className="space-y-3 py-1">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Ask questions or start a voice call about opening hours, NHS Pharmacy First consultations, repeat prescriptions, patient reviews, or directions — I can also navigate the site and pre-fill forms for you.
                  </p>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Try asking:
                    </p>
                    <div className="grid grid-cols-1 gap-1.5">
                      {QUICK_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => onSendText(prompt)}
                          className="text-left px-3 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-700/40 rounded-lg transition-colors"
                        >
                          &ldquo;{prompt}&rdquo;
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                transcript.map((entry) => {
                  if (entry.role === 'action') {
                    return (
                      <div
                        key={entry.id}
                        className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                        <span className="font-medium flex-1">{entry.text}</span>
                        <span className="font-mono text-[10px] text-emerald-700">
                          {entry.timestamp}
                        </span>
                      </div>
                    );
                  }

                  const isUser = entry.role === 'user';
                  return (
                    <div
                      key={entry.id}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-2 mb-1 px-1 text-[11px] text-slate-500">
                        <span className="font-semibold text-slate-700">
                          {isUser ? 'You' : 'Sedem Agent'}
                        </span>
                        <span className="font-mono">{entry.timestamp}</span>
                      </div>
                      <div
                        className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                          isUser
                            ? 'bg-[#052925] text-white'
                            : 'bg-white border border-slate-200 text-slate-800 shadow-xs'
                        }`}
                      >
                        {entry.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Text Input + Safety Footer */}
            <div className="border-t border-slate-200 bg-white p-3 space-y-2">
              <form onSubmit={handleTextSubmit} className="flex items-center gap-2">
                <label htmlFor="live-agent-text" className="sr-only">
                  Type a message to the live agent
                </label>
                <input
                  id="live-agent-text"
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Type a question or name/GP details..."
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                <button
                  type="submit"
                  disabled={!textInput.trim()}
                  aria-label="Send message to live agent"
                  className="inline-flex items-center justify-center w-9 h-9 bg-teal-800 hover:bg-teal-900 disabled:opacity-45 text-white rounded-lg transition-colors shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
              <p className="text-[11px] text-slate-500 text-center">
                AI pharmacy receptionist · For urgent emergencies call NHS 111 or 999.
              </p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Minimised Floating Dock Launcher */}
      {!isOpen && (
        <div className="flex items-center gap-2">
          {isConnected && (
            <button
              type="button"
              onClick={onEndCall}
              aria-label="End live voice call"
              className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-red-600 hover:bg-red-700 text-white shadow-xl transition-colors"
            >
              <PhoneOff className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenChange(true)}
            aria-label="Open Sedem Pharmacy Live Talking Agent"
            className="group inline-flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#052925] hover:bg-[#073832] text-white border border-emerald-500/30 shadow-2xl shadow-slate-950/40 transition-all duration-200 hover:-translate-y-0.5"
          >
            <div className="relative w-9 h-9 rounded-xl bg-emerald-400/20 border border-emerald-300/40 flex items-center justify-center text-emerald-200 shrink-0">
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping opacity-75" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500" />
              {isConnected ? (
                <AudioLines className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Mic className="w-4 h-4" aria-hidden="true" />
              )}
            </div>
            <div className="text-left pr-1">
              <p className="text-sm font-semibold leading-tight">
                {isConnected ? 'Live Agent Active' : 'Talk to Sedem Agent'}
              </p>
              <p className="text-[11px] text-emerald-200/90 mt-0.5">
                {isConnected
                  ? status === 'speaking'
                    ? 'Speaking · Tap to view'
                    : 'Listening · Tap to view'
                  : 'Live voice hours, booking & help'}
              </p>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
