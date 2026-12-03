'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Newspaper,
  Send,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Minus,
  Database,
  BarChart2,
  Tag,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../../lib/api';
import { DashboardLayout } from '../../components/layout/DashboardLayout';

export default function AiSentimentPage() {
  const [newsSentiments, setNewsSentiments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Custom Analyzer Form
  const [customText, setCustomText] = useState('');
  const [customSymbol, setCustomSymbol] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [customResult, setCustomResult] = useState<any | null>(null);

  useEffect(() => {
    loadNewsSentiments();
  }, []);

  const loadNewsSentiments = async () => {
    setLoading(true);
    try {
      const res = await api.getNewsSentiments(30);
      if (res && res.sentiments) {
        setNewsSentiments(res.sentiments);
      }
    } catch (err) {
      console.error('Failed to load news sentiments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customText.trim()) return;

    setAnalyzing(true);
    setCustomResult(null);
    try {
      const result = await api.analyzeCustomHeadline(customText.trim(), customSymbol.trim() || undefined);
      setCustomResult(result);
      await loadNewsSentiments();
    } catch (err: any) {
      alert(`Sentiment analysis error: ${err.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  // Aggregated distribution metrics
  const total = newsSentiments.length;
  const posCount = newsSentiments.filter((n) => n.sentiment === 'POSITIVE').length;
  const negCount = newsSentiments.filter((n) => n.sentiment === 'NEGATIVE').length;
  const neuCount = newsSentiments.filter((n) => n.sentiment === 'NEUTRAL').length;

  const posPct = total > 0 ? Math.round((posCount / total) * 100) : 0;
  const negPct = total > 0 ? Math.round((negCount / total) * 100) : 0;
  const neuPct = total > 0 ? Math.round((neuCount / total) * 100) : 0;

  return (
    <DashboardLayout>
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-navy-900 via-indigo-950/40 to-navy-900 p-6 rounded-2xl border border-gray-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg">
              <Sparkles className="w-6 h-6" />
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">FinBERT Financial News Sentiment</h1>
          </div>
          <p className="text-gray-400 text-sm mt-1">
            Transformer-based NLP classification extracting positive, negative, and neutral market tone from financial news.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-950/60 border border-amber-800 text-amber-300">
            <Database className="w-3.5 h-3.5 text-amber-400" />
            <span>Sample Market News (Level 3)</span>
          </span>
          <button
            onClick={loadNewsSentiments}
            className="p-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-gray-700 text-gray-300 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Aggregate Sentiment Distribution Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-navy-900 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Bullish Sentiment</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400">{posPct}%</div>
          <div className="text-xs text-gray-500 mt-1">{posCount} of {total} headlines analyzed</div>
        </div>

        <div className="p-5 rounded-2xl bg-navy-900 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Bearish Sentiment</span>
            <TrendingDown className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-400">{negPct}%</div>
          <div className="text-xs text-gray-500 mt-1">{negCount} of {total} headlines analyzed</div>
        </div>

        <div className="p-5 rounded-2xl bg-navy-900 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Neutral Sentiment</span>
            <Minus className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400">{neuPct}%</div>
          <div className="text-xs text-gray-500 mt-1">{neuCount} of {total} headlines analyzed</div>
        </div>
      </div>

      {/* Interactive Headline Analyzer Form */}
      <div className="bg-navy-900 p-6 rounded-2xl border border-gray-800 shadow-lg">
        <h3 className="font-bold text-lg text-white mb-1">Live Headline Sentiment Classifier</h3>
        <p className="text-xs text-gray-400 mb-4">
          Type any custom financial headline to classify sentiment probabilities using FinBERT.
        </p>

        <form onSubmit={handleAnalyzeCustom} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-3">
              <input
                type="text"
                placeholder="e.g. Tata Motors reports 32% surge in EV sales, securing major fleet order"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                className="w-full bg-navy-950 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <input
                type="text"
                placeholder="Symbol (e.g. TATAMOTORS)"
                value={customSymbol}
                onChange={(e) => setCustomSymbol(e.target.value)}
                className="w-full bg-navy-950 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={analyzing || !customText.trim()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-sm transition-all shadow-lg shadow-indigo-900/30"
          >
            <Send className="w-4 h-4" />
            <span>{analyzing ? 'Analyzing...' : 'Classify Sentiment'}</span>
          </button>
        </form>

        {customResult && (
          <div className="mt-4 p-4 rounded-xl bg-navy-950 border border-indigo-900/60 animate-in fade-in space-y-3">
            <div className="flex items-center justify-between">
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  customResult.sentiment === 'POSITIVE'
                    ? 'bg-emerald-950/80 border-emerald-600 text-emerald-300'
                    : customResult.sentiment === 'NEGATIVE'
                    ? 'bg-rose-950/80 border-rose-600 text-rose-300'
                    : 'bg-amber-950/80 border-amber-600 text-amber-300'
                }`}
              >
                {customResult.sentiment} ({customResult.compound_score >= 0 ? '+' : ''}{customResult.compound_score})
              </span>
              <span className="text-xs text-gray-400">FinBERT Softmax Probabilities</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded bg-navy-900 border border-gray-800">
                <span className="text-gray-400 block text-[10px]">Positive</span>
                <span className="text-emerald-400 font-bold font-mono">
                  {Math.round(customResult.positive_score * 100)}%
                </span>
              </div>
              <div className="p-2 rounded bg-navy-900 border border-gray-800">
                <span className="text-gray-400 block text-[10px]">Negative</span>
                <span className="text-rose-400 font-bold font-mono">
                  {Math.round(customResult.negative_score * 100)}%
                </span>
              </div>
              <div className="p-2 rounded bg-navy-900 border border-gray-800">
                <span className="text-gray-400 block text-[10px]">Neutral</span>
                <span className="text-amber-400 font-bold font-mono">
                  {Math.round(customResult.neutral_score * 100)}%
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Catalog of Analyzed Financial News */}
      <div className="bg-navy-900 rounded-2xl border border-gray-800 overflow-hidden shadow-lg">
        <div className="p-5 border-b border-gray-800 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-white">Analyzed Financial Headlines</h3>
            <p className="text-xs text-gray-400">Extracted from market disclosures with FinBERT scores</p>
          </div>
          <span className="text-xs text-gray-500 font-mono">{newsSentiments.length} articles</span>
        </div>

        {newsSentiments.length === 0 ? (
          <div className="p-12 text-center">
            <Newspaper className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <h4 className="text-sm font-semibold text-white">No analyzed sentiments found</h4>
            <p className="text-xs text-gray-500 mt-1">
              Use the live classifier above to analyze headlines.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-800">
            {newsSentiments.map((item) => {
              const isPos = item.sentiment === 'POSITIVE';
              const isNeg = item.sentiment === 'NEGATIVE';
              return (
                <div key={item.id} className="p-5 hover:bg-navy-800/40 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded text-[11px] font-bold border ${
                          isPos
                            ? 'bg-emerald-950/70 border-emerald-700 text-emerald-300'
                            : isNeg
                            ? 'bg-rose-950/70 border-rose-700 text-rose-300'
                            : 'bg-amber-950/70 border-amber-700 text-amber-300'
                        }`}
                      >
                        {item.sentiment}
                      </span>
                      {item.stock && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-navy-950 text-indigo-300 border border-indigo-900/60">
                          <Tag className="w-2.5 h-2.5" />
                          {item.stock.symbol}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs font-mono">
                      <span className="text-emerald-400">Pos: {Math.round(item.positiveScore * 100)}%</span>
                      <span className="text-rose-400">Neg: {Math.round(item.negativeScore * 100)}%</span>
                      <span className="text-gray-400">Compound: {item.compoundScore >= 0 ? '+' : ''}{item.compoundScore.toFixed(2)}</span>
                    </div>
                  </div>

                  <h4 className="text-sm font-semibold text-white mb-1">
                    {item.news?.title || item.newsId}
                  </h4>
                  {item.news?.summary && (
                    <p className="text-xs text-gray-400 line-clamp-2">{item.news.summary}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
    </DashboardLayout>
  );
}
