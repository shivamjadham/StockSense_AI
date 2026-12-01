'use client';

import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Compass, Info, TrendingUp, TrendingDown, Activity, ShieldCheck } from 'lucide-react';

interface TechnicalIndicatorsCardProps {
  stockId: string;
  symbol: string;
}

export function TechnicalIndicatorsCard({ stockId, symbol }: TechnicalIndicatorsCardProps) {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTechnicalData();
  }, [stockId]);

  const loadTechnicalData = async () => {
    setLoading(true);
    try {
      const result = await api.getTechnicalAnalysis(stockId);
      setData(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 text-center">
        <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
        <p className="text-xs text-gray-400">Computing technical indicators...</p>
      </div>
    );
  }

  if (!data) return null;

  const rsi = data.rsi14;
  let rsiColor = 'text-gray-300';
  let rsiBadge = 'bg-gray-800 text-gray-300';
  if (rsi !== null) {
    if (rsi > 70) {
      rsiColor = 'text-red-400';
      rsiBadge = 'bg-red-950 border border-red-800 text-red-300';
    } else if (rsi < 30) {
      rsiColor = 'text-emerald-400';
      rsiBadge = 'bg-emerald-950 border border-emerald-800 text-emerald-300';
    }
  }

  return (
    <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 shadow-xl space-y-6">
      {/* Header & Crossover Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-800">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Compass className="w-5 h-5 text-indigo-400" />
            <span>Technical Analysis & Trend Signals</span>
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Algorithmic indicators calculated from historical closing prices
          </p>
        </div>

        {/* Crossover Badge */}
        <div>
          {data.crossoverSignal === 'BULLISH_CROSS' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-950 border border-emerald-700 text-emerald-300">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Golden Cross (Bullish)</span>
            </span>
          ) : data.crossoverSignal === 'BEARISH_CROSS' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-950 border border-red-700 text-red-300">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Death Cross (Bearish)</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-800 text-gray-300">
              <span>Moving Averages: Neutral</span>
            </span>
          )}
        </div>
      </div>

      {/* Primary Indicator Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* RSI */}
        <div className="p-4 bg-navy-950 rounded-xl border border-gray-800/80">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
            <span>RSI (14)</span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${rsiBadge}`}>
              {rsi > 70 ? 'Overbought' : rsi < 30 ? 'Oversold' : 'Neutral'}
            </span>
          </div>
          <div className={`text-2xl font-bold font-mono ${rsiColor}`}>{rsi ?? 'N/A'}</div>
          {/* Visual RSI bar */}
          {rsi !== null && (
            <div className="w-full bg-gray-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                style={{ width: `${Math.min(100, Math.max(0, rsi))}%` }}
                className={`h-full ${rsi > 70 ? 'bg-red-500' : rsi < 30 ? 'bg-emerald-500' : 'bg-brand-500'}`}
              ></div>
            </div>
          )}
        </div>

        {/* SMA 20 & 50 */}
        <div className="p-4 bg-navy-950 rounded-xl border border-gray-800/80">
          <div className="text-xs text-gray-400 mb-1">SMA (20 / 50)</div>
          <div className="text-base font-bold font-mono text-white">
            ₹{data.sma20 ?? 'N/A'}
          </div>
          <div className="text-xs text-gray-400 font-mono mt-0.5">
            50d: ₹{data.sma50 ?? 'N/A'}
          </div>
        </div>

        {/* MACD */}
        <div className="p-4 bg-navy-950 rounded-xl border border-gray-800/80">
          <div className="text-xs text-gray-400 mb-1">MACD (12, 26, 9)</div>
          <div className="text-base font-bold font-mono text-white">
            {data.macd?.macdLine ?? 'N/A'}
          </div>
          <div
            className={`text-xs font-mono mt-0.5 ${
              (data.macd?.histogram || 0) >= 0 ? 'text-market-up' : 'text-market-down'
            }`}
          >
            Hist: {(data.macd?.histogram || 0) >= 0 ? '+' : ''}{data.macd?.histogram ?? 'N/A'}
          </div>
        </div>

        {/* Bollinger Bands */}
        <div className="p-4 bg-navy-950 rounded-xl border border-gray-800/80">
          <div className="text-xs text-gray-400 mb-1">Bollinger Bands (20, 2)</div>
          <div className="text-xs font-mono text-emerald-400">
            Upper: ₹{data.bollingerBands?.upper ?? 'N/A'}
          </div>
          <div className="text-xs font-mono text-gray-300">
            Mid: ₹{data.bollingerBands?.middle ?? 'N/A'}
          </div>
          <div className="text-xs font-mono text-red-400">
            Lower: ₹{data.bollingerBands?.lower ?? 'N/A'}
          </div>
        </div>
      </div>

      {/* Educational Interpretations */}
      <div className="p-4 bg-navy-950/70 border border-gray-800 rounded-xl space-y-2 text-xs">
        <div className="font-semibold text-gray-300 flex items-center gap-1.5 text-brand-400">
          <Info className="w-4 h-4" />
          <span>Indicator Analysis Summary:</span>
        </div>
        <p className="text-gray-300 leading-relaxed">• {data.interpretation?.rsi}</p>
        <p className="text-gray-300 leading-relaxed">• {data.interpretation?.movingAverages}</p>
        <p className="text-gray-300 leading-relaxed">• {data.interpretation?.macd}</p>
        <p className="text-gray-300 leading-relaxed">• {data.interpretation?.bollinger}</p>
      </div>

      {/* Compliance Disclaimer */}
      <div className="text-[11px] text-gray-500 italic">
        ⚠️ Technical indicators reflect mathematical momentum calculations on historical prices. They do not predict or guarantee future stock performance.
      </div>
    </div>
  );
}
