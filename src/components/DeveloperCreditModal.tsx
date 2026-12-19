import React from 'react';
import { Phone, X } from 'lucide-react';

interface DeveloperCreditModalProps {
  onClose: () => void;
}

export const DeveloperCreditModal: React.FC<DeveloperCreditModalProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Developer Credit"
    >
      <div
        className="relative w-full max-w-xs sm:max-w-sm rounded-2xl bg-[#070B19] border border-cyan-400/50 shadow-[0_0_40px_rgba(34,211,238,0.2)] p-5 text-center space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mx-auto w-28 h-28 rounded-xl overflow-hidden border border-cyan-400/35 bg-[#0A0E17] shadow-lg">
          <img
            src="/images/aevoratech-logo.jpg"
            alt="Aevoratech"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
            Website developed by Aevoratech.
          </p>
          <p className="text-sm font-bold text-white">
            Made by Saksham Sujesh Shah.
          </p>
        </div>

        <div className="rounded-xl bg-[#0D1326] border border-white/10 px-3 py-2 text-xs text-slate-200 flex items-center justify-center gap-1.5 flex-wrap">
          <Phone className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
          <span className="font-semibold text-slate-300">Contact:</span>
          <a href="tel:7875385656" className="font-bold text-cyan-200 hover:underline tabular-nums">
            7875385656
          </a>
          <span className="text-slate-500">/</span>
          <a href="tel:8411035656" className="font-bold text-cyan-200 hover:underline tabular-nums">
            8411035656
          </a>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-purple-500 text-slate-950 font-extrabold text-xs sm:text-sm hover:brightness-110 transition"
        >
          Continue to Event
        </button>
      </div>
    </div>
  );
};
