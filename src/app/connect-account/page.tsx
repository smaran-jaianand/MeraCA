'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAAStore } from '@/stores/aaStore';
import type { AAData } from '@/stores/aaStore';

// ─── Bank metadata ─────────────────────────────────────────────────────────

const BANKS = [
  { id: 'HDFC',  label: 'HDFC Bank',  color: '#004C8F', textColor: '#fff', abbr: 'H' },
  { id: 'ICICI', label: 'ICICI Bank', color: '#F96B00', textColor: '#fff', abbr: 'I' },
  { id: 'SBI',   label: 'SBI',        color: '#22408A', textColor: '#fff', abbr: 'S' },
  { id: 'Axis',  label: 'Axis Bank',  color: '#97144D', textColor: '#fff', abbr: 'A' },
];

type Step = 'select' | 'otp' | 'fetching' | 'done';

// ─── Page ──────────────────────────────────────────────────────────────────

export default function ConnectAccountPage() {
  const router  = useRouter();
  const { data: aaData, setData, loadFromStorage } = useAAStore();

  const [step, setStep]           = useState<Step>('select');
  const [bank, setBank]           = useState<string>('');
  const [phone, setPhone]         = useState<string>('');
  const [sessionId, setSessionId] = useState<string>('');
  const [otp, setOtp]             = useState<string>('');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState<string | null>(null);

  useEffect(() => { loadFromStorage(); }, []);
  useEffect(() => { if (aaData) router.replace('/'); }, [aaData]);

  // ── Step 1: Initiate consent ─────────────────────────────────────────────

  async function handleConnect() {
    if (!bank) { setError('Please select a bank'); return; }
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\s/g, ''))) {
      setError('Enter a valid 10-digit Indian mobile number');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res  = await fetch('/api/aa/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bank, phone }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Failed to initiate connection');
      setSessionId(json.sessionId);
      setStep('otp');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }

  // ── Step 2: Verify OTP ───────────────────────────────────────────────────

  async function handleVerifyOtp() {
    if (otp.length !== 6) { setError('Enter the 6-digit OTP'); return; }
    setError(null);
    setLoading(true);
    try {
      const res  = await fetch('/api/aa/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, otp }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'OTP verification failed');
      setStep('fetching');
      await handleFetchData();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Verification failed');
      setLoading(false);
    }
  }

  // ── Step 3: Fetch & store data ───────────────────────────────────────────

  async function handleFetchData() {
    try {
      const res  = await fetch('/api/aa/fetch-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Failed to fetch financial data');

      const d = json.data;
      const aaPayload: AAData = {
        bank:         json.bank,
        sessionId,
        account: {
          id:            d.account.id,
          bank:          d.account.bank,
          accountNumber: d.account.account_number,
          accountType:   d.account.account_type,
          balance:       d.account.balance,
          currency:      d.account.currency,
          ifscCode:      d.account.ifsc_code,
          holderName:    d.account.holder_name,
        },
        transactions: d.transactions,
        loan: d.loan
          ? {
              id:           d.loan.id,
              bank:         d.loan.bank,
              loanType:     d.loan.loan_type,
              principal:    d.loan.principal,
              outstanding:  d.loan.outstanding,
              emi:          d.loan.emi,
              interestRate: d.loan.interest_rate,
              tenureMonths: d.loan.tenure_months,
              startDate:    d.loan.start_date,
              endDate:      d.loan.end_date,
            }
          : null,
        investment: d.investment
          ? {
              id:             d.investment.id,
              bank:           d.investment.bank,
              investmentType: d.investment.investment_type,
              name:           d.investment.name,
              investedAmount: d.investment.invested_amount,
              currentValue:   d.investment.current_value,
              interestRate:   d.investment.interest_rate,
              maturityDate:   d.investment.maturity_date,
            }
          : null,
        fetchedAt: new Date().toISOString(),
      };

      setData(aaPayload);
      setStep('done');
      setTimeout(() => router.replace('/'), 1200);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to fetch data');
      setStep('otp');
    } finally {
      setLoading(false);
    }
  }

  function handleOtpChange(val: string) {
    setOtp(val.replace(/\D/g, '').slice(0, 6));
    setError(null);
  }

  const selectedBank = BANKS.find(b => b.id === bank);

  // ─── Render ────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#0E1117] flex items-center justify-center p-6">
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-10">
          <div className="size-10 bg-[#2962FF] rounded-xl flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-2xl">account_balance_wallet</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-100">Artha AI</h1>
        </div>

        <div className="bg-[#161B22] border border-[#2A2F38] rounded-2xl p-8">

          {/* ── done ─────────────────────────────────────────────────────── */}
          {step === 'done' && (
            <div className="text-center py-4">
              <div className="size-16 bg-[#22C55E]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="material-symbols-outlined text-[#22C55E] text-4xl">check_circle</span>
              </div>
              <h2 className="text-xl font-bold text-slate-100 mb-2">Account connected!</h2>
              <p className="text-sm text-slate-400">Redirecting to your dashboard…</p>
            </div>
          )}

          {/* ── fetching ─────────────────────────────────────────────────── */}
          {step === 'fetching' && (
            <div className="text-center py-4">
              <div className="size-16 bg-[#2962FF]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <div className="size-8 border-[3px] border-[#2962FF] border-t-transparent rounded-full animate-spin" />
              </div>
              <h2 className="text-xl font-bold text-slate-100 mb-2">Fetching your data…</h2>
              <p className="text-sm text-slate-400">
                Securely retrieving transactions and balances from {bank}
              </p>
            </div>
          )}

          {/* ── otp ──────────────────────────────────────────────────────── */}
          {step === 'otp' && (
            <>
              <button
                onClick={() => { setStep('select'); setOtp(''); setError(null); }}
                className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-200 mb-6 transition-colors"
              >
                <span className="material-symbols-outlined text-base">arrow_back</span>
                Back
              </button>

              <div className="flex items-center gap-3 mb-6">
                {selectedBank && (
                  <div
                    className="size-10 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0"
                    style={{ backgroundColor: selectedBank.color, color: selectedBank.textColor }}
                  >
                    {selectedBank.abbr}
                  </div>
                )}
                <div>
                  <h2 className="text-lg font-bold text-slate-100">Verify OTP</h2>
                  <p className="text-xs text-slate-400">Sent to +91 {phone.slice(-10)}</p>
                </div>
              </div>

              <p className="text-sm text-slate-400 mb-5">
                Enter the 6-digit OTP to grant consent for {selectedBank?.label} data access.
              </p>

              {/* Dev OTP hint */}
              <div className="bg-[#2962FF]/10 border border-[#2962FF]/20 rounded-lg p-3 mb-5 flex items-center gap-2">
                <span className="material-symbols-outlined text-[#2962FF] text-base">info</span>
                <p className="text-xs text-[#93B4FF]">
                  Simulated AA — use OTP <span className="font-bold text-white">123456</span>
                </p>
              </div>

              <input
                type="text"
                inputMode="numeric"
                pattern="\d*"
                maxLength={6}
                placeholder="● ● ● ● ● ●"
                value={otp}
                onChange={e => handleOtpChange(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleVerifyOtp()}
                className="w-full text-center text-2xl tracking-[0.5em] font-bold py-3 px-4 bg-[#0E1117] border border-[#2A2F38] rounded-xl text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#2962FF] mb-4"
              />

              {error && (
                <div className="bg-[#EF4444]/10 border border-[#EF4444]/20 rounded-lg p-3 mb-4 text-sm text-[#EF4444]">
                  {error}
                </div>
              )}

              <button
                onClick={handleVerifyOtp}
                disabled={loading || otp.length !== 6}
                className="w-full py-3 px-6 bg-[#2962FF] hover:bg-[#2255DD] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Verifying…
                  </>
                ) : 'Verify & Connect'}
              </button>
            </>
          )}

          {/* ── select ───────────────────────────────────────────────────── */}
          {step === 'select' && (
            <>
              <div className="size-14 bg-[#2962FF]/10 rounded-2xl flex items-center justify-center mb-5 mx-auto">
                <span className="material-symbols-outlined text-[#2962FF] text-3xl">account_balance</span>
              </div>

              <h2 className="text-xl font-bold text-slate-100 mb-1 text-center">Connect your bank</h2>
              <p className="text-sm text-slate-400 mb-6 text-center">
                Link your account securely via Account Aggregator. Your consent is required.
              </p>

              {/* Bank grid */}
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-3">Select your bank</p>
              <div className="grid grid-cols-2 gap-3 mb-6">
                {BANKS.map(b => (
                  <button
                    key={b.id}
                    onClick={() => { setBank(b.id); setError(null); }}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                      bank === b.id
                        ? 'border-[#2962FF] bg-[#2962FF]/10'
                        : 'border-[#2A2F38] bg-[#0E1117] hover:border-slate-500'
                    }`}
                  >
                    <div
                      className="size-8 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={{ backgroundColor: b.color, color: b.textColor }}
                    >
                      {b.abbr}
                    </div>
                    <span className="text-sm font-medium text-slate-200">{b.label}</span>
                    {bank === b.id && (
                      <span className="material-symbols-outlined text-[#2962FF] text-base ml-auto">
                        check_circle
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Phone */}
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-3">Mobile number</p>
              <div className="flex items-center border border-[#2A2F38] rounded-xl bg-[#0E1117] mb-5 focus-within:border-[#2962FF] transition-colors">
                <span className="pl-4 text-slate-400 text-sm font-medium select-none">+91</span>
                <div className="w-px h-5 bg-[#2A2F38] mx-3" />
                <input
                  type="tel"
                  placeholder="98765 43210"
                  maxLength={10}
                  value={phone}
                  onChange={e => { setPhone(e.target.value.replace(/\D/g, '')); setError(null); }}
                  onKeyDown={e => e.key === 'Enter' && handleConnect()}
                  className="flex-1 py-3 pr-4 bg-transparent text-slate-100 placeholder:text-slate-600 focus:outline-none text-sm"
                />
              </div>

              {error && (
                <div className="bg-[#EF4444]/10 border border-[#EF4444]/20 rounded-lg p-3 mb-4 text-sm text-[#EF4444]">
                  {error}
                </div>
              )}

              <button
                onClick={handleConnect}
                disabled={loading}
                className="w-full py-3 px-6 bg-[#2962FF] hover:bg-[#2255DD] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Initiating…
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-xl">send_to_mobile</span>
                    Send OTP
                  </>
                )}
              </button>

              <p className="text-xs text-slate-500 mt-4 text-center">
                Powered by Account Aggregator (RBI framework) · End-to-end encrypted
              </p>
            </>
          )}

        </div>
      </div>
    </div>
  );
}
