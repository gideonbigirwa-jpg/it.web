import React, { useState } from 'react';
import { ArrowRight, MapPin, Phone, Star, Clock, Stethoscope, Mic } from 'lucide-react';
import { HERO_IMAGE, SEDEM_MAPS_SHORT_LINK } from '../data/pharmacyServices';
import { LivePlaceData } from '../types/pharmacy';

interface HeroSectionProps {
  placeData: LivePlaceData | null;
  loading: boolean;
  onBookClick: () => void;
  onTalkClick: () => void;
}

export function HeroSection({ placeData, loading, onBookClick, onTalkClick }: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const pharmacyName = placeData?.displayName || 'Sedem Pharmacy';
  const mapsUrl = placeData?.googleMapsURI || SEDEM_MAPS_SHORT_LINK;

  return (
    <section id="top" className="relative bg-slate-50">
      {/* Deep Apothecary Architectural Hero Band */}
      <div
        className="relative overflow-hidden bg-[#052925] text-white pt-12 pb-20 lg:pt-20 lg:pb-28"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 70% 60% at 78% 22%, rgba(20, 184, 166, 0.16), transparent 65%), radial-gradient(ellipse 50% 50% at 15% 85%, rgba(15, 118, 110, 0.18), transparent 65%)',
        }}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center py-2">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-emerald-200/90 tracking-[0.01em] mb-5">
                <span className="font-semibold text-emerald-100">NHS &amp; Private Community Pharmacy</span>
                <span aria-hidden="true" className="text-emerald-400/60">·</span>
                <span>Liverpool, UK</span>
                <span aria-hidden="true" className="text-emerald-400/60">·</span>
                <span>GPhC Registered</span>
              </div>

              <h1
                className="font-display font-medium tracking-[-0.02em] text-white leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.5rem, 4.4vw, 4.1rem)',
                  textWrap: 'balance',
                }}
              >
                Clinical pharmacy care,{' '}
                <span className="italic text-emerald-200 font-normal">
                  built around Liverpool.
                </span>
              </h1>

              <p className="mt-6 text-base lg:text-lg text-slate-200/90 leading-relaxed max-w-xl tracking-[0.005em]">
                {pharmacyName} combines prompt NHS electronic prescription dispensing with same-day Pharmacy First consultations, blood pressure checks, and seasonal vaccinations in a private clinical setting.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onTalkClick}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-slate-950 bg-white hover:bg-emerald-50 rounded-lg transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Mic className="w-4 h-4 text-teal-800" aria-hidden="true" />
                  <span>Talk to Live Agent</span>
                </button>

                <button
                  type="button"
                  onClick={onBookClick}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-medium text-white bg-white/10 border border-white/25 hover:bg-white/15 hover:border-white/40 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>Book Consultation</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <a
                  href="#location"
                  className="inline-flex items-center justify-center px-3 py-3.5 text-sm font-medium text-emerald-100 hover:text-white underline decoration-emerald-300/50 underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  Directions &amp; Hours
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] lg:min-h-[440px] rounded-2xl overflow-hidden border border-white/15 bg-[#073630] relative shadow-2xl shadow-black/40">
                {!imgFailed ? (
                  <>
                    <img
                      src={HERO_IMAGE.src}
                      alt={HERO_IMAGE.alt}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-full lg:h-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#041f1c]/85 via-[#041f1c]/15 to-transparent"
                    />
                    <div className="absolute bottom-0 inset-x-0 p-6 flex items-end justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-emerald-200">
                          Private Consultation Room &amp; EPS Dispensary
                        </p>
                        <p className="text-sm font-medium text-white mt-0.5">
                          Same-day advice without a GP waiting room
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                    <Stethoscope className="w-10 h-10 text-emerald-200 mb-3" aria-hidden="true" />
                    <p className="text-sm font-semibold text-white">{pharmacyName}</p>
                    <p className="text-xs text-emerald-200 mt-1">Community NHS &amp; Private Care</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Overlapping Architectural 4-Column Live Google Maps Strip */}
      <div className="max-w-7xl mx-auto px-6 lg:px-10 -mt-10 relative z-10 pb-8">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-lg shadow-slate-900/5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden">
          {/* 1. Opening Status */}
          <div className="p-5 lg:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
              <span>Opening Status</span>
              <Clock className="w-4 h-4 text-teal-700" aria-hidden="true" />
            </div>
            <div className="mt-3">
              {loading ? (
                <div className="h-6 w-28 bg-slate-200 rounded animate-pulse" />
              ) : placeData?.isOpenNow === true ? (
                <p className="text-lg font-semibold text-emerald-800">Open Now</p>
              ) : placeData?.isOpenNow === false ? (
                <p className="text-lg font-semibold text-slate-800">Closed Now</p>
              ) : (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-teal-800 underline"
                >
                  Check hours on Maps
                </a>
              )}
              <p className="text-xs text-slate-500 mt-1">Live status from Google Maps</p>
            </div>
          </div>

          {/* 2. Verified Google Maps Address */}
          <div className="p-5 lg:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
              <span>Branch Address</span>
              <MapPin className="w-4 h-4 text-teal-700" aria-hidden="true" />
            </div>
            <div className="mt-3">
              {loading ? (
                <div className="space-y-2">
                  <div className="h-4 w-full bg-slate-200 rounded animate-pulse" />
                  <div className="h-4 w-2/3 bg-slate-200 rounded animate-pulse" />
                </div>
              ) : placeData?.formattedAddress ? (
                <a
                  href="#location"
                  className="text-sm font-semibold text-slate-900 hover:text-teal-800 leading-snug block"
                >
                  {placeData.formattedAddress}
                </a>
              ) : (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-teal-800 underline"
                >
                  View address on Google Maps
                </a>
              )}
            </div>
          </div>

          {/* 3. Live Google Patient Rating */}
          <div className="p-5 lg:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
              <span>Google Rating</span>
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" aria-hidden="true" />
            </div>
            <div className="mt-3">
              {loading ? (
                <div className="h-6 w-24 bg-slate-200 rounded animate-pulse" />
              ) : placeData?.rating !== null && placeData?.rating !== undefined ? (
                <>
                  <p className="text-lg font-semibold text-slate-900 font-mono tabular-nums">
                    {placeData.rating.toFixed(1)} / 5.0
                  </p>
                  {placeData.userRatingCount !== null && (
                    <a
                      href="#reviews"
                      className="text-xs text-slate-500 hover:text-teal-800 mt-1 inline-block font-mono tabular-nums underline decoration-slate-300 underline-offset-4"
                    >
                      {placeData.userRatingCount} Google reviews
                    </a>
                  )}
                </>
              ) : (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-teal-800 underline"
                >
                  View reviews on Maps
                </a>
              )}
            </div>
          </div>

          {/* 4. Direct Telephone */}
          <div className="p-5 lg:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
              <span>Dispensary Desk</span>
              <Phone className="w-4 h-4 text-teal-700" aria-hidden="true" />
            </div>
            <div className="mt-3">
              {loading ? (
                <div className="h-6 w-32 bg-slate-200 rounded animate-pulse" />
              ) : placeData?.nationalPhoneNumber ? (
                <>
                  <a
                    href={`tel:${placeData.internationalPhoneNumber || placeData.nationalPhoneNumber}`}
                    className="text-lg font-semibold text-slate-900 hover:text-teal-800 font-mono tabular-nums block"
                  >
                    {placeData.nationalPhoneNumber}
                  </a>
                  <p className="text-xs text-slate-500 mt-1">Direct pharmacy telephone</p>
                </>
              ) : (
                <a
                  href="#consultation"
                  className="text-sm font-medium text-teal-800 underline"
                >
                  Request callback online
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
