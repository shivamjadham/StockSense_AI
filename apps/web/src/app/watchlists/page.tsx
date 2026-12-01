'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { SampleDataBanner } from '../../components/ui/SampleDataBanner';
import { api } from '../../lib/api';
import {
  BookmarkCheck,
  Plus,
  Trash2,
  TrendingUp,
  TrendingDown,
  ExternalLink,
  Search,
  FolderPlus,
  AlertCircle,
  Check,
} from 'lucide-react';

export default function WatchlistsPage() {
  const [watchlists, setWatchlists] = useState<any[]>([]);
  const [activeWatchlistId, setActiveWatchlistId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [newWatchlistName, setNewWatchlistName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Quick add stock to active watchlist
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    loadWatchlists();
  }, []);

  const loadWatchlists = async (selectId?: string) => {
    setLoading(true);
    try {
      const data = await api.getWatchlists();
      setWatchlists(data);
      if (data.length > 0) {
        if (selectId && data.some((w: any) => w.id === selectId)) {
          setActiveWatchlistId(selectId);
        } else if (!activeWatchlistId || !data.some((w: any) => w.id === activeWatchlistId)) {
          setActiveWatchlistId(data[0].id);
        }
      } else {
        setActiveWatchlistId(null);
      }
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to load watchlists', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const activeWatchlist = watchlists.find((w) => w.id === activeWatchlistId);

  const handleCreateWatchlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWatchlistName.trim()) return;

    setIsCreating(true);
    setMessage(null);
    try {
      const created = await api.createWatchlist(newWatchlistName.trim());
      setNewWatchlistName('');
      setMessage({ text: `Watchlist "${created.name}" created!`, type: 'success' });
      await loadWatchlists(created.id);
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to create watchlist', type: 'error' });
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteWatchlist = async (watchlistId: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

    try {
      await api.deleteWatchlist(watchlistId);
      setMessage({ text: `Watchlist "${name}" deleted`, type: 'success' });
      await loadWatchlists();
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to delete watchlist', type: 'error' });
    }
  };

  const handleRemoveStock = async (stockId: string, symbol: string) => {
    if (!activeWatchlistId) return;

    try {
      await api.removeStockFromWatchlist(activeWatchlistId, stockId);
      setMessage({ text: `Removed ${symbol} from watchlist`, type: 'success' });
      await loadWatchlists(activeWatchlistId);
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to remove stock', type: 'error' });
    }
  };

  const handleStockSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const data = await api.searchStocks(query);
      setSearchResults(data.stocks || []);
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddStock = async (stockId: string, symbol: string) => {
    if (!activeWatchlistId) return;

    try {
      await api.addStockToWatchlist(activeWatchlistId, stockId);
      setMessage({ text: `Added ${symbol} to ${activeWatchlist?.name}`, type: 'success' });
      setSearchQuery('');
      setSearchResults([]);
      await loadWatchlists(activeWatchlistId);
    } catch (err: any) {
      setMessage({ text: err.message || 'Failed to add stock', type: 'error' });
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <SampleDataBanner />

        {/* Page Title & Alert */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Stock Watchlists</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Create and manage personalized Indian stock portfolios and monitoring lists
            </p>
          </div>
        </div>

        {message && (
          <div
            className={`p-3.5 rounded-lg border text-xs flex items-center justify-between ${
              message.type === 'success'
                ? 'bg-emerald-950/60 border-emerald-800 text-emerald-200'
                : 'bg-red-950/60 border-red-800 text-red-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {message.type === 'success' ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-400" />
              )}
              <span>{message.text}</span>
            </div>
            <button onClick={() => setMessage(null)} className="text-gray-400 hover:text-white">
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Watchlists Sidebar Panel (1 Column) */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-navy-900 border border-gray-800 rounded-xl p-4 shadow-md">
              <h2 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                <BookmarkCheck className="w-4 h-4 text-brand-400" />
                <span>My Watchlists ({watchlists.length})</span>
              </h2>

              {/* Watchlists List */}
              <div className="space-y-1.5 max-h-80 overflow-y-auto mb-4">
                {watchlists.length === 0 ? (
                  <p className="text-xs text-gray-500 py-3 text-center">No watchlists found.</p>
                ) : (
                  watchlists.map((wl) => {
                    const isSelected = wl.id === activeWatchlistId;
                    return (
                      <button
                        key={wl.id}
                        onClick={() => setActiveWatchlistId(wl.id)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-lg text-xs font-medium transition-all ${
                          isSelected
                            ? 'bg-brand-600/20 border border-brand-500/40 text-brand-300 font-semibold'
                            : 'bg-navy-950/60 hover:bg-navy-800 text-gray-300'
                        }`}
                      >
                        <span className="truncate">{wl.name}</span>
                        <span className="text-[10px] bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded ml-2">
                          {wl.stocks?.length || 0}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Create Watchlist Form */}
              <form onSubmit={handleCreateWatchlist} className="pt-3 border-t border-gray-800">
                <label className="block text-[11px] font-medium text-gray-400 mb-1.5">
                  New Watchlist Name:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newWatchlistName}
                    onChange={(e) => setNewWatchlistName(e.target.value)}
                    placeholder="e.g. Dividend Picks"
                    className="flex-1 bg-navy-950 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
                  />
                  <button
                    type="submit"
                    disabled={isCreating || !newWatchlistName.trim()}
                    className="p-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg transition-colors"
                    title="Create"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Active Watchlist Stocks Table (3 Columns) */}
          <div className="lg:col-span-3 space-y-4">
            {activeWatchlist ? (
              <div className="bg-navy-900 border border-gray-800 rounded-xl overflow-hidden shadow-lg">
                {/* Watchlist Header */}
                <div className="p-5 border-b border-gray-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-navy-950/40">
                  <div>
                    <h2 className="text-xl font-bold text-white">{activeWatchlist.name}</h2>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {activeWatchlist.stocks?.length || 0} stocks tracked
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Quick Search & Add Stock */}
                    <div className="relative">
                      <div className="flex items-center bg-navy-950 border border-gray-700 rounded-lg px-3 py-1.5 w-64">
                        <Search className="w-3.5 h-3.5 text-gray-400 mr-2 shrink-0" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => handleStockSearch(e.target.value)}
                          placeholder="Quick add stock..."
                          className="bg-transparent text-xs text-white placeholder-gray-500 focus:outline-none w-full"
                        />
                      </div>

                      {/* Search Dropdown */}
                      {searchResults.length > 0 && (
                        <div className="absolute right-0 top-full mt-1 w-72 bg-navy-900 border border-gray-700 rounded-lg shadow-2xl z-20 max-h-48 overflow-y-auto divide-y divide-gray-800">
                          {searchResults.map((stock) => {
                            const alreadyAdded = activeWatchlist.stocks?.some(
                              (s: any) => s.stockId === stock.id,
                            );
                            return (
                              <button
                                key={stock.id}
                                disabled={alreadyAdded}
                                onClick={() => handleAddStock(stock.id, stock.symbol)}
                                className={`w-full p-2.5 text-left text-xs flex items-center justify-between ${
                                  alreadyAdded
                                    ? 'bg-gray-800/40 text-gray-500 cursor-not-allowed'
                                    : 'hover:bg-brand-950 text-gray-200 hover:text-white'
                                }`}
                              >
                                <div>
                                  <div className="font-bold text-white">{stock.symbol}</div>
                                  <div className="text-[10px] text-gray-400 truncate max-w-[160px]">
                                    {stock.companyName}
                                  </div>
                                </div>
                                {alreadyAdded ? (
                                  <span className="text-[10px] text-gray-500">Added</span>
                                ) : (
                                  <Plus className="w-3.5 h-3.5 text-brand-400" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Delete Watchlist Button */}
                    <button
                      onClick={() =>
                        handleDeleteWatchlist(activeWatchlist.id, activeWatchlist.name)
                      }
                      className="p-2 rounded-lg bg-red-950/40 border border-red-900/50 hover:bg-red-900/50 text-red-400 hover:text-red-300 transition-colors"
                      title="Delete Watchlist"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Stocks Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-navy-950/70 border-b border-gray-800 text-xs text-gray-400 uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Symbol</th>
                        <th className="py-3 px-4">Company</th>
                        <th className="py-3 px-4">Sector</th>
                        <th className="py-3 px-4 text-right">Price</th>
                        <th className="py-3 px-4 text-right">24h Change</th>
                        <th className="py-3 px-4 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/80">
                      {activeWatchlist.stocks?.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-gray-400">
                            No stocks in this watchlist yet. Use the search box above to add stocks!
                          </td>
                        </tr>
                      ) : (
                        activeWatchlist.stocks?.map((item: any) => {
                          const stock = item.stock;
                          const isUp = (stock.changePercent || 0) >= 0;
                          return (
                            <tr key={item.id} className="hover:bg-navy-800/40 transition-colors">
                              <td className="py-3 px-4">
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
                              <td className="py-3 px-4 text-xs text-gray-300 truncate max-w-[180px]">
                                {stock.companyName}
                              </td>
                              <td className="py-3 px-4 text-xs text-gray-400">{stock.sector}</td>
                              <td className="py-3 px-4 text-right font-mono font-semibold text-white">
                                ₹{stock.currentPrice?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <span
                                  className={`text-xs font-semibold ${
                                    isUp ? 'text-market-up' : 'text-market-down'
                                  }`}
                                >
                                  {isUp ? '+' : ''}
                                  {stock.changePercent?.toFixed(2)}%
                                </span>
                              </td>
                              <td className="py-3 px-4 text-center">
                                <div className="flex items-center justify-center gap-2">
                                  <Link
                                    href={`/stocks/${stock.id}`}
                                    className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors"
                                    title="View Details"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </Link>
                                  <button
                                    onClick={() => handleRemoveStock(stock.id, stock.symbol)}
                                    className="p-1.5 rounded-lg bg-red-950/40 hover:bg-red-900/50 text-red-400 hover:text-red-300 transition-colors"
                                    title="Remove from Watchlist"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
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
              </div>
            ) : (
              <div className="bg-navy-900 border border-gray-800 rounded-xl p-12 text-center text-gray-400">
                <BookmarkCheck className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-white mb-1">No Watchlist Selected</h3>
                <p className="text-xs text-gray-400 mb-4">
                  Create a new watchlist on the left to start organizing your stock research.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
