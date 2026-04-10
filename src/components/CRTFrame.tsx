import type { ReactNode } from 'react';

export function CRTFrame({ children }: { children: ReactNode }) {
  return (
    <div className="crt-frame crt-bezel">
      <div className="crt-screen relative" style={{ animation: 'flicker 6s infinite' }}>
        {children}
        {/* Graticule grid */}
        <svg
          className="graticule absolute inset-0 w-full h-full pointer-events-none opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#15f7ff" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>
    </div>
  );
}
