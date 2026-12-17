import { PharmacyService } from '../types/pharmacy';

export const SEDEM_ANCHOR_COORDS = {
  lat: 53.4327844,
  lng: -2.9735592,
} as const;

export const SEDEM_STREET_VIEW_COORDS = {
  lat: 53.4327509,
  lng: -2.9733687,
} as const;

export const SEDEM_MAPS_SHORT_LINK = 'https://maps.app.goo.gl/D2Z17aJ9frrBq2gz8';

export const HERO_IMAGE = {
  src: '/src/assets/images/hero_pharmacy_interior_1796287540156.jpg',
  alt: 'Bright modern community pharmacy dispensary counter and oak shelving at Sedem Pharmacy',
};

export const PHARMACY_SERVICES: PharmacyService[] = [
  {
    id: 'nhs-prescriptions',
    number: '01',
    title: 'NHS & Electronic Prescriptions',
    category: 'prescriptions',
    categoryLabel: 'Prescriptions',
    summary:
      'Nominate Sedem Pharmacy as your NHS Electronic Prescription Service (EPS) dispenser for fast, reliable collection and repeat management.',
    highlights: [
      'Direct digital transfer from your Liverpool GP surgery',
      'Repeat prescription tracking and medication synchronisation',
      'Structured New Medicine Service (NMS) check-ins',
    ],
    turnaround: 'Same-day dispensing for in-stock items',
    eligibility: 'NHS & Private prescriptions',
    image: '/src/assets/images/service_dispensary_care_1796287540508.jpg',
    imageAlt: 'Pharmacist preparing medication at a bright clean dispensary counter',
    featured: true,
  },
  {
    id: 'pharmacy-first',
    number: '02',
    title: 'NHS Pharmacy First Consultations',
    category: 'nhs-clinical',
    categoryLabel: 'NHS Clinical',
    summary:
      'Private consultation room assessments and NHS treatment for seven common conditions without waiting for a GP appointment.',
    highlights: [
      'Sinusitis, sore throat, and acute earache',
      'Infected insect bites, impetigo, and shingles',
      'Uncomplicated urinary tract infections (women 16–64)',
    ],
    turnaround: 'Walk-in or booked 15-min consultation',
    eligibility: 'NHS funded · Private consultation room',
    image: '/src/assets/images/service_consultation_room_1796287540117.jpg',
    imageAlt: 'Pharmacist speaking with a patient inside a private consultation room',
    featured: true,
  },
  {
    id: 'blood-pressure',
    number: '03',
    title: 'NHS Blood Pressure Check',
    category: 'walk-in',
    categoryLabel: 'Walk-In Checks',
    summary:
      'Free NHS hypertension screening in our private clinical room, with 24-hour ambulatory monitoring when clinically indicated.',
    highlights: [
      'Takes 10 minutes with immediate clinical explanation',
      'Results shared directly with your GP if required',
      'Preventive cardiovascular lifestyle guidance',
    ],
    turnaround: '10-minute walk-in check',
    eligibility: 'Free NHS service for adults aged 40+',
  },
  {
    id: 'vaccinations',
    number: '04',
    title: 'Seasonal Flu & Travel Clinic',
    category: 'nhs-clinical',
    categoryLabel: 'NHS Clinical',
    summary:
      'Protect yourself ahead of winter or international travel with NHS seasonal flu jabs, COVID-19 boosters, and destination vaccines.',
    highlights: [
      'NHS & private seasonal influenza vaccinations',
      'Pre-travel risk assessment and destination guidance',
      'Flexible weekday and Saturday clinic slots',
    ],
    turnaround: '20-minute clinical appointment',
    eligibility: 'NHS eligible cohorts & private patients',
    image: '/src/assets/images/service_vaccination_clinic_1796287541993.jpg',
    imageAlt: 'Sterile clinical tray and vaccination supplies prepared on a white counter',
  },
  {
    id: 'contraception',
    number: '05',
    title: 'Pharmacy Contraception & EHC',
    category: 'nhs-clinical',
    categoryLabel: 'NHS Clinical',
    summary:
      'Confidential initiation and ongoing supply of oral contraception alongside emergency hormonal contraception consultations.',
    highlights: [
      'Discreet one-to-one pharmacist assessment',
      'Repeat pill supplies without a GP visit',
      'Blood pressure and BMI check included where needed',
    ],
    turnaround: '15-minute confidential visit',
    eligibility: 'Free NHS confidential service',
  },
  {
    id: 'minor-ailments',
    number: '06',
    title: 'Over-the-Counter & Clinical Advice',
    category: 'walk-in',
    categoryLabel: 'Walk-In Checks',
    summary:
      'Immediate pharmacist guidance on everyday ailments, skin conditions, allergy relief, and medicine interactions.',
    highlights: [
      'No appointment required during opening hours',
      'Evidence-based OTC medicine recommendations',
      'Safe disposal of unused or expired medicines',
    ],
    turnaround: 'Available throughout opening hours',
    eligibility: 'Open to all walk-in visitors',
  },
];
