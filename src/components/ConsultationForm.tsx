import React, { useState, useEffect } from 'react';
import { CheckCircle2, Phone } from 'lucide-react';
import { PHARMACY_SERVICES } from '../data/pharmacyServices';
import { LivePlaceData } from '../types/pharmacy';
import type { FormPrefillPayload } from '../types/voiceAgent';

interface ConsultationFormProps {
  placeData: LivePlaceData | null;
  selectedServiceId: string;
  voicePrefill?: FormPrefillPayload | null;
}

type RequestMode = 'consultation' | 'prescription';

interface FormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  gpSurgery?: string;
}

export function ConsultationForm({
  placeData,
  selectedServiceId,
  voicePrefill,
}: ConsultationFormProps) {
  const [mode, setMode] = useState<RequestMode>('consultation');
  const [serviceId, setServiceId] = useState<string>(
    selectedServiceId || 'pharmacy-first'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredWindow, setPreferredWindow] = useState('Morning (09:00 – 12:30)');
  const [gpSurgery, setGpSurgery] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (selectedServiceId) {
      setServiceId(selectedServiceId);
      setMode(
        selectedServiceId === 'nhs-prescriptions' ? 'prescription' : 'consultation'
      );
    }
  }, [selectedServiceId]);

  useEffect(() => {
    if (!voicePrefill) return;
    setSubmittedRef(null);
    setErrors({});
    setMode(voicePrefill.mode);
    if (voicePrefill.serviceId) setServiceId(voicePrefill.serviceId);
    if (voicePrefill.fullName !== undefined) setFullName(voicePrefill.fullName);
    if (voicePrefill.phone !== undefined) setPhone(voicePrefill.phone);
    if (voicePrefill.email !== undefined) setEmail(voicePrefill.email);
    if (voicePrefill.gpSurgery !== undefined) setGpSurgery(voicePrefill.gpSurgery);
    if (voicePrefill.preferredWindow !== undefined) {
      setPreferredWindow(voicePrefill.preferredWindow);
    }
    if (voicePrefill.notes !== undefined) setNotes(voicePrefill.notes);
  }, [voicePrefill]);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    const digits = phone.replace(/[\s\-()+]/g, '');
    if (digits.length < 10 || digits.length > 15) {
      nextErrors.phone = 'Enter a valid UK telephone or mobile number.';
    }
    if (mode === 'prescription' && gpSurgery.trim().length < 2) {
      nextErrors.gpSurgery = 'Enter your GP surgery name for EPS nomination.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const refCode = `SDM-${Math.floor(100000 + Math.random() * 900000)}`;
    setSubmittedRef(refCode);
  };

  const handleResetForm = () => {
    setSubmittedRef(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setGpSurgery('');
    setNotes('');
    setErrors({});
  };

  const selectedServiceTitle =
    PHARMACY_SERVICES.find((s) => s.id === serviceId)?.title ??
    'Pharmacist Consultation';

  return (
    <section
      id="consultation"
      aria-labelledby="consultation-heading"
      className="py-16 lg:py-24 bg-white border-t border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Explanation Column */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold text-teal-800 mb-2">
                Online Appointment &amp; EPS Desk
              </p>
              <h2
                id="consultation-heading"
                className="font-display text-3xl lg:text-4xl font-medium tracking-tight text-slate-900"
                style={{ textWrap: 'balance' }}
              >
                Book a private consultation or nominate your prescriptions
              </h2>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                Reserve a slot with our resident pharmacist or request NHS Electronic Prescription Service nomination. No referral letter is required for Pharmacy First or blood pressure checks.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">
                What happens after you submit
              </h3>
              <ol className="space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-teal-800 mt-0.5">
                    01.
                  </span>
                  <span>
                    Our dispensary team reviews your preferred window and clinical service request.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-teal-800 mt-0.5">
                    02.
                  </span>
                  <span>
                    We confirm your appointment or EPS transfer directly by phone or email.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-teal-800 mt-0.5">
                    03.
                  </span>
                  <span>
                    For urgent medication advice during opening hours, telephone the pharmacy desk directly.
                  </span>
                </li>
              </ol>

              {placeData?.nationalPhoneNumber && (
                <div className="pt-4 border-t border-slate-200 flex items-center gap-3">
                  <Phone className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                  <div className="text-sm">
                    <span className="text-slate-600">Direct desk: </span>
                    <a
                      href={`tel:${placeData.internationalPhoneNumber || placeData.nationalPhoneNumber}`}
                      className="font-mono tabular-nums font-semibold text-slate-900 hover:text-teal-800 underline decoration-slate-300 underline-offset-4"
                    >
                      {placeData.nationalPhoneNumber}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Interactive Form Card */}
          <div className="lg:col-span-7">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 lg:p-8 shadow-sm shadow-slate-900/5">
              {submittedRef ? (
                <div className="py-6 space-y-5" role="status" aria-live="polite">
                  <div className="flex items-center gap-3 text-emerald-800">
                    <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                    <h3 className="text-xl font-semibold text-slate-900">
                      Request received
                    </h3>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Thank you, <span className="font-semibold text-slate-900">{fullName}</span>. Your{' '}
                    {mode === 'consultation'
                      ? `consultation request for ${selectedServiceTitle}`
                      : 'NHS Electronic Prescription nomination request'}{' '}
                    has been prepared with reference{' '}
                    <span className="font-mono font-semibold text-slate-900">{submittedRef}</span>.
                  </p>
                  <div className="bg-white border border-slate-200 rounded-lg p-4 text-sm text-slate-700 space-y-1.5">
                    <p>
                      <span className="text-slate-500">Contact:</span> {email} ·{' '}
                      <span className="font-mono tabular-nums">{phone}</span>
                    </p>
                    <p>
                      <span className="text-slate-500">Preferred window:</span> {preferredWindow}
                    </p>
                    {mode === 'prescription' && gpSurgery && (
                      <p>
                        <span className="text-slate-500">GP Surgery:</span> {gpSurgery}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-4 py-2.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Submit another request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {/* Mode Switcher */}
                  <div
                    className="grid grid-cols-2 gap-1 p-1 bg-slate-200/70 rounded-lg"
                    role="tablist"
                    aria-label="Request type"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'consultation'}
                      onClick={() => setMode('consultation')}
                      className={`py-2.5 px-4 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                        mode === 'consultation'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Book Consultation
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'prescription'}
                      onClick={() => setMode('prescription')}
                      className={`py-2.5 px-4 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                        mode === 'prescription'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Prescription Request
                    </button>
                  </div>

                  {mode === 'consultation' ? (
                    <div>
                      <label
                        htmlFor="service-select"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Clinical Service
                      </label>
                      <select
                        id="service-select"
                        value={serviceId}
                        onChange={(e) => setServiceId(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
                      >
                        {PHARMACY_SERVICES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.number}. {s.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor="gp-surgery"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Registered GP Surgery
                      </label>
                      <input
                        id="gp-surgery"
                        type="text"
                        value={gpSurgery}
                        onChange={(e) => setGpSurgery(e.target.value)}
                        placeholder="e.g. Walton Medical Centre"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
                      />
                      {errors.gpSurgery && (
                        <p className="mt-1 text-xs text-red-700">{errors.gpSurgery}</p>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="patient-name"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="patient-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
                      />
                      {errors.fullName && (
                        <p className="mt-1 text-xs text-red-700">{errors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="patient-phone"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Telephone / Mobile
                      </label>
                      <input
                        id="patient-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0151 000 0000"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs text-red-700">{errors.phone}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="patient-email"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Email Address
                      </label>
                      <input
                        id="patient-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs text-red-700">{errors.email}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="preferred-window"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        Preferred Time Window
                      </label>
                      <select
                        id="preferred-window"
                        value={preferredWindow}
                        onChange={(e) => setPreferredWindow(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
                      >
                        <option value="Morning (09:00 – 12:30)">Morning (09:00 – 12:30)</option>
                        <option value="Afternoon (12:30 – 16:30)">Afternoon (12:30 – 16:30)</option>
                        <option value="Late Afternoon (16:30 – close)">
                          Late Afternoon (16:30 – close)
                        </option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="clinical-notes"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      {mode === 'consultation'
                        ? 'Brief Symptom or Appointment Note (Optional)'
                        : 'Prescription Items or Collection Note (Optional)'}
                    </label>
                    <textarea
                      id="clinical-notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={
                        mode === 'consultation'
                          ? 'Share any helpful context for the pharmacist...'
                          : 'Let us know if you would like SMS ready-for-collection alerts...'
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                    <p className="text-xs text-slate-500">
                      Do not submit emergency symptoms online. Call NHS 111 or 999 in emergencies.
                    </p>
                    <button
                      type="submit"
                      className="px-6 py-3 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                    >
                      {mode === 'consultation'
                        ? 'Request Consultation'
                        : 'Submit Prescription Request'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
