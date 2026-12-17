import React from 'react';
import { LivePlaceData } from '../types/pharmacy';
import { SEDEM_MAPS_SHORT_LINK } from '../data/pharmacyServices';
import { PharmacyLogo } from './PharmacyLogo';
import { ShieldCheck, Award } from 'lucide-react';

interface FooterProps {
  placeData: LivePlaceData | null;
}

export function Footer({ placeData }: FooterProps) {
  const pharmacyName = placeData?.displayName || 'Sedem Pharmacy';

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-slate-800">
          <div className="md:col-span-5 space-y-4">
            <div className="bg-white/5 inline-block p-3 rounded-2xl border border-white/10">
              <PharmacyLogo
                brandName={pharmacyName}
                imageClassName="h-9 w-auto object-contain brightness-0 invert"
              />
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Community NHS and private healthcare provider in Liverpool. Delivering prompt electronic prescription dispensing, clinical consultations, and preventive health screenings.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-800/50 text-emerald-300 text-xs font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>GPhC Regulated</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-950/60 border border-teal-800/50 text-teal-300 text-xs font-medium">
                <Award className="w-4 h-4 text-teal-400" aria-hidden="true" />
                <span>NHS Partner</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3 text-sm">
            <p className="text-xs font-semibold text-white tracking-wider uppercase">Navigation</p>
            <ul className="space-y-2 text-slate-400">
              <li>
                <a href="#services" className="hover:text-white transition-colors">
                  Clinical Services
                </a>
              </li>
              <li>
                <a href="#location" className="hover:text-white transition-colors">
                  Hours &amp; Map
                </a>
              </li>
              <li>
                <a href="#reviews" className="hover:text-white transition-colors">
                  Google Reviews
                </a>
              </li>
              <li>
                <a href="#consultation" className="hover:text-white transition-colors">
                  Book Consultation
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3 text-sm">
            <p className="text-xs font-semibold text-white tracking-wider uppercase">Branch Contact</p>
            {placeData?.formattedAddress && (
              <p className="text-slate-400 leading-relaxed">{placeData.formattedAddress}</p>
            )}
            {placeData?.nationalPhoneNumber && (
              <p>
                <a
                  href={`tel:${placeData.internationalPhoneNumber || placeData.nationalPhoneNumber}`}
                  className="font-mono tabular-nums text-slate-200 hover:text-white underline decoration-slate-600 underline-offset-4 text-base font-medium"
                >
                  {placeData.nationalPhoneNumber}
                </a>
              </p>
            )}
            <p className="pt-1">
              <a
                href={placeData?.googleMapsURI || SEDEM_MAPS_SHORT_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal-400 hover:text-teal-300 underline underline-offset-4 font-medium"
              >
                View verified branch on Google Maps
              </a>
            </p>
          </div>
        </div>

        <div className="pt-8 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {pharmacyName}. All rights reserved. NHS community pharmacy services subject to clinical eligibility.
          </p>
          <p>
            Google Maps integration subject to{' '}
            <a
              href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-slate-200"
            >
              Google Maps End User Terms
            </a>{' '}
            and{' '}
            <a
              href="https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-slate-200"
            >
              Google Privacy Policy
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
