import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Star, ExternalLink } from 'lucide-react';
import { LivePlaceData, PlaceReviewItem } from '../types/pharmacy';
import { SEDEM_MAPS_SHORT_LINK } from '../data/pharmacyServices';

interface ReviewsSectionProps {
  placeData: LivePlaceData | null;
  loading: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'G';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

function ReviewCard({ review }: { review: PlaceReviewItem }) {
  const [expanded, setExpanded] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const authorName = review.authorAttribution?.displayName || 'Google Maps Reviewer';
  const reviewText =
    review.text || `Rated ${review.rating ?? 5} stars on Google Maps.`;
  const isLong = reviewText.length > 220;
  const displayedText =
    isLong && !expanded ? `${reviewText.slice(0, 220).trimEnd()}...` : reviewText;

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="bg-white/[0.04] border border-white/10 hover:border-white/20 rounded-2xl p-6 flex flex-col justify-between transition-colors"
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            {review.authorAttribution?.photoURI && !avatarFailed ? (
              <img
                src={review.authorAttribution.photoURI}
                alt={authorName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0"
              />
            ) : (
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-emerald-200 text-xs font-semibold flex items-center justify-center shrink-0"
              >
                {getInitials(authorName)}
              </div>
            )}
            <div className="min-w-0">
              {review.authorAttribution?.uri ? (
                <a
                  href={review.authorAttribution.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-white hover:text-emerald-200 underline decoration-white/25 underline-offset-4 truncate block"
                >
                  {authorName}
                </a>
              ) : (
                <p className="text-sm font-semibold text-white truncate">
                  {authorName}
                </p>
              )}
              {review.relativePublishTimeDescription && (
                <p className="text-xs text-slate-300/80 mt-0.5">
                  {review.relativePublishTimeDescription}
                </p>
              )}
            </div>
          </div>

          <div
            className="flex items-center gap-0.5 shrink-0 pt-1"
            aria-label={`${review.rating ?? 5} out of 5 stars`}
          >
            {Array.from({ length: 5 }).map((_, sIdx) => (
              <Star
                key={sIdx}
                className={`w-3.5 h-3.5 ${
                  sIdx < Math.round(review.rating ?? 0)
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-white/20'
                }`}
                aria-hidden="true"
              />
            ))}
          </div>
        </div>

        <p className="text-sm text-slate-200/95 leading-relaxed tracking-[0.005em]">
          {displayedText}
        </p>
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="mt-2 text-xs font-semibold text-emerald-200 hover:text-white underline underline-offset-4"
          >
            {expanded ? 'Show less' : 'Read full review'}
          </button>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-2 text-xs text-slate-300/80">
        <span>Google review</span>
        {review.googleMapsURI && (
          <a
            href={review.googleMapsURI}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-emerald-200 hover:text-white"
          >
            <span>View on Maps</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </motion.article>
  );
}

export function ReviewsSection({ placeData, loading }: ReviewsSectionProps) {
  const reviews = placeData?.reviews ?? [];
  const mapsUrl = placeData?.googleMapsURI || SEDEM_MAPS_SHORT_LINK;

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="py-16 lg:py-24 bg-[#062420] text-white"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 60% 50% at 85% 15%, rgba(20, 184, 166, 0.12), transparent 60%)',
      }}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-emerald-200 mb-2 tracking-[0.01em]">
              Patient Feedback on Google Maps
            </p>
            <h2
              id="reviews-heading"
              className="font-display text-3xl lg:text-4xl font-medium tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Verified community reviews
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {!loading && placeData?.rating !== null && placeData?.rating !== undefined && (
              <div className="flex items-center gap-4 bg-white/[0.06] border border-white/15 rounded-xl px-5 py-3.5 shrink-0">
                <div>
                  <p className="text-2xl font-semibold text-white font-mono tabular-nums">
                    {placeData.rating.toFixed(1)}
                  </p>
                  <p className="text-xs text-slate-300">Out of 5.0</p>
                </div>
                <div className="h-8 w-px bg-white/15" aria-hidden="true" />
                <div>
                  <div className="flex items-center gap-0.5 text-amber-400" aria-hidden="true">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < Math.round(placeData.rating ?? 0)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-white/20'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-slate-200 mt-1 font-mono tabular-nums">
                    {placeData.userRatingCount ?? reviews.length} Google reviews
                  </p>
                </div>
              </div>
            )}

            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-slate-950 bg-white hover:bg-emerald-50 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <span>All Reviews on Google</span>
              <ExternalLink className="w-4 h-4 text-slate-700" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Optional Google AI Review Summary */}
        {!loading && placeData?.reviewSummary?.text && (
          <div className="mb-8 bg-white/[0.06] border border-white/15 rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <p className="text-xs font-semibold text-emerald-200">
                Summary of Google reviews
              </p>
              {placeData.reviewSummary.disclosureText && (
                <p className="text-xs text-slate-300">
                  {placeData.reviewSummary.disclosureText}
                </p>
              )}
            </div>
            <p className="text-sm text-slate-100 leading-relaxed">
              {placeData.reviewSummary.text}
            </p>
            {placeData.reviewSummary.reviewsURI && (
              <a
                href={placeData.reviewSummary.reviewsURI}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 mt-3 text-xs font-medium text-emerald-200 underline underline-offset-4"
              >
                <span>Read full reviews on Google Maps</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white/[0.05] border border-white/10 rounded-2xl p-6 space-y-3 animate-pulse"
              >
                <div className="h-4 w-24 bg-white/10 rounded" />
                <div className="h-16 w-full bg-white/10 rounded" />
                <div className="h-4 w-32 bg-white/10 rounded" />
              </div>
            ))}
          </div>
        ) : reviews.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reviews.map((rev, idx) => (
                <ReviewCard
                  key={`${rev.authorAttribution?.displayName ?? 'review'}-${idx}`}
                  review={rev}
                />
              ))}
            </div>

            {placeData?.attributions && placeData.attributions.length > 0 && (
              <div className="mt-6 text-xs text-slate-300/80 flex flex-wrap items-center gap-3">
                <span>Source attributions:</span>
                {placeData.attributions.map((attr, idx) =>
                  attr.providerURI ? (
                    <a
                      key={`${attr.provider}-${idx}`}
                      href={attr.providerURI}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-white"
                    >
                      {attr.provider}
                    </a>
                  ) : (
                    <span key={`${attr.provider}-${idx}`}>{attr.provider}</span>
                  )
                )}
              </div>
            )}
          </>
        ) : (
          <div className="bg-white/[0.05] border border-white/15 rounded-2xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-base font-semibold text-white">
                Patient ratings &amp; feedback
              </p>
              <p className="text-sm text-slate-300 mt-1">
                Read the latest verified patient reviews directly on Sedem Pharmacy&apos;s Google Maps listing.
              </p>
            </div>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-950 bg-white hover:bg-emerald-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Read Reviews on Google Maps</span>
              <ExternalLink className="w-4 h-4 text-slate-700" aria-hidden="true" />
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
