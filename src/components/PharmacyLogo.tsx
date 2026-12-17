import React, { useState } from 'react';
import { Stethoscope } from 'lucide-react';

interface PharmacyLogoProps {
  brandName?: string;
  className?: string;
  imageClassName?: string;
}

const OFFICIAL_LOGO_URL = 'https://sedempharmacy.com/wp-content/uploads/2023/03/Untitled-design-2.png';

export function PharmacyLogo({
  brandName = 'Sedem Pharmacy',
  className = 'flex items-center gap-2.5',
  imageClassName = 'h-9 w-auto object-contain',
}: PharmacyLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={className}>
        <div className="w-9 h-9 rounded-xl bg-teal-800 text-white flex items-center justify-center shrink-0 shadow-xs">
          <Stethoscope className="w-5 h-5 text-emerald-200" aria-hidden="true" />
        </div>
        <span className="font-display text-xl font-semibold tracking-tight text-slate-900">
          {brandName}
        </span>
      </div>
    );
  }

  return (
    <div className={className}>
      <img
        src={OFFICIAL_LOGO_URL}
        alt={`${brandName} official logo`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={imageClassName}
      />
      <span className="sr-only font-display text-xl font-semibold tracking-tight text-slate-900">
        {brandName}
      </span>
    </div>
  );
}
