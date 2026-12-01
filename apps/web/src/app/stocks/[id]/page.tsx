'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { SampleDataBanner } from '../../../components/ui/SampleDataBanner';
import { AddToWatchlistModal } from '../../../components/stocks/AddToWatchlistModal';
import { StockPriceChart } from '../../../components/stocks/StockPriceChart';
import { StockCompareModal } from '../../../components/stocks/StockCompareModal';
import { TechnicalIndicatorsCard } from '../../../components/stocks/TechnicalIndicatorsCard';
import { api } from '../../../lib/api';
import {
  ArrowLeft,
  Plus,
  TrendingUp,
  TrendingDown,
  Building,
  BarChart2,
  PieChart,
  Calendar,
  Layers,
  Scale,
  Bell,
  Briefcase,
} from 'lucide-react';

export default function StockDetailPage() {
  const params = useParams();
  const router = useRouter();
  const stockId = params.id as string;

  const [stock, setStock] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals state
  const [isWatchlistModalOpen, setIsWatchlistModalOpen] = useState(false);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  useEffect(() => {
    if (stockId) {
      loadStock();
    }
  }, [stockId]);

  const loadStock = async () => {
    setLoading(true);
    try {
      const data = await api.getStockById(stockId);
      setStock(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load stock details');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-sm text-gray-400">Loading stock details & chart...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !stock) {
    return (
      <DashboardLayout>
        <div className="max-w-xl mx-auto py-16 text-center">
          <p className="text-red-400 text-sm mb-4">{error || 'Stock not found'}</p>
          <Link
            href="/stocks"
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-lg text-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Stock Explorer
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const isUp = (stock.changePercent || 0) >= 0;

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <SampleDataBanner />

        {/* Back navigation & Quick Actions */}
        <div className="flex items-center justify-between">
          <Link
            href="/stocks"
            className="inline-flex items-center gap-2 text-xs text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Stock Explorer</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCompareModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-navy-900 hover:bg-navy-800 border border-gray-700 text-gray-300 rounded-lg text-xs font-medium transition-colors"
            >
              <Scale className="w-3.5 h-3.5 text-brand-400" />
              <span>Compare Stock</span>
            </button>
            <Link
              href="/portfolio"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-600/20 hover:bg-brand-600/30 border border-brand-500/40 text-brand-300 rounded-lg text-xs font-medium transition-colors"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Virtual Portfolio</span>
            </Link>
          </div>
        </div>

        {/* Main Stock Header Card */}
        <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 sm:p-8 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-extrabold text-white font-mono tracking-tight">
                  {stock.symbol}
                </h1>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-950 border border-brand-800 text-brand-300">
                  {stock.exchange}
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-800 text-gray-300">
                  {stock.sector}
                </span>
              </div>
              <h2 className="text-lg text-gray-300 font-medium">{stock.companyName}</h2>
            </div>

            {/* Price & Primary Action */}
            <div className="flex flex-col sm:items-end gap-3">
              <div className="font-mono text-3xl font-bold text-white">
                ₹{stock.currentPrice?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <div
                className={`flex items-center gap-1.5 text-sm font-semibold ${
                  isUp ? 'text-market-up' : 'text-market-down'
                }`}
              >
                {isUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                <span>
                  {isUp ? '+' : ''}₹{stock.change?.toFixed(2)} ({isUp ? '+' : ''}
                  {stock.changePercent?.toFixed(2)}%)
                </span>
              </div>
              <button
                onClick={() => setIsWatchlistModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-semibold transition-colors shadow-lg shadow-brand-600/20"
              >
                <Plus className="w-4 h-4" />
                <span>Add to Watchlist</span>
              </button>
            </div>
          </div>
        </div>

        {/* Level 2 Feature: Interactive Candlestick / Area Chart */}
        <StockPriceChart
          stockId={stock.id}
          symbol={stock.symbol}
          currentPrice={stock.currentPrice}
        />

        {/* Level 2 Feature: Technical Analysis Card */}
        <TechnicalIndicatorsCard stockId={stock.id} symbol={stock.symbol} />

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-navy-900 border border-gray-800 rounded-xl p-4">
            <div className="text-xs text-gray-400 mb-1">Day High</div>
            <div className="text-lg font-bold font-mono text-white">
              ₹{stock.dayHigh?.toLocaleString('en-IN') || 'N/A'}
            </div>
          </div>

          <div className="bg-navy-900 border border-gray-800 rounded-xl p-4">
            <div className="text-xs text-gray-400 mb-1">Day Low</div>
            <div className="text-lg font-bold font-mono text-white">
              ₹{stock.dayLow?.toLocaleString('en-IN') || 'N/A'}
            </div>
          </div>

          <div className="bg-navy-900 border border-gray-800 rounded-xl p-4">
            <div className="text-xs text-gray-400 mb-1">P/E Ratio</div>
            <div className="text-lg font-bold font-mono text-white">
              {stock.peRatio || 'N/A'}
            </div>
          </div>

          <div className="bg-navy-900 border border-gray-800 rounded-xl p-4">
            <div className="text-xs text-gray-400 mb-1">Market Capitalization</div>
            <div className="text-lg font-bold font-mono text-white">
              {stock.marketCap || 'N/A'}
            </div>
          </div>
        </div>

        {/* About Company */}
        <div className="bg-navy-900 border border-gray-800 rounded-xl p-6">
          <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
            <Building className="w-4 h-4 text-brand-400" />
            <span>About {stock.companyName}</span>
          </h3>
          <p className="text-sm text-gray-300 leading-relaxed">{stock.description}</p>
        </div>
      </div>

      {/* Add To Watchlist Modal */}
      <AddToWatchlistModal
        stockId={stock.id}
        stockSymbol={stock.symbol}
        isOpen={isWatchlistModalOpen}
        onClose={() => setIsWatchlistModalOpen(false)}
      />

      {/* Stock Compare Modal */}
      <StockCompareModal
        baseStockId={stock.id}
        baseStockSymbol={stock.symbol}
        isOpen={isCompareModalOpen}
        onClose={() => setIsCompareModalOpen(false)}
      />
    </DashboardLayout>
  );
}
