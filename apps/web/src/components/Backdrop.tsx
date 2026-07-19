'use client';

import PixelLiquidBg from '@/components/ui/pixel-liquid-bg';

/**
 * The signature backdrop: a pixelated Navier-Stokes fluid in the HOODLE
 * signal-green ramp (see components/ui/pixel-liquid-bg.tsx) drifting behind
 * the fine chart grid. Auto-demo keeps it alive when idle and yields to the
 * cursor; the palette follows the light/dark theme automatically.
 */
export default function Backdrop() {
  return (
    <>
      <div className="backdrop" aria-hidden />
      <PixelLiquidBg
        className="ticker-canvas"
        aria-hidden
        pixelSize={14}
        resolution={0.28}
        mouseForce={5}
        cursorSize={80}
        autoDemo
      />
      <div className="grain" aria-hidden />
    </>
  );
}
