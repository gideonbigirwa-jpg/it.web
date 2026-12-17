import { useEffect, useState, useCallback } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { SEDEM_ANCHOR_COORDS } from '../data/pharmacyServices';
import {
  LivePlaceData,
  PlaceAttribution,
  PlacePhotoItem,
  PlaceReviewItem,
  PlaceReviewSummary,
} from '../types/pharmacy';

export function isQuotaError(err: unknown): boolean {
  if (!err) return false;
  const text =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === 'object'
        ? JSON.stringify(err)
        : String(err);
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('QuotaExceededError') ||
    text.includes('429')
  );
}

export function triggerQuotaBanner() {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
}

function sqDistance(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const dLat = a.lat - b.lat;
  const dLng = a.lng - b.lng;
  return dLat * dLat + dLng * dLng;
}

function extractLatLng(
  loc: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined
): { lat: number; lng: number } {
  if (!loc) return { ...SEDEM_ANCHOR_COORDS };
  if (typeof (loc as google.maps.LatLng).lat === 'function') {
    const l = loc as google.maps.LatLng;
    return { lat: l.lat(), lng: l.lng() };
  }
  const lit = loc as google.maps.LatLngLiteral;
  return { lat: lit.lat, lng: lit.lng };
}

export function useSedemPlace() {
  const placesLib = useMapsLibrary('places');
  const [placeData, setPlaceData] = useState<LivePlaceData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadPlace = useCallback(async () => {
    if (!placesLib) return;

    setLoading(true);
    setError(null);

    try {
      const { Place } = placesLib;

      // Step 1: Locate the exact Sedem Pharmacy branch matching the shared pin
      const searchRequest: google.maps.places.SearchByTextRequest = {
        textQuery: 'Sedem Pharmacy',
        fields: ['id', 'displayName', 'location'],
        locationBias: {
          lat: SEDEM_ANCHOR_COORDS.lat,
          lng: SEDEM_ANCHOR_COORDS.lng,
        },
        maxResultCount: 5,
        language: 'en-GB',
        region: 'gb',
        internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      };

      const { places } = await Place.searchByText(searchRequest);
      let matchedPlace: google.maps.places.Place | null = null;

      if (places && places.length > 0) {
        matchedPlace = [...places].sort((a, b) => {
          const distA = sqDistance(extractLatLng(a.location), SEDEM_ANCHOR_COORDS);
          const distB = sqDistance(extractLatLng(b.location), SEDEM_ANCHOR_COORDS);
          return distA - distB;
        })[0];
      } else {
        const nearbyRes = await Place.searchNearby({
          fields: ['id', 'displayName', 'location'],
          locationRestriction: {
            center: {
              lat: SEDEM_ANCHOR_COORDS.lat,
              lng: SEDEM_ANCHOR_COORDS.lng,
            },
            radius: 150,
          },
          includedPrimaryTypes: ['pharmacy'],
          maxResultCount: 3,
          language: 'en-GB',
          internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
        });
        if (nearbyRes.places && nearbyRes.places.length > 0) {
          matchedPlace = nearbyRes.places[0];
        }
      }

      if (!matchedPlace) {
        setError('Unable to retrieve live Google Maps place details for this pin.');
        setLoading(false);
        return;
      }

      // Step 2: Fetch core Place Details (including reviews, hours, photos, and contact info)
      await matchedPlace.fetchFields({
        fields: [
          'displayName',
          'formattedAddress',
          'location',
          'googleMapsURI',
          'websiteURI',
          'nationalPhoneNumber',
          'internationalPhoneNumber',
          'regularOpeningHours',
          'rating',
          'userRatingCount',
          'businessStatus',
          'reviews',
          'photos',
        ],
      });

      // Optional enrichment: accessibility, editorial summary, and AI review summary
      let reviewSummary: PlaceReviewSummary | null = null;
      try {
        await matchedPlace.fetchFields({
          fields: ['accessibilityOptions', 'editorialSummary', 'reviewSummary'],
        });
        const rs = matchedPlace.reviewSummary;
        if (rs && rs.text) {
          reviewSummary = {
            text: rs.text,
            disclosureText: rs.disclosureText ?? null,
            reviewsURI: rs.reviewsURI ?? null,
          };
        }
      } catch {
        reviewSummary = null;
      }

      let isOpenNow: boolean | null = null;
      try {
        if (typeof matchedPlace.isOpen === 'function') {
          const openResult = await matchedPlace.isOpen();
          isOpenNow = typeof openResult === 'boolean' ? openResult : null;
        }
      } catch {
        isOpenNow = null;
      }

      const rawPlace = matchedPlace as unknown as {
        attributions?: Array<{ provider?: string; providerURI?: string | null }>;
      };

      const weekdayDescriptions =
        matchedPlace.regularOpeningHours?.weekdayDescriptions ?? [];

      const photos: PlacePhotoItem[] = (matchedPlace.photos ?? [])
        .slice(0, 10)
        .map((photo) => ({
          uri: photo.getURI({ maxWidth: 1200, maxHeight: 1200 }),
          authorAttributions: (photo.authorAttributions ?? []).map((attr) => ({
            displayName: attr.displayName || 'Google Maps Contributor',
            uri: attr.uri ?? null,
            photoURI: attr.photoURI ?? null,
          })),
        }));

      const reviews: PlaceReviewItem[] = (matchedPlace.reviews ?? [])
        .slice(0, 10)
        .map((rev) => ({
          rating: rev.rating ?? null,
          text: rev.text || rev.originalText || null,
          relativePublishTimeDescription: rev.relativePublishTimeDescription ?? null,
          googleMapsURI: rev.googleMapsURI ?? null,
          authorAttribution: rev.authorAttribution
            ? {
                displayName: rev.authorAttribution.displayName || 'Google Maps User',
                uri: rev.authorAttribution.uri ?? null,
                photoURI: rev.authorAttribution.photoURI ?? null,
              }
            : null,
        }));

      const attributions: PlaceAttribution[] = (rawPlace.attributions ?? [])
        .filter((a) => Boolean(a.provider))
        .map((a) => ({
          provider: a.provider!,
          providerURI: a.providerURI ?? null,
        }));

      const coords = extractLatLng(matchedPlace.location);

      setPlaceData({
        id: matchedPlace.id,
        displayName: matchedPlace.displayName || 'Sedem Pharmacy',
        formattedAddress: matchedPlace.formattedAddress ?? null,
        location: coords,
        googleMapsURI: matchedPlace.googleMapsURI ?? null,
        websiteURI: matchedPlace.websiteURI ?? null,
        nationalPhoneNumber: matchedPlace.nationalPhoneNumber ?? null,
        internationalPhoneNumber: matchedPlace.internationalPhoneNumber ?? null,
        rating: typeof matchedPlace.rating === 'number' ? matchedPlace.rating : null,
        userRatingCount:
          typeof matchedPlace.userRatingCount === 'number'
            ? matchedPlace.userRatingCount
            : null,
        businessStatus: matchedPlace.businessStatus ?? null,
        editorialSummary: matchedPlace.editorialSummary ?? null,
        reviewSummary,
        weekdayDescriptions,
        isOpenNow,
        wheelchairAccessibleEntrance:
          matchedPlace.accessibilityOptions?.hasWheelchairAccessibleEntrance ?? null,
        photos,
        reviews,
        attributions,
      });
    } catch (err) {
      if (isQuotaError(err)) {
        triggerQuotaBanner();
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load Google Maps place details.'
      );
    } finally {
      setLoading(false);
    }
  }, [placesLib]);

  useEffect(() => {
    void loadPlace();
  }, [loadPlace]);

  return { placeData, loading, error, reload: loadPlace };
}
