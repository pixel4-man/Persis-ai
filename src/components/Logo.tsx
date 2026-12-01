import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

const LOGO_PATH = '/assets/aistudio/file_00000000818882119ac313309242e2e9_7c6a0e4f.png';

export const Logo: React.FC<LogoProps> = ({ size = 'md', showWordmark = true }) => {
  const dimensions = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-14 h-14',
  }[size];

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`relative flex items-center justify-center rounded-full overflow-hidden shadow-lg transition-transform hover:scale-105 border-2 border-white/80 ${dimensions}`}
        style={{
          background: 'linear-gradient(135deg, #C48CB3 0%, #E9B9A7 100%)',
          boxShadow: '0 4px 20px rgba(196, 140, 179, 0.4)',
        }}
      >
        <img
          src={LOGO_PATH}
          alt="Persis AI Logo"
          className="w-full h-full object-cover"
        />
      </div>

      {showWordmark && (
        <div className="flex flex-col">
          <span className="font-bold tracking-wider text-lg text-white drop-shadow-sm">
            PERSIS AI
          </span>
          <span className="text-[10px] uppercase tracking-widest text-white/90 font-medium">
            Intelligent Companion
          </span>
        </div>
      )}
    </div>
  );
};
