import React from 'react';

export const GalaBackdrop: React.FC = () => {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#03081C]">
      {/* Deep royal sapphire spotlight gradients */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 50% -10%, rgba(23, 62, 168, 0.42) 0%, rgba(5, 14, 54, 0.25) 52%, transparent 80%), radial-gradient(ellipse 65% 45% at 85% 95%, rgba(245, 197, 66, 0.08) 0%, transparent 70%), radial-gradient(ellipse 60% 45% at 12% 85%, rgba(238, 112, 30, 0.07) 0%, transparent 70%)',
        }}
      />
      {/* Top gold rim + left blue & right orange LED stage accent strips matching PPTX */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#2652E3] via-[#F5C542] to-[#EE701E]" />
      <div className="hidden md:block absolute top-1 bottom-0 left-0 w-1.5 bg-gradient-to-b from-[#2652E3] via-[#1D4ED8] to-[#0A1F68] opacity-80" />
      <div className="hidden md:block absolute top-1 bottom-0 right-0 w-1.5 bg-gradient-to-b from-[#EE701E] via-[#D97706] to-[#7C2D12] opacity-80" />
    </div>
  );
};
