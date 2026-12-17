import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Map as GoogleMap,
  Marker,
  InfoWindow,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Navigation,
  Clock,
  MapPin,
  Phone,
  ExternalLink,
  LocateFixed,
  Car,
  Footprints,
  TrainFront,
  Bike,
  RotateCcw,
  Accessibility,
  AlertCircle,
  Map as MapIcon,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { LivePlaceData } from '../types/pharmacy';
import {
  SEDEM_ANCHOR_COORDS,
  SEDEM_STREET_VIEW_COORDS,
  SEDEM_MAPS_SHORT_LINK,
} from '../data/pharmacyServices';
import { isQuotaError, triggerQuotaBanner } from '../hooks/useSedemPlace';
import type { MapDirectionsPayload } from '../types/voiceAgent';

type TravelModeKey = 'DRIVING' | 'WALKING' | 'TRANSIT' | 'BICYCLING';

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
  originLabel: string;
  travelMode: TravelModeKey;
}

interface AutocompleteItem {
  placeId: string;
  text: string;
  secondaryText?: string;
}

const TRAVEL_MODES: Array<{
  key: TravelModeKey;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'DRIVING', label: 'Drive', Icon: Car },
  { key: 'WALKING', label: 'Walk', Icon: Footprints },
  { key: 'TRANSIT', label: 'Transit', Icon: TrainFront },
  { key: 'BICYCLING', label: 'Cycle', Icon: Bike },
];

const QUICK_ORIGINS = [
  { label: 'Liverpool Lime Street', query: 'Liverpool Lime Street Station, Liverpool, UK' },
  { label: 'Anfield', query: 'Anfield Stadium, Liverpool, UK' },
  { label: 'Royal Liverpool Hospital', query: 'Royal Liverpool University Hospital, Liverpool, UK' },
];

function formatDistance(meters: number): string {
  const miles = meters / 1609.344;
  const km = meters / 1000;
  return `${miles.toFixed(1)} mi (${km.toFixed(1)} km)`;
}

function formatDuration(millis: number): string {
  const totalMins = Math.max(1, Math.round(millis / 60000));
  if (totalMins < 60) return `${totalMins} min`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
}

function getTodayWeekdayName(): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    timeZone: 'Europe/London',
  }).format(new Date());
}

interface RouteOverlayProps {
  origin: string | google.maps.LatLngLiteral | null;
  originLabel: string;
  destination: google.maps.LatLngLiteral;
  travelMode: TravelModeKey;
  onRouteComputed: (summary: RouteSummary | null) => void;
  onRouteError: (msg: string | null) => void;
  onLoadingChange: (loading: boolean) => void;
}

function RouteOverlay({
  origin,
  originLabel,
  destination,
  travelMode,
  onRouteComputed,
  onRouteError,
  onLoadingChange,
}: RouteOverlayProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  const clearGraphics = useCallback(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
  }, []);

  useEffect(() => {
    if (!origin || !routesLib || !map) {
      clearGraphics();
      onRouteComputed(null);
      onRouteError(null);
      return;
    }

    let cancelled = false;
    clearGraphics();
    onLoadingChange(true);
    onRouteError(null);

    const request: Record<string, unknown> = {
      origin,
      destination,
      travelMode,
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };

    const RouteClass = routesLib.Route as unknown as {
      computeRoutes: (req: unknown) => Promise<{
        routes?: Array<{
          path?: google.maps.LatLngLiteral[];
          distanceMeters?: number;
          durationMillis?: number;
          viewport?: google.maps.LatLngBounds | google.maps.LatLngBoundsLiteral;
          createPolylines: () => google.maps.Polyline[];
        }>;
      }>;
    };

    RouteClass.computeRoutes(request)
      .then(async (response) => {
        if (cancelled) return;
        onLoadingChange(false);

        const routes = response?.routes;
        if (!routes || routes.length === 0) {
          onRouteComputed(null);
          onRouteError('No route found for this starting point and travel mode.');
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: '#0F766E',
            strokeOpacity: 0.92,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, { top: 48, right: 48, bottom: 48, left: 48 });
        }

        onRouteComputed({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
          originLabel,
          travelMode,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        onLoadingChange(false);
        onRouteComputed(null);
        if (isQuotaError(err)) {
          triggerQuotaBanner();
          onRouteError('Unable to calculate route right now due to Maps quota limits.');
        } else {
          onRouteError('Could not find a route from that location. Try a Liverpool postcode or landmark.');
        }
      });

    return () => {
      cancelled = true;
      clearGraphics();
    };
  }, [
    origin,
    originLabel,
    destination,
    travelMode,
    routesLib,
    map,
    clearGraphics,
    onRouteComputed,
    onRouteError,
    onLoadingChange,
  ]);

  return null;
}

