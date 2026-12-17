import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Stethoscope } from 'lucide-react';
import { PHARMACY_SERVICES } from '../data/pharmacyServices';
import { PharmacyService, ServiceCategory } from '../types/pharmacy';

interface ServicesSectionProps {
  onSelectService: (service: PharmacyService) => void;
}

const FILTER_TABS: Array<{ key: ServiceCategory; label: string }> = [
  { key: 'all', label: 'All Services' },
  { key: 'prescriptions', label: 'Prescriptions' },
  { key: 'nhs-clinical', label: 'NHS Clinical' },
  { key: 'walk-in', label: 'Walk-In Checks' },
];

function ServiceImage({ src, alt, title }: { src: string; alt: string; title: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-slate-100 text-center">
        <Stethoscope className="w-8 h-8 text-teal-700 mb-2" aria-hidden="true" />
        <p className="text-xs font-medium text-slate-700">{title}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

export function ServicesSection({ onSelectService }: ServicesSectionProps) {
  const [activeFilter, setActiveFilter] = useState<ServiceCategory>('all');

  const visibleServices =
    activeFilter === 'all'
      ? PHARMACY_SERVICES
      : PHARMACY_SERVICES.filter((s) => s.category === activeFilter);

  return (
    <section id="services" aria-labelledby="services-heading" className="py-16 lg:py-24 bg-slate-50">
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {/* Header & Interactive Segmented Filter */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-teal-800 mb-2">
              Clinical Capabilities &amp; NHS Care
            </p>
            <h2
              id="services-heading"
              className="font-display text-3xl lg:text-4xl font-medium tracking-tight text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              Everyday dispensing and private clinical consultations
            </h2>
          </div>

          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/75 rounded-lg self-start lg:self-auto"
            role="tablist"
            aria-label="Filter pharmacy services"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(tab.key)}
                  className={`relative px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-slate-950'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeServiceFilter"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 bg-white rounded-md shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleServices.map((service, idx) => {
            const isWide = activeFilter === 'all' && idx < 2;
            const hasImage = Boolean(service.image);

            return (
              <motion.article
                key={service.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className={`group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-700/35 hover:shadow-md hover:shadow-slate-900/5 ${
                  isWide ? 'lg:col-span-2' : ''
                }`}
              >
                <div
                  className={`grid h-full ${
                    isWide && hasImage
                      ? 'grid-cols-1 md:grid-cols-12'
                      : 'grid-cols-1'
                  }`}
                >
                  <div
                    className={`p-6 lg:p-8 flex flex-col justify-between ${
                      isWide && hasImage ? 'md:col-span-7' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                        <span className="font-mono font-semibold text-teal-800">
                          {service.number}.
                        </span>
                        <span>{service.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{service.eligibility}</span>
                      </div>

                      <h3 className="text-xl font-semibold text-slate-900 tracking-tight group-hover:text-teal-900 transition-colors">
                        {service.title}
                      </h3>

                      <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                        {service.summary}
                      </p>

                      <ul className="mt-4 space-y-1.5 text-sm text-slate-700">
                        {service.highlights.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <span className="text-teal-700 font-semibold" aria-hidden="true">
                              –
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                      <span className="text-xs text-slate-500">{service.turnaround}</span>
                      <button
                        type="button"
                        onClick={() => onSelectService(service)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:text-teal-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                      >
                        <span>Request service</span>
                        <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {hasImage && (
                    <div
                      className={`${
                        isWide
                          ? 'md:col-span-5 min-h-[220px] md:min-h-full border-t md:border-t-0 md:border-l border-slate-200'
                          : 'aspect-[4/3] border-t border-slate-200'
                      } bg-slate-100 overflow-hidden`}
                    >
                      <ServiceImage
                        src={service.image!}
                        alt={service.imageAlt || service.title}
                        title={service.title}
                      />
                    </div>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
