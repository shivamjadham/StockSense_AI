'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { SampleDataBanner } from '../../components/ui/SampleDataBanner';
import { AddToWatchlistModal } from '../../components/stocks/AddToWatchlistModal';
import { api } from '../../lib/api';
import {
  Search,
  Filter,
  Plus,
  ArrowUpDown,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export default function StockExplorerPage() {
  const [stocks, setStocks] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [exchangeFilter, setExchangeFilter] = useState('');
  const [sectorFilter, setSectorFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal
  const [selectedStock, setSelectedStock] = useState<{ id: string; symbol: string } | null>(null);

  useEffect(() => {
    fetchStocks();
  }, [page, exchangeFilter, sectorFilter]);

  const fetchStocks = async () => {
    setLoading(true);
    try {
      const data = await api.getStocks({
        query: searchQuery,
        exchange: exchangeFilter,
        sector: sectorFilter,
        page,
        limit: 10,
      });
      setStocks(data.stocks || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      console.error('Error fetching stocks:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchStocks();
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <SampleDataBanner />

        {/* Page Title & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Stock Explorer</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Browse and research Indian stocks across the National Stock Exchange (NSE) & Bombay Stock Exchange (BSE)
            </p>
          </div>

          {/* Search Box */}
          <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full md:w-96">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search symbol, company, sector..."
                className="w-full pl-9 pr-3 py-2 bg-navy-900 border border-gray-700 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-medium transition-colors shadow-md"
            >
              Search
            </button>
          </form>
        </div>

        {/* Filters */}
        <div className="bg-navy-900 border border-gray-800 rounded-xl p-4 flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2 text-gray-400">
            <Filter className="w-4 h-4 text-brand-400" />
            <span className="font-semibold text-gray-300">Filters:</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-gray-400">Exchange:</span>
            <select
              value={exchangeFilter}
              onChange={(e) => {
                setExchangeFilter(e.target.value);
                setPage(1);
              }}
              className="bg-navy-950 border border-gray-700 text-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-brand-500"
            >
              <option value="">All Exchanges</option>
              <option value="NSE">NSE</option>
              <option value="BSE">BSE</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-gray-400">Sector:</span>
            <select
              value={sectorFilter}
              onChange={(e) => {
                setSectorFilter(e.target.value);
                setPage(1);
              }}
              className="bg-navy-950 border border-gray-700 text-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-brand-500"
            >
              <option value="">All Sectors</option>
              <option value="Information Technology">Information Technology</option>
              <option value="Banking">Banking & Finance</option>
              <option value="Energy">Energy & Petrochemicals</option>
              <option value="Automobile">Automobile</option>
              <option value="Consumer Goods">Consumer Goods / FMCG</option>
              <option value="Healthcare">Healthcare & Pharma</option>
            </select>
          </div>

          {(searchQuery || exchangeFilter || sectorFilter) && (
            <button
              onClick={() => {
                setSearchQuery('');
                setExchangeFilter('');
                setSectorFilter('');
                setPage(1);
              }}
              className="text-brand-400 hover:text-brand-300 underline ml-auto"
            >
              Clear Filters
            </button>
          )}
        </div>

        {/* Stock Catalog Table */}
        <div className="bg-navy-900 border border-gray-800 rounded-xl overflow-hidden shadow-lg">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-navy-950/80 border-b border-gray-800 text-xs text-gray-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Symbol</th>
                  <th className="py-3.5 px-4">Company Name</th>
                  <th className="py-3.5 px-4">Exchange</th>
                  <th className="py-3.5 px-4">Sector</th>
                  <th className="py-3.5 px-4 text-right">Current Price</th>
                  <th className="py-3.5 px-4 text-right">Change</th>
                  <th className="py-3.5 px-4 text-right">P/E Ratio</th>
                  <th className="py-3.5 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/80">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-400">
                      <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                      Loading stock database...
                    </td>
                  </tr>
                ) : stocks.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-400">
                      No stocks found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  stocks.map((stock) => {
                    const isUp = (stock.changePercent || 0) >= 0;
                    return (
                      <tr key={stock.id} className="hover:bg-navy-800/50 transition-colors">
                        <td className="py-3.5 px-4">
                          <Link
                            href={`/stocks/${stock.id}`}
                            className="font-bold text-white hover:text-brand-400 font-mono tracking-wide"
                          >
                            {stock.symbol}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-200">
                          {stock.companyName}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-gray-800 text-gray-300">
                            {stock.exchange}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-300">
                          {stock.sector}
                        </td>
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
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-gray-300">
                          {stock.peRatio || 'N/A'}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <Link
                              href={`/stocks/${stock.id}`}
                              className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors"
                              title="View Details"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Link>
                            <button
                              onClick={() => setSelectedStock({ id: stock.id, symbol: stock.symbol })}
                              className="p-1.5 rounded-lg bg-brand-600/20 hover:bg-brand-600 text-brand-300 hover:text-white border border-brand-500/30 transition-colors"
                              title="Add to Watchlist"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Bar */}
          <div className="bg-navy-950/70 border-t border-gray-800 px-4 py-3 flex items-center justify-between text-xs text-gray-400">
            <div>
              Showing <span className="font-semibold text-gray-200">{stocks.length}</span> of{' '}
              <span className="font-semibold text-gray-200">{total}</span> total stocks
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="p-1.5 rounded-lg bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-700 text-gray-200"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 font-medium">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="p-1.5 rounded-lg bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-700 text-gray-200"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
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
          onClose={() => setSelectedStock(null)}
        />
      )}
    </DashboardLayout>
  );
}
