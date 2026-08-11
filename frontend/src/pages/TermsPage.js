import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Info } from 'lucide-react';
import Navigation from '../components/Navigation';
import Footer from '../components/Footer';

/**
 * TermsPage — Full house-rules + cancellation & rebooking policy.
 * Linked from every checkout flow's required-acceptance checkbox.
 */
const IMPORTANT_INFO = [
  'Toiletries (e.g. shampoo, conditioner, toothpaste, lotion) are not provided. Please bring your own.',
  'Proper swimwear is required for swimming pool use.',
  'Towels are provided per person.',
  'Free Wi-Fi is available in the restaurant area, with limited access in rooms.',
  'Cable TV is available unless service is disrupted by the provider.',
  'A pet fee of ₱500 will be collected upon check-in (non-refundable).',
  'The use of LPG, butane, rice cookers, and electric stoves is prohibited except in the Riverview Villa, which has cooking facilities.',
  'Potipot Island is currently closed to visitors; however, boating tours for a closer look can be arranged.',
  'Early check-in is welcome, and you may use resort facilities while waiting for your guestroom.',
];

const CANCEL_RULES = [
  { window: '14+ days before check-in', rule: 'Full refund, minus ₱1,000 processing fee.' },
  { window: '7 – 13 days before check-in', rule: '50 % refund.' },
  { window: 'Less than 7 days before check-in', rule: 'No refund.' },
  { window: 'Force Majeure events', rule: 'Full refund, minus ₱1,000 processing fee.' },
];

const REBOOK_RULES = [
  { reason: 'Personal reasons', rule: 'Allowed up to 7 days before check-in, subject to availability.' },
  { reason: 'Force Majeure events', rule: 'Free rebooking, subject to availability.' },
  { reason: 'Limit', rule: 'Maximum of 2 rebookings, which must be utilised within 6 months of the original booking date.' },
];

const TermsPage = () => (
  <div className="min-h-screen bg-white" data-testid="terms-page">
    <Navigation />

    {/* Hero band */}
    <section className="relative pt-28 sm:pt-32 pb-10 sm:pb-14 px-4 sm:px-8 bg-slate-900 text-white">
      <div className="max-w-3xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-amber-300 hover:text-amber-200 transition-colors mb-4"
          data-testid="terms-back-home"
        >
          <ArrowLeft size={12} /> Back to home
        </Link>
        <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-amber-300 mb-3">
          Guest House Rules
        </p>
        <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-light leading-tight tracking-tight">
          Terms &amp; <em className="italic font-fraunces text-amber-300">Conditions</em>
        </h1>
        <p className="mt-4 text-sm sm:text-base text-white/70 leading-relaxed max-w-2xl">
          Please read and understand the following before completing your booking. By ticking the
          acceptance box on any of our checkout pages you agree to abide by everything on this page.
        </p>
      </div>
    </section>

    {/* Important Information */}
    <section className="py-12 sm:py-16 px-4 sm:px-8" data-testid="terms-important-info">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-2 mb-6">
          <Info size={16} className="text-amber-600" />
          <h2 className="text-[11px] uppercase tracking-[0.28em] font-bold text-amber-700">
            Important Information
          </h2>
        </div>
        <ol className="space-y-4 counter-reset-[terms]">
          {IMPORTANT_INFO.map((line, i) => (
            <li key={line} className="flex items-start gap-4" data-testid={`terms-info-${i + 1}`}>
              <span
                aria-hidden="true"
                className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-100 text-amber-800 grid place-items-center text-sm font-semibold tabular-nums"
              >
                {i + 1}
              </span>
              <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed pt-1">{line}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>

    {/* Cancellation & Rebooking */}
    <section className="py-12 sm:py-16 px-4 sm:px-8 border-t border-slate-100 bg-slate-50" data-testid="terms-cancel">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-2 mb-6">
          <ShieldCheck size={16} className="text-amber-600" />
          <h2 className="text-[11px] uppercase tracking-[0.28em] font-bold text-amber-700">
            Cancellation &amp; Rebooking Policy
          </h2>
        </div>

        <h3 className="font-display text-2xl font-normal text-slate-900 mb-4">Cancellations</h3>
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden mb-10">
          <table className="w-full text-sm">
            <tbody>
              {CANCEL_RULES.map((r, i) => (
                <tr
                  key={r.window}
                  className={i > 0 ? 'border-t border-slate-100' : ''}
                  data-testid={`terms-cancel-row-${i + 1}`}
                >
                  <td className="px-4 sm:px-5 py-3.5 text-slate-800 font-medium align-top w-1/2 sm:w-2/5">
                    {r.window}
                  </td>
                  <td className="px-4 sm:px-5 py-3.5 text-slate-600 leading-relaxed">{r.rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="font-display text-2xl font-normal text-slate-900 mb-4">Rebooking</h3>
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <tbody>
              {REBOOK_RULES.map((r, i) => (
                <tr
                  key={r.reason}
                  className={i > 0 ? 'border-t border-slate-100' : ''}
                  data-testid={`terms-rebook-row-${i + 1}`}
                >
                  <td className="px-4 sm:px-5 py-3.5 text-slate-800 font-medium align-top w-1/2 sm:w-2/5">
                    {r.reason}
                  </td>
                  <td className="px-4 sm:px-5 py-3.5 text-slate-600 leading-relaxed">{r.rule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    {/* Closing */}
    <section className="py-12 sm:py-16 px-4 sm:px-8 border-t border-slate-100" data-testid="terms-closing">
      <div className="max-w-3xl mx-auto text-center">
        <p className="font-display text-2xl sm:text-3xl leading-snug text-slate-900 font-light">
          We look forward to hosting you at{' '}
          <em className="italic font-fraunces text-amber-600">Potipot Gateway Resort</em>.
        </p>
        <p className="mt-4 text-sm text-slate-600 max-w-xl mx-auto">
          Should you have any questions or need assistance, please feel free to contact us through
          our reservation department at{' '}
          <a href="tel:+639773061095" className="text-amber-700 font-semibold hover:underline">
            +63 977 306 1095
          </a>{' '}
          or{' '}
          <a
            href="mailto:potipotgateway@potipotgateway.com"
            className="text-amber-700 font-semibold hover:underline break-all"
          >
            potipotgateway@potipotgateway.com
          </a>
          .
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 rounded-full border border-slate-900 text-slate-900 hover:bg-slate-900 hover:text-white transition-colors px-6 py-2.5 text-xs uppercase tracking-widest font-semibold"
          data-testid="terms-back-home-cta"
        >
          <ArrowLeft size={12} /> Back to home
        </Link>
      </div>
    </section>

    <Footer />
  </div>
);

export default TermsPage;
