import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { AuthRole, apiVerifyLogin } from '../lib/syncClient';

interface AuthLockGateProps {
  role: AuthRole;
  title: string;
  subtitle: string;
  accentClass?: string;
  onUnlocked: (token: string) => void;
}

export const AuthLockGate: React.FC<AuthLockGateProps> = ({
  role,
  title,
  subtitle,
  accentClass = 'border-amber-400/50',
  onUnlocked,
}) => {
  const [passcode, setPasscode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setError('Please enter your panel password.');
      return;
    }
    setLoading(true);
    setError(null);
    const res = await apiVerifyLogin(role, passcode);
    setLoading(false);
    if (!res.ok || !res.token) {
      setError(res.error || 'Incorrect password.');
      return;
    }
    onUnlocked(res.token);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className={`gala-surface rounded-2xl p-6 sm:p-8 border-2 ${accentClass} space-y-5`}>
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/45 flex items-center justify-center text-amber-300 shadow-lg shadow-amber-500/15">
            {role === 'admin' ? <ShieldCheck className="w-7 h-7" /> : <Lock className="w-7 h-7" />}
          </div>
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
            {role === 'admin' ? 'Exclusive Organizer Control' : 'Locked Judge Panel'}
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">{subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor={`lock-input-${role}`}
              className="block text-xs font-bold uppercase tracking-wider text-slate-300"
            >
              Panel Password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-amber-400/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id={`lock-input-${role}`}
                type={showPass ? 'text' : 'password'}
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  setError(null);
                }}
                placeholder="Enter lock password..."
                autoFocus
                className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#02071A] border border-amber-400/40 text-sm font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-400/20"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-300"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="px-3 py-2 rounded-lg bg-red-950/80 border border-red-500/50 text-xs font-semibold text-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-extrabold text-sm shadow-lg shadow-amber-500/20 hover:brightness-105 disabled:opacity-60 transition"
          >
            {loading ? 'Verifying...' : 'Unlock Panel'}
          </button>
        </form>
      </div>
    </div>
  );
};
