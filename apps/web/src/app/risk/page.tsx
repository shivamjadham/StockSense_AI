'use client';

import React, { useEffect, useState } from 'react';
import {
  ShieldAlert,
  TrendingDown,
  Activity,
  BarChart3,
  Briefcase,
  Info,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { api } from '../../lib/api';

export default function RiskDashboardPage() {
  const [stocks, setStocks] = useState<any[]>([]);
  const [selectedStockId, setSelectedStockId] = useState<string>('');
  const [lookbackDays, setLookbackDays] = useState<number>(90);
  const [stockRisk, setStockRisk] = useState<any | null>(null);
  const [portfolioRisk, setPortfolioRisk] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [calculating, setCalculating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    initLoad();
  }, []);

  const initLoad = async () => {
    setLoading(true);
    setError(null);
    try {
      const [stockRes, portRiskRes] = await Promise.all([
        api.getStocks({ limit: 50 }),
        api.getPortfolioRisk(90).catch(() => null),
      ]);
      const list = stockRes?.stocks || stockRes?.data || [];
      setStocks(list);
      setPortfolioRisk(portRiskRes);
      if (list.length > 0) {
        const defaultStock = list.find((s: any) => s.symbol === 'RELIANCE') || list[0];
        setSelectedStockId(defaultStock.id);
        const sr = await api.getStockRisk(defaultStock.id, 90);
        setStockRisk(sr);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load risk analytics.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeStock = async (stockId: string, days: number) => {
    if (!stockId) return;
    setCalculating(true);
    setError(null);
    try {
      const [sr, pr] = await Promise.all([
        api.getStockRisk(stockId, days),
        api.getPortfolioRisk(days).catch(() => portfolioRisk),
      ]);
      setStockRisk(sr);
      if (pr) setPortfolioRisk(pr);
    } catch (err: any) {
      setError(err.message || 'Risk calculation failed.');
    } finally {
      setCalculating(false);
    }
  };

  const riskBadgeClass = (tier: string) => {
    if (tier === 'LOW') return 'bg-emerald-950/70 text-emerald-300 border-emerald-700';
    if (tier === 'HIGH') return 'bg-rose-950/70 text-rose-300 border-rose-700';
    if (tier === 'INSUFFICIENT_DATA') return 'bg-gray-800 text-gray-300 border-gray-600';
    return 'bg-amber-950/70 text-amber-300 border-amber-700';
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-navy-900 border border-gray-800 p-6 rounded-2xl">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-amber-500/15 text-amber-400">
                <ShieldAlert className="w-6 h-6" />
              </span>
              <h1 className="text-2xl font-bold text-white">Quantitative Risk Management</h1>
            </div>
            <p className="text-sm text-gray-400 mt-1">
              Historical volatility, maximum drawdown, Sharpe Ratio, Beta proxy, Value at Risk (VaR), and portfolio position sizing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedStockId}
              onChange={(e) => {
                setSelectedStockId(e.target.value);
                handleAnalyzeStock(e.target.value, lookbackDays);
              }}
              className="bg-navy-950 border border-gray-700 rounded-xl px-3.5 py-2 text-sm text-white"
            >
              {stocks.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.symbol} — {s.companyName}
                </option>
              ))}
            </select>

            <select
              value={lookbackDays}
              onChange={(e) => {
                const d = Number(e.target.value);
                setLookbackDays(d);
                handleAnalyzeStock(selectedStockId, d);
              }}
              className="bg-navy-950 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white"
            >
              <option value={30}>30 Trading Days</option>
              <option value={60}>60 Trading Days</option>
              <option value={90}>90 Trading Days</option>
            </select>

            <button
              onClick={() => handleAnalyzeStock(selectedStockId, lookbackDays)}
              disabled={calculating}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${calculating ? 'animate-spin' : ''}`} />
              <span>Recalculate</span>
            </button>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-950/25 border border-amber-800/40 text-xs text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Research Information Only (Not Financial Advice):</strong> Risk metrics are computed purely from stored sample historical closing prices. Estimated volatility, VaR, and Sharpe Ratios are historical statistics and do not guarantee future outcomes.
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-200 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-gray-400 bg-navy-900 rounded-2xl border border-gray-800">
            Computing historical volatility & Value at Risk...
          </div>
        ) : stockRisk ? (
          <>
            {/* Stock Risk Metrics Grid */}
            <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {stockRisk.symbol} Risk Profile ({stockRisk.data_points_used} candles analyzed)
                  </h2>
                  <p className="text-xs text-gray-400">
                    Window: {stockRisk.assumptions?.window_start || 'N/A'} to {stockRisk.assumptions?.window_end || 'N/A'} • Benchmark: {stockRisk.benchmark_used}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${riskBadgeClass(stockRisk.risk_level)}`}>
                  Risk Classification: {stockRisk.risk_level}
                </span>
              </div>

              {stockRisk.risk_level === 'INSUFFICIENT_DATA' ? (
                <div className="p-6 rounded-xl bg-navy-950 border border-gray-800 text-sm text-gray-300">
                  {stockRisk.assumptions?.message || 'Insufficient historical price candles to calculate reliable risk metrics.'}
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-navy-950 border border-gray-800">
                    <div className="text-xs text-gray-400 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-brand-400" />
                      Annualized Volatility
                    </div>
                    <div className="text-xl font-bold text-white mt-1">
                      {stockRisk.annualized_volatility_pct ?? 'N/A'}%
                    </div>
                    <div className="text-[11px] text-gray-500 mt-0.5">
                      Daily: {stockRisk.historical_volatility_daily_pct ?? 'N/A'}%
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-navy-950 border border-gray-800">
                    <div className="text-xs text-gray-400 flex items-center gap-1.5">
                      <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
                      Maximum Drawdown
                    </div>
                    <div className="text-xl font-bold text-rose-400 mt-1">
                      {stockRisk.max_drawdown_pct ?? 'N/A'}%
                    </div>
                    <div className="text-[11px] text-gray-500 mt-0.5">Peak-to-trough decline</div>
                  </div>

                  <div className="p-4 rounded-xl bg-navy-950 border border-gray-800">
                    <div className="text-xs text-gray-400 flex items-center gap-1.5">
                      <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
                      Sharpe Ratio & Beta
                    </div>
                    <div className="text-xl font-bold text-white mt-1">
                      {stockRisk.sharpe_ratio ?? 'N/A'}
                    </div>
                    <div className="text-[11px] text-gray-500 mt-0.5">
                      Beta vs Proxy: {stockRisk.beta ?? 'N/A'}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-navy-950 border border-gray-800">
                    <div className="text-xs text-gray-400 flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                      Daily Value at Risk
                    </div>
                    <div className="text-xl font-bold text-amber-300 mt-1">
                      {stockRisk.var_95_daily_pct ?? 'N/A'}% <span className="text-xs font-normal">(95%)</span>
                    </div>
                    <div className="text-[11px] text-gray-500 mt-0.5">
                      99% VaR: {stockRisk.var_99_daily_pct ?? 'N/A'}%
                    </div>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-navy-950/70 border border-gray-800 text-xs text-gray-400 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-gray-300">Documented Assumptions: </span>
                  Risk-free rate = {stockRisk.assumptions?.risk_free_rate_annual_pct ?? 6.5}% p.a., Trading days/yr = {stockRisk.assumptions?.trading_days_per_year ?? 252}.{' '}
                  {stockRisk.assumptions?.var_method}
                </div>
              </div>
            </div>

            {/* Portfolio Risk & Position Sizing */}
            {portfolioRisk && (
              <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-brand-400" />
                    <h2 className="text-lg font-bold text-white">Virtual Portfolio Risk & Position Sizing</h2>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${riskBadgeClass(portfolioRisk.risk_level)}`}>
                    Portfolio Risk: {portfolioRisk.risk_level}
                  </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-navy-950 border border-gray-800">
                    <div className="text-xs text-gray-400">Diversification Score</div>
                    <div className="text-xl font-bold text-emerald-400 mt-1">
                      {portfolioRisk.diversification_score} / 100
                    </div>
                    <div className="text-[11px] text-gray-500">HHI Concentration: {portfolioRisk.concentration_score}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-navy-950 border border-gray-800">
                    <div className="text-xs text-gray-400">Portfolio Volatility</div>
                    <div className="text-xl font-bold text-white mt-1">
                      {portfolioRisk.portfolio_volatility_pct ?? 'N/A'}%
                    </div>
                    <div className="text-[11px] text-gray-500">Annualized equity risk</div>
                  </div>
                  <div className="p-4 rounded-xl bg-navy-950 border border-gray-800">
                    <div className="text-xs text-gray-400">Portfolio 95% Daily VaR</div>
                    <div className="text-xl font-bold text-amber-300 mt-1">
                      {portfolioRisk.portfolio_var_95_pct ?? 0}%
                    </div>
                    <div className="text-[11px] text-gray-500">
                      Est. ₹{(portfolioRisk.portfolio_var_95_inr || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-navy-950 border border-gray-800">
                    <div className="text-xs text-gray-400">Invested Equity</div>
                    <div className="text-xl font-bold text-white mt-1">
                      ₹{(portfolioRisk.invested_value || 0).toLocaleString('en-IN')}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      Cash: ₹{(portfolioRisk.cash_balance || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {Array.isArray(portfolioRisk.allocation_breakdown) && portfolioRisk.allocation_breakdown.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="text-xs text-gray-400 uppercase border-b border-gray-800">
                        <tr>
                          <th className="py-3 pr-4">Symbol</th>
                          <th className="py-3 px-4">Sector</th>
                          <th className="py-3 px-4 text-right">Weight %</th>
                          <th className="py-3 px-4 text-right">Stock Vol %</th>
                          <th className="py-3 px-4 text-right">Suggested Max %</th>
                          <th className="py-3 pl-4">Position Sizing Guidance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800/60">
                        {portfolioRisk.allocation_breakdown.map((item: any) => (
                          <tr key={item.stock_id}>
                            <td className="py-3 pr-4 font-semibold text-white">{item.symbol}</td>
                            <td className="py-3 px-4 text-gray-400">{item.sector}</td>
                            <td className="py-3 px-4 text-right font-mono text-white">{item.weight_pct}%</td>
                            <td className="py-3 px-4 text-right font-mono text-gray-300">
                              {item.annualized_volatility_pct ?? 'N/A'}%
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-brand-300">
                              {item.suggested_max_weight_pct}%
                            </td>
                            <td className="py-3 pl-4 text-xs text-gray-400">{item.position_sizing_note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-navy-950 border border-gray-800 text-sm text-gray-400">
                    Your virtual portfolio has no active equity holdings yet. Buy stocks in Virtual Portfolio to view position sizing risk analysis.
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="p-12 text-center text-gray-400 bg-navy-900 rounded-2xl border border-gray-800">
            No stocks available to analyze.
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
