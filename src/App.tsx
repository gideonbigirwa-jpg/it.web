import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MotionConfig } from 'motion/react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { TopBar } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { ServicesSection } from './components/ServicesSection';
import { PharmacyMapSection } from './components/PharmacyMapSection';
import { ReviewsSection } from './components/ReviewsSection';
import { ConsultationForm } from './components/ConsultationForm';
import { Footer } from './components/Footer';
import { LiveVoiceAgent } from './components/LiveVoiceAgent';
import { useSedemPlace } from './hooks/useSedemPlace';
import { useLiveVoiceAgent } from './hooks/useLiveVoiceAgent';
import { PharmacyService } from './types/pharmacy';
import type {
  FormPrefillPayload,
  MapDirectionsPayload,
  WebsiteToolAction,
} from './types/voiceAgent';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

function SedemPharmacyContent() {
  const { placeData, loading, error, reload } = useSedemPlace();
  const [selectedServiceId, setSelectedServiceId] = useState<string>('pharmacy-first');
  const [agentOpen, setAgentOpen] = useState(false);
  const [voicePrefill, setVoicePrefill] = useState<FormPrefillPayload | null>(null);
  const [voiceMapRequest, setVoiceMapRequest] = useState<MapDirectionsPayload | null>(null);
  const actionNonceRef = useRef(0);

  const scrollToId = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const scrollToConsultation = useCallback(() => {
    scrollToId('consultation');
  }, [scrollToId]);

  const handleSelectService = useCallback(
    (service: PharmacyService) => {
      setSelectedServiceId(service.id);
      scrollToConsultation();
    },
    [scrollToConsultation]
  );

  const handleToolAction = useCallback(
    (action: WebsiteToolAction) => {
      actionNonceRef.current += 1;
      const nonce = actionNonceRef.current;

      if (action.name === 'scrollToSection') {
        scrollToId(action.args.section);
        return;
      }

      if (action.name === 'selectPharmacyService') {
        setSelectedServiceId(action.args.serviceId);
        scrollToId('consultation');
        return;
      }

      if (action.name === 'prefillConsultationForm') {
        if (action.args.serviceId) {
          setSelectedServiceId(action.args.serviceId);
        }
        setVoicePrefill({
          nonce,
          ...action.args,
        });
        scrollToId('consultation');
        return;
      }

      if (action.name === 'openMapDirections') {
        setVoiceMapRequest({
          nonce,
          ...action.args,
        });
        scrollToId('location');
      }
    },
    [scrollToId]
  );

  const voiceAgent = useLiveVoiceAgent({
    placeData,
    onToolAction: handleToolAction,
  });

  const handleHeroTalkClick = useCallback(() => {
    setAgentOpen(true);
    if (voiceAgent.status === 'idle' || voiceAgent.status === 'error') {
      void voiceAgent.startSession();
    }
  }, [voiceAgent]);

  const brandName = placeData?.displayName || 'Sedem Pharmacy';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar brandName={brandName} onBookClick={scrollToConsultation} />

      <main className="flex-1">
        <HeroSection
          placeData={placeData}
          loading={loading}
          onBookClick={scrollToConsultation}
          onTalkClick={handleHeroTalkClick}
        />

        <ServicesSection onSelectService={handleSelectService} />

        <PharmacyMapSection
          placeData={placeData}
          loading={loading}
          error={error}
          onRetryPlace={reload}
          voiceMapRequest={voiceMapRequest}
        />

        <ReviewsSection placeData={placeData} loading={loading} />

        <ConsultationForm
          placeData={placeData}
          selectedServiceId={selectedServiceId}
          voicePrefill={voicePrefill}
        />
      </main>

      <Footer placeData={placeData} />

      <LiveVoiceAgent
        isOpen={agentOpen}
        onOpenChange={setAgentOpen}
        status={voiceAgent.status}
        voiceName={voiceAgent.voiceName}
        onVoiceChange={voiceAgent.setVoiceName}
        micMuted={voiceAgent.micMuted}
        onToggleMicMute={() => voiceAgent.setMicMuted((m) => !m)}
        speakerMuted={voiceAgent.speakerMuted}
        onToggleSpeakerMute={() => voiceAgent.setSpeakerMuted((m) => !m)}
        hasMic={voiceAgent.hasMic}
        audioLevel={voiceAgent.audioLevel}
        errorMessage={voiceAgent.errorMessage}
        transcript={voiceAgent.transcript}
        onStartCall={voiceAgent.startSession}
        onEndCall={voiceAgent.endSession}
        onSendText={voiceAgent.sendTextMessage}
        onClearTranscript={voiceAgent.clearTranscript}
      />
    </div>
  );
}

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuota);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <APIProvider
        apiKey={MAPS_API_KEY}
        libraries={['places', 'marker', 'routes', 'streetView']}
        language="en"
        region="GB"
      >
        <SedemPharmacyContent />
      </APIProvider>
    </MotionConfig>
  );
}
