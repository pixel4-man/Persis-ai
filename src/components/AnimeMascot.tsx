import React, { useState, useEffect } from 'react';

const ORIGINAL_MASCOT = '/assets/aistudio/6c47ccbf6b4e351af6bed4882e158dbb_4ddebc2e.jpg';

interface AnimeMascotProps {
  variant?: 'welcome' | 'chat';
}

export const AnimeMascot: React.FC<AnimeMascotProps> = ({ variant = 'welcome' }) => {
  const [transparentSrc, setTransparentSrc] = useState<string>(ORIGINAL_MASCOT);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = ORIGINAL_MASCOT;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 400;
      canvas.height = img.naturalHeight || 400;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      // Remove white/near-white background
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        // If pixel is white or near-white (e.g. > 225), make transparent
        if (r > 225 && g > 225 && b > 225) {
          data[i + 3] = 0; // alpha = 0
        }
      }

      ctx.putImageData(imgData, 0, 0);
      setTransparentSrc(canvas.toDataURL('image/png'));
    };
  }, []);

  const sizeClasses = variant === 'welcome'
    ? 'w-36 h-36 sm:w-44 sm:h-44 md:w-48 md:h-48'
    : 'w-20 h-20 sm:w-24 sm:h-24';

  return (
    <div className={`flex flex-col items-center justify-center pointer-events-none select-none ${variant === 'chat' ? 'mx-auto my-2' : 'mb-3'}`}>
      <div className={`relative ${sizeClasses} flex items-center justify-center animate-float bg-transparent`}>
        <img
          src={transparentSrc}
          alt="Persis Mascot"
          className="w-full h-full object-contain bg-transparent drop-shadow-md"
        />
      </div>
    </div>
  );
};
