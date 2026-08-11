import React from 'react';
import { Landmark, Phone, Mail, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';

/**
 * DownpaymentNotice — reusable checkout callout showing:
 *   - Contact channels
 *   - 30% downpayment requirement (auto-computed from `total`)
 *   - Bank deposit details
 *
 * Works on dark (translucent) checkout panels by default; pass tone="light"
 * for use on light backgrounds.
 */
const BANK_B = {
  name: 'China Bank',
  accountName: 'Potipot Gateway Resort',
  accountNumber: '1234-5678-90',
};

const PHONE = '+63 977 306 1095';
const EMAIL = 'potipotgateway@potipotgateway.com';

const CopyRow = ({ label, value, testId, tone }) => {
  const [copied, setCopied] = React.useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} copied`);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Could not copy — please copy manually.');
    }
  };
  const rowCls =
    tone === 'light'
      ? 'flex items-center justify-between gap-3 py-1.5 text-[12px] text-slate-800'
      : 'flex items-center justify-between gap-3 py-1.5 text-[12px] text-white/85';
  const labelCls = tone === 'light' ? 'text-slate-500 shrink-0' : 'text-white/50 shrink-0';
  const btnCls =
    tone === 'light'
      ? 'inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:border-amber-500 hover:text-amber-700 transition-colors'
      : 'inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-white/80 hover:border-amber-300/70 hover:text-amber-200 transition-colors';
  return (
    <div className={rowCls}>
      <span className={labelCls}>{label}</span>
      <span className="flex items-center gap-2 min-w-0">
        <span className="font-stat tabular-nums truncate" data-testid={`${testId}-value`}>{value}</span>
        <button
          type="button"
          onClick={onCopy}
          className={btnCls}
          data-testid={`${testId}-copy`}
          aria-label={`Copy ${label}`}
        >
          {copied ? <Check size={10} strokeWidth={3} /> : <Copy size={10} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </span>
    </div>
  );
};

const DownpaymentNotice = ({ total = 0, tone = 'dark', testIdPrefix = 'downpayment' }) => {
  const downpayment = Math.round((Number(total) || 0) * 0.3);
  const isLight = tone === 'light';

  const wrapCls = isLight
    ? 'rounded-2xl border border-amber-500/40 bg-amber-50 p-4 sm:p-5'
    : 'rounded-2xl border border-amber-300/30 bg-slate-900/40 backdrop-blur p-4 sm:p-5';
  const eyebrowCls = isLight
    ? 'text-[10px] uppercase tracking-[0.28em] font-bold text-amber-700'
    : 'text-[10px] uppercase tracking-[0.28em] font-bold text-amber-300';
  const headingCls = isLight
    ? 'text-sm font-semibold text-slate-900 leading-snug'
    : 'text-sm font-semibold text-white leading-snug';
  const bodyCls = isLight ? 'text-[12px] text-slate-700 leading-relaxed' : 'text-[12px] text-white/75 leading-relaxed';
  const dividerCls = isLight ? 'my-3 border-t border-amber-500/20' : 'my-3 border-t border-white/10';
  const amountCls = isLight ? 'text-amber-700 font-stat text-2xl tabular-nums' : 'text-amber-300 font-stat text-2xl tabular-nums';
  const linkCls = isLight
    ? 'text-amber-700 font-semibold hover:underline break-all'
    : 'text-amber-300 font-semibold hover:underline break-all';

  return (
    <div className={wrapCls} data-testid={testIdPrefix}>
      <div className="flex items-center gap-2 mb-2">
        <Landmark size={14} className={isLight ? 'text-amber-700' : 'text-amber-300'} />
        <span className={eyebrowCls}>30% Downpayment · Bank Deposit</span>
      </div>

      <p className={headingCls}>
        A <span className={isLight ? 'text-amber-700' : 'text-amber-300'}>30% downpayment</span> is required to confirm your reservation.
      </p>
      <p className={`${bodyCls} mt-1`}>
        If you wish to discuss your vacation in detail, please reach us via the channels below or email the scanned copy of your deposit slip — we&apos;ll send your confirmation letter once received.
      </p>

      {total > 0 && (
        <div className={`mt-3 flex items-baseline justify-between gap-3 ${isLight ? 'border-t border-amber-500/20 pt-3' : 'border-t border-white/10 pt-3'}`} data-testid={`${testIdPrefix}-amount`}>
          <span className={bodyCls}>Estimated 30% of ₱{total.toLocaleString()}</span>
          <span className={amountCls}>₱{downpayment.toLocaleString()}</span>
        </div>
      )}

      {/* Contact channels */}
      <div className={dividerCls} />
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-[12px]">
          <Phone size={12} className={isLight ? 'text-amber-700' : 'text-amber-300'} />
          <a href={`tel:${PHONE.replace(/\s+/g, '')}`} className={linkCls} data-testid={`${testIdPrefix}-phone`}>
            {PHONE}
          </a>
        </div>
        <div className="flex items-center gap-2 text-[12px]">
          <Mail size={12} className={isLight ? 'text-amber-700' : 'text-amber-300'} />
          <a href={`mailto:${EMAIL}`} className={linkCls} data-testid={`${testIdPrefix}-email`}>
            {EMAIL}
          </a>
        </div>
      </div>

      {/* Bank details — Manual Bank Transfer */}
      <div className={dividerCls} />
      <div
        className={
          isLight
            ? 'rounded-xl border border-amber-500/30 bg-white/70 p-3 sm:p-4'
            : 'rounded-xl border border-amber-300/25 bg-white/5 p-3 sm:p-4'
        }
        data-testid={`${testIdPrefix}-option-b`}
      >
        <p className={`${eyebrowCls} mb-2`}>Manual Bank Transfer</p>
        <CopyRow label="Bank" value={BANK_B.name} testId={`${testIdPrefix}-bank-b-name`} tone={tone} />
        <CopyRow label="Account Name" value={BANK_B.accountName} testId={`${testIdPrefix}-bank-b-account-name`} tone={tone} />
        <CopyRow label="Account No." value={BANK_B.accountNumber} testId={`${testIdPrefix}-bank-b-account-no`} tone={tone} />

        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(BANK_B.accountNumber);
              toast.success('Account number copied to clipboard');
            } catch {
              toast.error('Could not copy — please copy manually.');
            }
          }}
          className={
            isLight
              ? 'mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-[12px] uppercase tracking-widest px-4 py-2.5 transition-colors'
              : 'mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-900 font-semibold text-[12px] uppercase tracking-widest px-4 py-2.5 transition-colors'
          }
          data-testid={`${testIdPrefix}-bank-b-copy-btn`}
        >
          <Copy size={14} />
          <span>Copy Account Number</span>
        </button>
      </div>

      <p className={`${bodyCls} mt-3 italic`}>
        Please email the scanned copy of the deposit slip — we&apos;ll send your confirmation letter once received.
      </p>
    </div>
  );
};

export default DownpaymentNotice;
