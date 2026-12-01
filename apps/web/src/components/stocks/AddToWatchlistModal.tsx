'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { X, Plus, Check } from 'lucide-react';

interface AddToWatchlistModalProps {
  stockId: string;
  stockSymbol: string;
  isOpen: boolean;
  onClose: () => void;
}

export function AddToWatchlistModal({
  stockId,
  stockSymbol,
  isOpen,
  onClose,
}: AddToWatchlistModalProps) {
  const [watchlists, setWatchlists] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [newWatchlistName, setNewWatchlistName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadWatchlists();
      setSuccessMsg('');
      setErrorMsg('');
    }
  }, [isOpen]);

  const loadWatchlists = async () => {
    setLoading(true);
    try {
      const data = await api.getWatchlists();
      setWatchlists(data);
    } catch (err: any) {
      setErrorMsg('Failed to load watchlists: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToWatchlist = async (watchlistId: string) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await api.addStockToWatchlist(watchlistId, stockId);
      setSuccessMsg(`Added ${stockSymbol} to watchlist!`);
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to add stock');
    }
  };

  const handleCreateWatchlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWatchlistName.trim()) return;

    setCreating(true);
    setErrorMsg('');
    try {
      const created = await api.createWatchlist(newWatchlistName.trim());
      await api.addStockToWatchlist(created.id, stockId);
      setSuccessMsg(`Created watchlist & added ${stockSymbol}!`);
      setNewWatchlistName('');
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create watchlist');
    } finally {
      setCreating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-navy-900 border border-gray-800 rounded-xl max-w-md w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg font-bold text-white mb-1">Add to Watchlist</h3>
        <p className="text-xs text-gray-400 mb-4">
          Select a watchlist for <span className="text-brand-400 font-semibold">{stockSymbol}</span>
        </p>

        {errorMsg && (
          <div className="bg-red-950/50 border border-red-800 text-red-200 text-xs p-3 rounded-lg mb-4">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-950/50 border border-emerald-800 text-emerald-200 text-xs p-3 rounded-lg mb-4 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            {successMsg}
          </div>
        )}

        {loading ? (
          <div className="py-8 text-center text-gray-400 text-sm">Loading watchlists...</div>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto mb-6 pr-1">
            {watchlists.length === 0 ? (
              <p className="text-xs text-gray-500 py-2">No watchlists found. Create one below!</p>
            ) : (
              watchlists.map((wl) => {
                const hasStock = wl.stocks?.some((s: any) => s.stockId === stockId);
                return (
                  <button
                    key={wl.id}
                    disabled={hasStock}
                    onClick={() => handleAddToWatchlist(wl.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-lg text-left text-sm border transition-all ${
                      hasStock
                        ? 'bg-gray-800/40 border-gray-800 text-gray-500 cursor-not-allowed'
                        : 'bg-navy-800/80 hover:bg-brand-950/50 border-gray-700/60 hover:border-brand-500/50 text-gray-200 hover:text-white'
                    }`}
                  >
                    <div>
                      <div className="font-medium">{wl.name}</div>
                      <div className="text-[11px] text-gray-400">
                        {wl.stocks?.length || 0} stocks
                      </div>
                    </div>
                    {hasStock ? (
                      <span className="text-[11px] text-gray-500 bg-gray-800 px-2 py-0.5 rounded">
                        Already Added
                      </span>
                    ) : (
                      <Plus className="w-4 h-4 text-brand-400" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}

        <form onSubmit={handleCreateWatchlist} className="pt-4 border-t border-gray-800">
          <label className="block text-xs font-medium text-gray-300 mb-1.5">
            Or create a new watchlist:
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newWatchlistName}
              onChange={(e) => setNewWatchlistName(e.target.value)}
              placeholder="e.g. Banking Stocks"
              className="flex-1 bg-navy-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
            />
            <button
              type="submit"
              disabled={creating || !newWatchlistName.trim()}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
            >
              {creating ? 'Creating...' : 'Create & Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
