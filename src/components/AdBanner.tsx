import React, { useEffect, useRef } from 'react';

export const AdBanner: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (loadedRef.current || !containerRef.current) return;
    loadedRef.current = true;

    try {
      const win = window as any;
      win.atOptions = {
        'key': '24f430a16b95414c93c84f0d3d4279a8',
        'format': 'iframe',
        'height': 50,
        'width': 320,
        'params': {}
      };

      const script = document.createElement('script');
      script.type = 'text/javascript';
      script.async = true;
      script.src = 'https://bauval.org/22/24f430a16b95414c93c84f0d3d4279a8';
      script.setAttribute('data-cfasync', 'false');

      containerRef.current.appendChild(script);
    } catch (e) {
      console.error('Failed to load ad banner', e);
    }
  }, []);

  return (
    <div className="flex justify-center w-full my-4 overflow-hidden max-w-full px-2">
      <div
        ref={containerRef}
        className="flex items-center justify-center rounded-2xl bg-black/15 border border-white/30 p-1 min-h-[50px] min-w-[320px] max-w-full shadow-md overflow-hidden backdrop-blur-sm"
        style={{ width: '320px', height: '50px' }}
      />
    </div>
  );
};
