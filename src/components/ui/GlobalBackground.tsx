'use client';

import WebThreads from './WebThreads';

export function GlobalBackground() {
  return (
    <div className="fixed top-0 left-0 w-full h-[35vh] sm:h-[40vh] -z-50 border-b border-white/10 bg-[#020617] pointer-events-none overflow-hidden">
      <WebThreads
        color1="#0ea5e9"
        color2="#38bdf8"
        color3="#bae6fd"
        backgroundColor="#020617"
        brightness={0.8}
        opacity={0.6}
        speed={0.15}
        threadCount={6}
        className="w-full h-full"
      />
      {/* Dark gradient overlay to blend slightly or add depth to the threads */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#020617]/80" />
    </div>
  );
}
