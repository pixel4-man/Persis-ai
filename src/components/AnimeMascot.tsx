import React, { useState, useEffect } from 'react';

const ORIGINAL_MASCOT = '/assets/aistudio/6c47ccbf6b4e351af6bed4882e158dbb_4ddebc2e.jpg';

export const AnimeMascot: React.FC = () => {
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
        // If pixel is white or near-white (e.g. > 235), make transparent
        if (r > 235 && g > 235 && b > 235) {
          data[i + 3] = 0; // alpha = 0
        }
      }

      ctx.putImageData(imgData, 0, 0);
      setTransparentSrc(canvas.toDataURL('image/png'));
    };
  }, []);

  return (
    <div className="absolute top-3 right-4 z-20 pointer-events-none flex flex-col items-center animate-float">
      <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full p-1 bg-gradient-to-r from-[#C48CB3] via-[#7B3F88] to-[#E9B9A7] shadow-xl shadow-[#7B3F88]/50 backdrop-blur-md">
        <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-transparent">
          <img
            src={transparentSrc}
            alt="Persis Mascot"
            className="w-full h-full object-contain scale-110 drop-shadow-[0_4px_10px_rgba(123,63,136,0.6)]"
          />
        </div>
      </div>
    </div>
  );
};