interface PharmacyMapSectionProps {
  placeData: LivePlaceData | null;
  loading: boolean;
  error: string | null;
  onRetryPlace: () => void;
  voiceMapRequest?: MapDirectionsPayload | null;
}

export function PharmacyMapSection({
  placeData,
  loading,
  error,
  onRetryPlace,
  voiceMapRequest,
}: PharmacyMapSectionProps) {
  const [infoOpen, setInfoOpen] = useState(true);
  const placesLib = useMapsLibrary('places');
  const streetViewLib = useMapsLibrary('streetView');
  const map = useMap();

  const [viewMode, setViewMode] = useState<'map' | 'streetview'>('map');
  const [svUnavailable, setSvUnavailable] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const [originInput, setOriginInput] = useState('');
  const [suggestions, setSuggestions] = useState<AutocompleteItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);

  const [activeOrigin, setActiveOrigin] = useState<string | google.maps.LatLngLiteral | null>(null);
  const [activeOriginLabel, setActiveOriginLabel] = useState('');
  const [travelMode, setTravelMode] = useState<TravelModeKey>('DRIVING');
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);

  const targetCoords = placeData?.location ?? SEDEM_ANCHOR_COORDS;
  const pharmacyName = placeData?.displayName ?? 'Sedem Pharmacy';
  const todayName = getTodayWeekdayName();

  // Center map smoothly once live place coordinates load
  useEffect(() => {
    if (map && placeData?.location && !activeOrigin && viewMode === 'map') {
      map.panTo(placeData.location);
    }
  }, [map, placeData?.location, activeOrigin, viewMode]);

  // Apply voice-agent initiated map view or route calculation
  useEffect(() => {
    if (!voiceMapRequest) return;
    setViewMode(voiceMapRequest.viewMode);
    if (voiceMapRequest.travelMode) {
      setTravelMode(voiceMapRequest.travelMode);
    }
    if (voiceMapRequest.originQuery) {
      setOriginInput(voiceMapRequest.originQuery);
      setShowSuggestions(false);
      setActiveOrigin(voiceMapRequest.originQuery);
      setActiveOriginLabel(voiceMapRequest.originQuery);
    }
  }, [voiceMapRequest]);

  // Sync map's built-in StreetViewPanorama when switching between Map View and Street View
  useEffect(() => {
    if (!map) return;
    const panorama = map.getStreetView();
    if (!panorama) return;

    const listener = panorama.addListener('visible_changed', () => {
      const visible = panorama.getVisible();
      setViewMode(visible ? 'streetview' : 'map');
    });

    if (viewMode === 'map') {
      if (panorama.getVisible()) {
        panorama.setVisible(false);
      }
      return () => listener.remove();
    }

    if (!streetViewLib) {
      return () => listener.remove();
    }

    let cancelled = false;
    const svService = new streetViewLib.StreetViewService();
    svService
      .getPanorama({
        location: SEDEM_STREET_VIEW_COORDS,
        radius: 60,
        source: streetViewLib.StreetViewSource.OUTDOOR,
      })
      .then(({ data }) => {
        if (cancelled) return;
        const panoId = data?.location?.pano;
        const panoLatLng = data?.location?.latLng;
        if (!panoId) {
          setSvUnavailable(true);
          return;
        }
        setSvUnavailable(false);

        // Compute bearing from street-side camera toward Sedem Pharmacy building
        let heading = 285;
        if (panoLatLng) {
          const dLat = targetCoords.lat - panoLatLng.lat();
          const dLng = targetCoords.lng - panoLatLng.lng();
          const rad = Math.atan2(
            dLng * Math.cos((targetCoords.lat * Math.PI) / 180),
            dLat
          );
          heading = ((rad * 180) / Math.PI + 360) % 360;
        }

        panorama.setPano(panoId);
        panorama.setPov({ heading, pitch: 4 });
        panorama.setVisible(true);
      })
      .catch(() => {
        if (!cancelled) {
          setSvUnavailable(true);
        }
      });

    return () => {
      cancelled = true;
      listener.remove();
    };
  }, [map, streetViewLib, viewMode, targetCoords.lat, targetCoords.lng]);

  // Fetch address autocomplete suggestions using Places API (New)
  useEffect(() => {
    if (!placesLib || originInput.trim().length < 3) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        if (!sessionTokenRef.current && placesLib.AutocompleteSessionToken) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const AutocompleteSuggestion = (
          placesLib as unknown as {
            AutocompleteSuggestion?: {
              fetchAutocompleteSuggestions: (req: unknown) => Promise<{
                suggestions?: Array<{
                  placePrediction?: {
                    placeId?: string;
                    text?: { text?: string };
                    mainText?: { text?: string };
                    secondaryText?: { text?: string };
                  };
                }>;
              }>;
            };
          }
        ).AutocompleteSuggestion;

        if (!AutocompleteSuggestion) return;

        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: originInput.trim(),
          sessionToken: sessionTokenRef.current ?? undefined,
          locationBias: {
            center: targetCoords,
            radius: 25000,
          },
          includedRegionCodes: ['gb'],
          language: 'en-GB',
        });

        if (cancelled) return;
        const parsed: AutocompleteItem[] = (res.suggestions ?? [])
          .filter((s) => s.placePrediction?.text?.text)
          .slice(0, 5)
          .map((s) => ({
            placeId: s.placePrediction!.placeId || s.placePrediction!.text!.text!,
            text: s.placePrediction!.text!.text!,
            secondaryText: s.placePrediction!.secondaryText?.text,
          }));
        setSuggestions(parsed);
      } catch (err) {
        if (isQuotaError(err)) {
          triggerQuotaBanner();
        }
      }
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [originInput, placesLib, targetCoords]);

  const handleCalculateRoute = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = originInput.trim();
    if (!trimmed) return;
    setShowSuggestions(false);
    sessionTokenRef.current = null;
    setActiveOrigin(trimmed);
    setActiveOriginLabel(trimmed);
  };

  const handleSelectSuggestion = (item: AutocompleteItem) => {
    setOriginInput(item.text);
    setSuggestions([]);
    setShowSuggestions(false);
    sessionTokenRef.current = null;
    setActiveOrigin(item.text);
    setActiveOriginLabel(item.text);
  };

  const handleQuickOrigin = (preset: { label: string; query: string }) => {
    setOriginInput(preset.label);
    setShowSuggestions(false);
    setActiveOrigin(preset.query);
    setActiveOriginLabel(preset.label);
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setRouteError('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    setRouteError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setOriginInput('My Current Location');
        setActiveOrigin(coords);
        setActiveOriginLabel('Your current location');
      },
      () => {
        setGeoLoading(false);
        setRouteError('Location permission was declined. Enter a Liverpool postcode or street instead.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleClearRoute = () => {
    setActiveOrigin(null);
    setActiveOriginLabel('');
    setOriginInput('');
    setRouteSummary(null);
    setRouteError(null);
    if (map) {
      map.panTo(targetCoords);
      map.setZoom(16);
    }
  };

  return (
    <section
      id="location"
      aria-labelledby="location-heading"
      className="py-16 lg:py-24 bg-white border-y border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-teal-800 mb-2">
              Location, Opening Hours &amp; Directions
            </p>
            <h2
              id="location-heading"
              className="font-display text-3xl lg:text-4xl font-medium tracking-tight text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              Visit {pharmacyName} in Liverpool
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Live address, opening hours, and turn-by-turn route planning powered directly by Google Maps Platform.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={placeData?.googleMapsURI || SEDEM_MAPS_SHORT_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-4 h-4 text-slate-600" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Main 2-column Map & Info Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Column: Live Place Details, Hours & Route Planner */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* Live Google Place Details Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
              {loading ? (
                <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading Google Maps place details">
                  <div className="h-5 w-48 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-200 rounded" />
                  <div className="h-4 w-3/4 bg-slate-200 rounded" />
                  <div className="h-24 w-full bg-slate-200 rounded mt-4" />
                </div>
              ) : error ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5 text-amber-800">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold">Live Google Maps details unavailable</p>
                      <p className="text-sm text-slate-600 mt-1">{error}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={onRetryPlace}
                      className="px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Retry Live Lookup
                    </button>
                    <a
                      href={SEDEM_MAPS_SHORT_LINK}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-teal-800 underline hover:text-teal-900"
                    >
                      View pin on Google Maps
                    </a>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">
                        {placeData?.displayName}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                        {targetCoords.lat.toFixed(5)}° N, {Math.abs(targetCoords.lng).toFixed(5)}° W
                      </p>
                    </div>
                    {placeData?.isOpenNow !== null && placeData?.isOpenNow !== undefined && (
                      <span
                        className={`text-xs font-medium px-2.5 py-1 rounded-md whitespace-nowrap shrink-0 ${
                          placeData.isOpenNow
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-200 text-slate-700 border border-slate-300'
                        }`}
                      >
                        {placeData.isOpenNow ? 'Open now' : 'Closed now'}
                      </span>
                    )}
                  </div>

                  {placeData?.editorialSummary && (
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {placeData.editorialSummary}
                    </p>
                  )}

                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    {placeData?.formattedAddress && (
                      <div className="flex items-start gap-3 text-sm text-slate-700">
                        <MapPin className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{placeData.formattedAddress}</span>
                      </div>
                    )}

                    {placeData?.nationalPhoneNumber && (
                      <div className="flex items-center gap-3 text-sm text-slate-700">
                        <Phone className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                        <a
                          href={`tel:${placeData.internationalPhoneNumber || placeData.nationalPhoneNumber}`}
                          className="font-mono tabular-nums font-medium text-slate-900 hover:text-teal-800 underline decoration-slate-300 underline-offset-4"
                        >
                          {placeData.nationalPhoneNumber}
                        </a>
                      </div>
                    )}

                    {placeData?.wheelchairAccessibleEntrance === true && (
                      <div className="flex items-center gap-3 text-sm text-slate-700">
                        <Accessibility className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                        <span>Wheelchair accessible entrance</span>
                      </div>
                    )}
                  </div>

                  {/* Opening Hours */}
                  {placeData && placeData.weekdayDescriptions.length > 0 && (
                    <div className="pt-4 border-t border-slate-200">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 mb-3">
                        <Clock className="w-4 h-4 text-teal-700" aria-hidden="true" />
                        <span>Opening Hours</span>
                      </div>
                      <ul className="space-y-1.5 text-sm">
                        {placeData.weekdayDescriptions.map((line) => {
                          const colonIdx = line.indexOf(':');
                          const day = colonIdx > -1 ? line.slice(0, colonIdx) : line;
                          const hours = colonIdx > -1 ? line.slice(colonIdx + 1).trim() : '';
                          const isToday = day.toLowerCase() === todayName.toLowerCase();
                          return (
                            <li
                              key={line}
                              className={`flex items-center justify-between py-1 px-2 rounded ${
                                isToday
                                  ? 'bg-teal-50 text-teal-950 font-semibold'
                                  : 'text-slate-600'
                              }`}
                            >
                              <span>{day}</span>
                              <span className="font-mono text-xs tabular-nums">{hours}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Interactive Route Planner */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-teal-700" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-slate-900">
                    Plan Your Route
                  </h3>
                </div>
                {activeOrigin && (
                  <button
                    type="button"
                    onClick={handleClearRoute}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {/* Travel Mode Selector */}
              <div
                className="grid grid-cols-4 gap-1 p-1 bg-slate-200/70 rounded-lg mb-4"
                role="group"
                aria-label="Select travel mode"
              >
                {TRAVEL_MODES.map(({ key, label, Icon }) => {
                  const active = travelMode === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTravelMode(key)}
                      className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Origin Search Form */}
              <form onSubmit={handleCalculateRoute} className="relative space-y-3">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <label htmlFor="route-origin-input" className="sr-only">
                      Starting postcode or Liverpool street
                    </label>
                    <input
                      id="route-origin-input"
                      type="text"
                      value={originInput}
                      onFocus={() => setShowSuggestions(true)}
                      onChange={(e) => {
                        setOriginInput(e.target.value);
                        setShowSuggestions(true);
                      }}
                      placeholder="Enter postcode or starting address"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
                    />
                    {showSuggestions && suggestions.length > 0 && (
                      <ul
                        role="listbox"
                        aria-label="Address suggestions"
                        className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-20 overflow-hidden"
                      >
                        {suggestions.map((item) => (
                          <li key={item.placeId}>
                            <button
                              type="button"
                              onClick={() => handleSelectSuggestion(item)}
                              className="w-full text-left px-3.5 py-2.5 text-sm text-slate-700 hover:bg-slate-50 border-b border-slate-100 last:border-b-0"
                            >
                              {item.text}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={routeLoading || !originInput.trim()}
                    className="px-4 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    {routeLoading ? 'Routing...' : 'Route'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleUseMyLocation}
                    disabled={geoLoading}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md transition-colors whitespace-nowrap"
                  >
                    <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{geoLoading ? 'Locating...' : 'Use my location'}</span>
                  </button>
                  {QUICK_ORIGINS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleQuickOrigin(preset)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-md transition-colors whitespace-nowrap"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </form>

              {routeError && (
                <p className="mt-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  {routeError}
                </p>
              )}

              {routeSummary && (
                <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-slate-500">Estimated travel time</p>
                    <p className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                      {formatDuration(routeSummary.durationMillis)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Distance</p>
                    <p className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                      {formatDistance(routeSummary.distanceMeters)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Interactive Google Map / Street View + Live Place Photos */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* Map / Street View Mode Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
                role="tablist"
                aria-label="Viewport mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'map'}
                  onClick={() => setViewMode('map')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    viewMode === 'map'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Map View</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === 'streetview'}
                  onClick={() => setViewMode('streetview')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    viewMode === 'streetview'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Street View Storefront</span>
                </button>
              </div>

              {svUnavailable && viewMode === 'streetview' && (
                <p className="text-xs text-amber-800">
                  Street View panorama unavailable for this point.
                </p>
              )}
            </div>

            <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 h-[420px] lg:h-[520px] shadow-sm shadow-slate-900/5">
              <GoogleMap
                defaultCenter={targetCoords}
                defaultZoom={16}
                gestureHandling="cooperative"
                mapTypeControl={true}
                streetViewControl={true}
                fullscreenControl={true}
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                style={{ width: '100%', height: '100%' }}
              >
                <Marker
                  position={targetCoords}
                  title={pharmacyName}
                  onClick={() => setInfoOpen(true)}
                />

                {infoOpen && viewMode === 'map' && (
                  <InfoWindow
                    position={targetCoords}
                    maxWidth={280}
                    onCloseClick={() => setInfoOpen(false)}
                  >
                    <div className="p-1 text-slate-900">
                      <p className="font-semibold text-sm">{pharmacyName}</p>
                      {placeData?.formattedAddress && (
                        <p className="text-xs text-slate-600 mt-1 leading-snug">
                          {placeData.formattedAddress}
                        </p>
                      )}
                      {placeData?.nationalPhoneNumber && (
                        <p className="text-xs font-mono text-slate-700 mt-1">
                          {placeData.nationalPhoneNumber}
                        </p>
                      )}
                      <a
                        href={placeData?.googleMapsURI || SEDEM_MAPS_SHORT_LINK}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block mt-2 text-xs font-medium text-teal-700 underline"
                      >
                        Directions on Google Maps
                      </a>
                    </div>
                  </InfoWindow>
                )}

                <RouteOverlay
                  origin={activeOrigin}
                  originLabel={activeOriginLabel}
                  destination={targetCoords}
                  travelMode={travelMode}
                  onRouteComputed={setRouteSummary}
                  onRouteError={setRouteError}
                  onLoadingChange={setRouteLoading}
                />
              </GoogleMap>
            </div>

            {/* Live Google Maps Photos with Mandatory Author Attributions */}
            {placeData && placeData.photos.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-medium text-slate-700">
                    Google Maps Photos ({placeData.photos.length})
                  </p>
                  <span className="text-xs text-slate-500">Click any photo to enlarge</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {placeData.photos.slice(0, 6).map((photo, idx) => (
                    <figure
                      key={`${photo.uri}-${idx}`}
                      className="group overflow-hidden rounded-xl border border-slate-200 bg-slate-100 flex flex-col hover:border-teal-700/40 hover:shadow-md hover:shadow-slate-900/5 transition-all duration-200"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className="aspect-[4/3] w-full overflow-hidden bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                        aria-label={`View ${pharmacyName} Google Maps photo ${idx + 1}`}
                      >
                        <img
                          src={photo.uri}
                          alt={`${pharmacyName} Google Maps photo ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      </button>
                      {photo.authorAttributions.length > 0 && (
                        <figcaption className="px-2.5 py-1.5 text-[11px] text-slate-500 bg-white truncate border-t border-slate-100">
                          Photo:{' '}
                          {photo.authorAttributions.map((attr, aIdx) => (
                            <React.Fragment key={`${attr.displayName}-${aIdx}`}>
                              {aIdx > 0 && ', '}
                              {attr.uri ? (
                                <a
                                  href={attr.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="underline hover:text-slate-800"
                                >
                                  {attr.displayName}
                                </a>
                              ) : (
                                <span>{attr.displayName}</span>
                              )}
                            </React.Fragment>
                          ))}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox Modal for Google Maps Place Photos */}
      {lightboxIdx !== null && placeData?.photos[lightboxIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${pharmacyName} Google Maps photo ${lightboxIdx + 1}`}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-xl overflow-hidden border border-slate-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <p className="text-sm font-semibold text-slate-900">
                {pharmacyName} · Photo {lightboxIdx + 1} of {placeData.photos.length}
              </p>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Close photo preview"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-slate-950 flex items-center justify-center max-h-[72vh] overflow-hidden">
              <img
                src={placeData.photos[lightboxIdx].uri}
                alt={`${pharmacyName} Google Maps photo ${lightboxIdx + 1}`}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] w-auto object-contain"
              />
              {placeData.photos.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setLightboxIdx((prev) =>
                        prev === null
                          ? 0
                          : (prev - 1 + placeData.photos.length) % placeData.photos.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() =>
                      setLightboxIdx((prev) =>
                        prev === null ? 0 : (prev + 1) % placeData.photos.length
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {placeData.photos[lightboxIdx].authorAttributions.length > 0 && (
              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
                Attribution:{' '}
                {placeData.photos[lightboxIdx].authorAttributions.map((attr, aIdx) => (
                  <React.Fragment key={`${attr.displayName}-${aIdx}`}>
                    {aIdx > 0 && ', '}
                    {attr.uri ? (
                      <a
                        href={attr.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline font-medium text-slate-900 hover:text-teal-800"
                      >
                        {attr.displayName}
                      </a>
                    ) : (
                      <span className="font-medium text-slate-900">{attr.displayName}</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
