import React from 'react';
import { Info } from 'lucide-react';

export function SampleDataBanner() {
  return (
    <div className="bg-amber-950/40 border-l-4 border-amber-500 p-3 rounded-r-md flex items-center gap-3 text-amber-200 text-xs sm:text-sm mb-6">
      <Info className="w-5 h-5 text-amber-400 shrink-0" />
      <div>
        <span className="font-semibold text-amber-300">Level 1 Development Mode: </span>
        All stock prices, metrics, and index values are realistic sample Indian market data for research & testing. No paid or external stock APIs are used. Real historical price charts and broker APIs are planned for Level 2 & beyond.
      </div>
    </div>
  );
}
