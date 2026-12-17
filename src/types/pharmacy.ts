export interface PlaceAuthorAttribution {
  displayName: string;
  uri?: string | null;
  photoURI?: string | null;
}

export interface PlacePhotoItem {
  uri: string;
  authorAttributions: PlaceAuthorAttribution[];
}

export interface PlaceReviewItem {
  rating?: number | null;
  text?: string | null;
  relativePublishTimeDescription?: string | null;
  googleMapsURI?: string | null;
  authorAttribution?: PlaceAuthorAttribution | null;
}

export interface PlaceReviewSummary {
  text: string;
  disclosureText?: string | null;
  reviewsURI?: string | null;
}

export interface PlaceAttribution {
  provider: string;
  providerURI?: string | null;
}

export interface LivePlaceData {
  id: string;
  displayName: string;
  formattedAddress: string | null;
  location: { lat: number; lng: number };
  googleMapsURI: string | null;
  websiteURI: string | null;
  nationalPhoneNumber: string | null;
  internationalPhoneNumber: string | null;
  rating: number | null;
  userRatingCount: number | null;
  businessStatus: string | null;
  editorialSummary: string | null;
  reviewSummary: PlaceReviewSummary | null;
  weekdayDescriptions: string[];
  isOpenNow: boolean | null;
  wheelchairAccessibleEntrance: boolean | null;
  photos: PlacePhotoItem[];
  reviews: PlaceReviewItem[];
  attributions: PlaceAttribution[];
}

export type ServiceCategory = 'all' | 'nhs-clinical' | 'walk-in' | 'prescriptions';

export interface PharmacyService {
  id: string;
  number: string;
  title: string;
  category: Exclude<ServiceCategory, 'all'>;
  categoryLabel: string;
  summary: string;
  highlights: string[];
  turnaround: string;
  eligibility: string;
  image?: string;
  imageAlt?: string;
  featured?: boolean;
}
