'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { X, ArrowRight, TrendingUp, BarChart2 } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from 'recharts';

interface StockCompareModalProps {
  baseStockId: string;
  baseStockSymbol: string;
  isOpen: boolean;
  onClose: () => void;
}

export function StockCompareModal({
  baseStockId,
  baseStockSymbol,
  isOpen,
  onClose,
}: StockCompareModalProps) {
  const [allStocks, setAllStocks] = useState<any[]>([]);
  const [selectedStockId, setSelectedStockId] = useState<string>('');
  const [comparisonData, setComparisonData] = useState<any | null>(null);
  const [range, setRange] = useState<'1M' | '3M' | '1Y'>('1M');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadStocks();
    }
  }, [isOpen]);

  const loadStocks = async () => {
    try {
      const data = await api.getStocks({ limit: 50 });
      const filtered = (data.stocks || []).filter((s: any) => s.id !== baseStockId);
      setAllStocks(filtered);
      if (filtered.length > 0) {
        setSelectedStockId(filtered[0].id);
        fetchComparison(filtered[0].id, range);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchComparison = async (targetId: string, selectedRange: string) => {
    if (!targetId) return;
    setLoading(true);
    try {
      const result = await api.compareStocks(baseStockId, targetId, selectedRange);
      setComparisonData(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStockChange = (newStockId: string) => {
    setSelectedStockId(newStockId);
    fetchComparison(newStockId, range);
  };

  const handleRangeChange = (newRange: '1M' | '3M' | '1Y') => {
    setRange(newRange);
    fetchComparison(selectedStockId, newRange);
  };

  if (!isOpen) return null;

  const compareStock = allStocks.find((s) => s.id === selectedStockId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-navy-900 border border-gray-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-1">
          <BarChart2 className="w-5 h-5 text-brand-400" />
          <h3 className="text-lg font-bold text-white">Compare Stock Performance</h3>
        </div>
        <p className="text-xs text-gray-400 mb-4">
          Compare relative percentage returns of <span className="text-brand-400 font-bold">{baseStockSymbol}</span> against another Indian stock.
        </p>

        {/* Controls Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-navy-950 rounded-xl border border-gray-800 mb-4">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs text-gray-400">Compare with:</span>
            <select
              value={selectedStockId}
              onChange={(e) => handleStockChange(e.target.value)}
              className="bg-navy-900 border border-gray-700 text-gray-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-brand-500"
            >
              {allStocks.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.symbol} — {s.companyName}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 bg-navy-900 p-0.5 rounded-lg border border-gray-700/60 text-xs">
            {(['1M', '3M', '1Y'] as const).map((r) => (
              <button
                key={r}
                onClick={() => handleRangeChange(r)}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  range === r ? 'bg-brand-600 text-white font-bold' : 'text-gray-400 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Chart Canvas */}
        <div className="h-64 w-full relative">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-xs text-gray-400">
              <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
              <span>Computing normalized returns...</span>
            </div>
          ) : !comparisonData?.series || comparisonData.series.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-gray-500">
              No comparative historical data available for this range.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={comparisonData.series} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} unit="%" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                  labelStyle={{ color: '#e2e8f0', fontSize: '11px', fontWeight: 'bold' }}
                  itemStyle={{ fontSize: '11px' }}
                  formatter={(val: any) => [`${val}%`, '']}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Line
                  type="monotone"
                  dataKey="stock1Pct"
                  name={baseStockSymbol}
                  stroke="#2a8bff"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="stock2Pct"
                  name={compareStock?.symbol || 'Target Stock'}
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-gray-800 text-[11px] text-gray-500 text-center">
          Normalized baseline: Starting period is zero-indexed (0.0%). Lines show percentage gains/losses.
        </div>
      </div>
    </div>
  );
}
