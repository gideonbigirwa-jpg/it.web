export type VoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';

export type VoiceAgentStatus =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'speaking'
  | 'error';

export interface TranscriptEntry {
  id: string;
  role: 'user' | 'agent' | 'action';
  text: string;
  timestamp: string;
}

export interface FormPrefillPayload {
  nonce: number;
  mode: 'consultation' | 'prescription';
  serviceId?: string;
  fullName?: string;
  phone?: string;
  email?: string;
  gpSurgery?: string;
  preferredWindow?: string;
  notes?: string;
}

export interface MapDirectionsPayload {
  nonce: number;
  viewMode: 'map' | 'streetview';
  originQuery?: string;
  travelMode?: 'DRIVING' | 'WALKING' | 'TRANSIT' | 'BICYCLING';
}

export type WebsiteToolAction =
  | {
      name: 'scrollToSection';
      args: { section: 'top' | 'services' | 'location' | 'reviews' | 'consultation' };
    }
  | {
      name: 'selectPharmacyService';
      args: { serviceId: string };
    }
  | {
      name: 'prefillConsultationForm';
      args: Omit<FormPrefillPayload, 'nonce'>;
    }
  | {
      name: 'openMapDirections';
      args: Omit<MapDirectionsPayload, 'nonce'>;
    };
