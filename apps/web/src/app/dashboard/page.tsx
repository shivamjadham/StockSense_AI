'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import { RootState } from '../../lib/store';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { SampleDataBanner } from '../../components/ui/SampleDataBanner';
import { AddToWatchlistModal } from '../../components/stocks/AddToWatchlistModal';
import { api } from '../../lib/api';
import {
  TrendingUp,
  TrendingDown,
  ArrowRight,
  BookmarkCheck,
  Plus,
  RefreshCw,
  Clock,
  Activity,
  Layers,
  Flame,
  Filter,
} from 'lucide-react';

export default function DashboardPage() {
  const { user } = useSelector((state: RootState) => state.auth);
  const [dashboardData, setDashboardData] = useState<any | null>(null);
  const [watchlists, setWatchlists] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filter states
  const [activeTab, setActiveTab] = useState<'gainers' | 'losers' | 'active' | 'all'>('gainers');
  const [selectedSector, setSelectedSector] = useState<string>('All');

  // Modal state
  const [selectedStock, setSelectedStock] = useState<{ id: string; symbol: string } | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [dashRes, watchlistsRes] = await Promise.all([
        api.getMarketDashboard().catch(() => null),
        api.getWatchlists().catch(() => []),
      ]);

      if (dashRes) {
        setDashboardData(dashRes);
      } else {
        // Fallback to basic overview if dashboard endpoint failed
        const fallbackOverview = await api.getMarketOverview().catch(() => ({ indices: [] }));
        const fallbackStocks = await api.getStocks({ limit: 15 }).catch(() => ({ stocks: [] }));
        setDashboardData({
          indices: fallbackOverview.indices || [],
          status: {
            isOpen: false,
            session: 'CLOSED',
            message: 'Market Simulator Active',
            currentTimeIST: new Date().toLocaleTimeString('en-IN'),
            nextSessionTime: '09:15 AM IST',
            exchange: 'NSE / BSE',
          },
          breadth: { advances: 8, declines: 6, unchanged: 1, total: 15 },
          topGainers: (fallbackStocks.stocks || []).slice(0, 5),
          topLosers: (fallbackStocks.stocks || []).slice(5, 10),
          mostActive: (fallbackStocks.stocks || []).slice(0, 5),
          allStocks: fallbackStocks.stocks || [],
          lastUpdated: new Date().toISOString(),
          dataFreshness: 'SAMPLE',
        });
      }
      setWatchlists(watchlistsRes || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  // Filter stocks by active tab and sector
  const getTabStocks = () => {
    if (!dashboardData) return [];
    let list: any[] = [];
    if (activeTab === 'gainers') list = dashboardData.topGainers || [];
    else if (activeTab === 'losers') list = dashboardData.topLosers || [];
    else if (activeTab === 'active') list = dashboardData.mostActive || [];
    else list = dashboardData.allStocks || [];

    if (selectedSector !== 'All') {
      list = list.filter((s: any) =>
        s.sector?.toLowerCase().includes(selectedSector.toLowerCase()),
      );
    }
    return list;
  };

  const tabStocks = getTabStocks();
  const status = dashboardData?.status;
  const breadth = dashboardData?.breadth || { advances: 0, declines: 0, unchanged: 0, total: 0 };
  const advancePercent = breadth.total > 0 ? (breadth.advances / breadth.total) * 100 : 50;
  const declinePercent = breadth.total > 0 ? (breadth.declines / breadth.total) * 100 : 50;

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Banner */}
        <SampleDataBanner />

        {/* Welcome Section & Real-Time Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-navy-900 border border-gray-800 rounded-2xl p-6 shadow-xl">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold text-white tracking-tight">
                Market Intelligence Dashboard
              </h1>
              <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-950/70 border border-emerald-800 px-2 py-0.5 rounded-full">
                Level 2 Pro
              </span>
            </div>
            <p className="text-xs text-gray-400">
              Welcome back, <span className="text-gray-200 font-semibold">{user?.fullName || 'Investor'}</span>. Track Indian benchmark indices, market breadth, and sector gainers.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-3 py-2 bg-navy-950 hover:bg-gray-800 border border-gray-700 text-gray-200 rounded-lg text-xs font-medium transition-colors"
              title="Refresh Market Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-brand-400 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Updating...' : 'Refresh'}</span>
            </button>

            <Link
              href="/stocks"
              className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-semibold transition-colors shadow-lg shadow-brand-600/20"
            >
              <span>Explore All Stocks</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Indian Market Session Status & Breadth Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Market Status Card (1 Column) */}
          <div className="bg-navy-900 border border-gray-800 rounded-xl p-5 shadow-md flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-gray-300 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-brand-400" />
                  <span>Indian Market Hours</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    status?.isOpen
                      ? 'bg-emerald-950 border border-emerald-700 text-emerald-300'
                      : 'bg-red-950 border border-red-800 text-red-300'
                  }`}
                >
                  {status?.isOpen ? '● MARKET LIVE' : '○ MARKET CLOSED'}
                </span>
              </div>
              <p className="text-xs text-gray-300 mb-3">{status?.message}</p>
            </div>

            <div className="pt-3 border-t border-gray-800/80 flex items-center justify-between text-[11px] text-gray-400 font-mono">
              <span>Time: {status?.currentTimeIST}</span>
              <span>Next: {status?.nextSessionTime}</span>
            </div>
          </div>

          {/* Market Breadth Card (2 Columns) */}
          <div className="lg:col-span-2 bg-navy-900 border border-gray-800 rounded-xl p-5 shadow-md flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-gray-200 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-indigo-400" />
                  <span>NSE/BSE Market Breadth (Catalog Adv/Dec)</span>
                </span>
                <span className="text-[11px] text-gray-400 font-mono">
                  {breadth.advances} Adv / {breadth.declines} Dec ({breadth.unchanged} Unch)
                </span>
              </div>

              {/* Progress bar representing advances vs declines */}
              <div className="w-full h-3 rounded-full overflow-hidden bg-gray-800 flex mt-3 mb-2">
                <div
                  style={{ width: `${advancePercent}%` }}
                  className="bg-emerald-500 h-full transition-all duration-500"
                  title={`${breadth.advances} Advancing Stocks`}
                ></div>
                <div
                  style={{ width: `${declinePercent}%` }}
                  className="bg-red-500 h-full transition-all duration-500"
                  title={`${breadth.declines} Declining Stocks`}
                ></div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-gray-400 pt-2 border-t border-gray-800/80">
              <span className="text-emerald-400 font-medium">
                ▲ {breadth.advances} Advances ({advancePercent.toFixed(1)}%)
              </span>
              <span className="text-gray-500">Total Tracked: {breadth.total}</span>
              <span className="text-red-400 font-medium">
                ▼ {breadth.declines} Declines ({declinePercent.toFixed(1)}%)
              </span>
            </div>
          </div>
        </div>

        {/* Benchmark Indices Cards */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <span>Benchmark Indian Indices</span>
              <span className="text-[10px] font-semibold text-amber-400 bg-amber-950/70 border border-amber-800/80 px-2 py-0.5 rounded">
                Sample Data
              </span>
            </h2>
            <span className="text-xs text-gray-500 font-mono">Updated: {status?.currentTimeIST}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(dashboardData?.indices || []).map((index: any) => {
              const isPositive = index.change >= 0;
              return (
                <div
                  key={index.symbol}
                  className="bg-navy-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors shadow-md relative overflow-hidden"
                >
                  <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
                    <span className="font-bold text-white text-sm">{index.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-gray-800 text-[10px] text-gray-300 font-mono">
                      {index.exchange}
                    </span>
                  </div>

                  <div className="text-2xl font-bold text-white font-mono mb-2">
                    ₹{index.value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>

                  <div
                    className={`flex items-center gap-1.5 text-xs font-semibold ${
                      isPositive ? 'text-market-up' : 'text-market-down'
                    }`}
                  >
                    {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    <span>
                      {isPositive ? '+' : ''}
                      {index.change?.toFixed(2)} ({isPositive ? '+' : ''}
                      {index.changePercent?.toFixed(2)}%)
                    </span>
                  </div>

                  {index.dayHigh && (
                    <div className="mt-3 pt-2 border-t border-gray-800 flex items-center justify-between text-[10px] text-gray-400 font-mono">
                      <span>L: ₹{index.dayLow?.toLocaleString('en-IN')}</span>
                      <span>H: ₹{index.dayHigh?.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive Screening Section: Gainers, Losers, Most Active */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {/* Tab Controls & Sector Filters */}
            <div className="bg-navy-900 border border-gray-800 rounded-xl p-4 shadow-md space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-800">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                  <button
                    onClick={() => setActiveTab('gainers')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      activeTab === 'gainers'
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                        : 'bg-navy-950 text-gray-400 hover:text-white'
                    }`}
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Top Gainers</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('losers')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      activeTab === 'losers'
                        ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                        : 'bg-navy-950 text-gray-400 hover:text-white'
                    }`}
                  >
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>Top Losers</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('active')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      activeTab === 'active'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                        : 'bg-navy-950 text-gray-400 hover:text-white'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Most Active</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      activeTab === 'all'
                        ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30'
                        : 'bg-navy-950 text-gray-400 hover:text-white'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>All Stocks</span>
                  </button>
                </div>

                <span className="text-[11px] text-gray-400">
                  Showing: <strong className="text-gray-200">{tabStocks.length}</strong> stocks
                </span>
              </div>

              {/* Sector Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto text-xs py-1">
                <span className="text-[11px] font-semibold text-gray-400 mr-1 flex items-center gap-1">
                  <Filter className="w-3 h-3 text-brand-400" /> Sector:
                </span>
                {['All', 'Technology', 'Banking', 'Energy', 'Automobile', 'FMCG', 'Healthcare'].map(
                  (sector) => (
                    <button
                      key={sector}
                      onClick={() => setSelectedSector(sector)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                        selectedSector === sector
                          ? 'bg-brand-600/20 border border-brand-500 text-brand-300 font-bold'
                          : 'bg-navy-950 border border-gray-800 text-gray-400 hover:text-white'
                      }`}
                    >
                      {sector}
                    </button>
                  ),
                )}
              </div>
            </div>

            {/* Stocks Table */}
            <div className="bg-navy-900 border border-gray-800 rounded-xl overflow-hidden shadow-lg">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-navy-950/80 border-b border-gray-800 text-xs text-gray-400 uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Symbol</th>
                      <th className="py-3 px-4">Company Name</th>
                      <th className="py-3 px-4">Sector</th>
                      <th className="py-3 px-4 text-right">Price</th>
                      <th className="py-3 px-4 text-right">24h Change</th>
                      <th className="py-3 px-4 text-right">Volume</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/80">
                    {tabStocks.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-gray-400">
                          No stocks found matching the active filter.
                        </td>
                      </tr>
                    ) : (
                      tabStocks.map((stock: any) => {
                        const isUp = (stock.changePercent || 0) >= 0;
                        return (
                          <tr key={stock.id} className="hover:bg-navy-800/40 transition-colors">
                            <td className="py-3.5 px-4">
                              <Link
                                href={`/stocks/${stock.id}`}
                                className="font-bold text-white hover:text-brand-400 font-mono tracking-wide flex items-center gap-1.5"
                              >
                                <span>{stock.symbol}</span>
                                <span className="text-[10px] text-gray-400 bg-gray-800 px-1 rounded">
                                  {stock.exchange}
                                </span>
                              </Link>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-gray-300 max-w-[180px] truncate">
                              {stock.companyName}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-gray-400">{stock.sector}</td>
                            <td className="py-3.5 px-4 text-right font-mono font-semibold text-white">
                              ₹{stock.currentPrice?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <span
                                className={`text-xs font-semibold ${
                                  isUp ? 'text-market-up' : 'text-market-down'
                                }`}
                              >
                                {isUp ? '+' : ''}
                                {stock.changePercent?.toFixed(2)}%
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono text-xs text-gray-400">
                              {stock.volume || 'N/A'}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                onClick={() => setSelectedStock({ id: stock.id, symbol: stock.symbol })}
                                className="p-1.5 rounded-lg bg-gray-800 hover:bg-brand-900/60 text-gray-300 hover:text-brand-400 transition-colors"
                                title="Add to Watchlist"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Sidebar Panel: Watchlist Quick Monitor */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">My Watchlists</h2>
                <p className="text-xs text-gray-400">Personal equity monitoring</p>
              </div>
              <Link
                href="/watchlists"
                className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1 font-medium"
              >
                Manage <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-navy-900 border border-gray-800 rounded-xl p-5 space-y-4 shadow-md">
              {watchlists.length === 0 ? (
                <div className="text-center py-8">
                  <BookmarkCheck className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                  <p className="text-sm text-gray-300 font-medium">No watchlists yet</p>
                  <p className="text-xs text-gray-500 mt-1 mb-4">
                    Create a watchlist to track your favorite Indian stocks.
                  </p>
                  <Link
                    href="/watchlists"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-xs font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Watchlist</span>
                  </Link>
                </div>
              ) : (
                watchlists.slice(0, 3).map((wl) => (
                  <div
                    key={wl.id}
                    className="p-4 rounded-lg bg-navy-950/60 border border-gray-800/80 hover:border-gray-700 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-semibold text-white">{wl.name}</h3>
                      <span className="text-xs text-gray-400 bg-gray-800 px-2 py-0.5 rounded">
                        {wl.stocks?.length || 0} stocks
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {wl.stocks?.slice(0, 3).map((item: any) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between text-xs py-1 border-t border-gray-800/40"
                        >
                          <span className="font-semibold text-gray-300">{item.stock?.symbol}</span>
                          <span className="font-mono text-gray-400">
                            ₹{item.stock?.currentPrice?.toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 text-right">
                      <Link
                        href="/watchlists"
                        className="text-[11px] text-brand-400 hover:text-brand-300 font-medium inline-flex items-center gap-1"
                      >
                        View Watchlist <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add To Watchlist Modal */}
      {selectedStock && (
        <AddToWatchlistModal
          stockId={selectedStock.id}
          stockSymbol={selectedStock.symbol}
          isOpen={!!selectedStock}
          onClose={() => {
            setSelectedStock(null);
            loadDashboardData();
          }}
        />
      )}
    </DashboardLayout>
  );
}
