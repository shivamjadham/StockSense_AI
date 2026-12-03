'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Newspaper,
  Search,
  BookOpen,
  Clock,
  Tag,
  RefreshCw,
  Database,
  ArrowRight,
} from 'lucide-react';
import { api } from '../../lib/api';
import { DashboardLayout } from '../../components/layout/DashboardLayout';

interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content?: string | null;
  source: string;
  url: string | null;
  category: 'MARKET' | 'ECONOMY' | 'EARNINGS' | 'TECHNOLOGY';
  symbols?: string[];
  relatedSymbols?: string[];
  publishedAt: string;
  isSampleData: boolean;
}

const CATEGORIES = [
  { label: 'All News', value: '' },
  { label: 'Market', value: 'MARKET' },
  { label: 'Economy', value: 'ECONOMY' },
  { label: 'Earnings', value: 'EARNINGS' },
  { label: 'Technology', value: 'TECHNOLOGY' },
];

export default function NewsPage() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadNews();
  }, [category]);

  const loadNews = async () => {
    setLoading(true);
    try {
      const res = await api.getNews({
        category: category || undefined,
        search: search.trim() || undefined,
        limit: 30,
      });
      if (res && (res.articles || res.data)) {
        setNews(res.articles || res.data);
      }
    } catch (err) {
      console.error('Failed to load news:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadNews();
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'MARKET':
        return 'bg-blue-950/70 border-blue-800 text-blue-300';
      case 'ECONOMY':
        return 'bg-emerald-950/70 border-emerald-800 text-emerald-300';
      case 'EARNINGS':
        return 'bg-purple-950/70 border-purple-800 text-purple-300';
      case 'TECHNOLOGY':
        return 'bg-amber-950/70 border-amber-800 text-amber-300';
      default:
        return 'bg-gray-800 border-gray-700 text-gray-300';
    }
  };

  return (
    <DashboardLayout>
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 p-6 rounded-2xl border border-gray-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-brand-600/20 text-brand-400 rounded-lg">
              <Newspaper className="w-6 h-6" />
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">Indian Financial News</h1>
          </div>
          <p className="text-gray-400 text-sm mt-1">
            Curated market headlines, earnings disclosures, and macroeconomic updates for Indian equities.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-950/60 border border-amber-800 text-amber-300">
            <Database className="w-3.5 h-3.5 text-amber-400" />
            <span>Sample Market News (Level 2)</span>
          </span>
          <button
            onClick={loadNews}
            className="p-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-gray-700 text-gray-300 transition-colors"
            title="Refresh News"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-navy-900 p-4 rounded-xl border border-gray-800 shadow-sm">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setCategory(cat.value)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all shrink-0 ${
                category === cat.value
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-900/30'
                  : 'text-gray-400 hover:text-white hover:bg-navy-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="relative min-w-[280px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search news or symbol (e.g. RELIANCE)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-navy-950 border border-gray-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
          />
        </form>
      </div>

      {/* News Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-44 bg-navy-900/60 rounded-xl border border-gray-800 animate-pulse p-5" />
          ))}
        </div>
      ) : news.length === 0 ? (
        <div className="bg-navy-900 rounded-2xl border border-gray-800 p-12 text-center shadow-lg">
          <Newspaper className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-white">No articles found</h3>
          <p className="text-gray-400 text-sm mt-1">
            Try adjusting your search keywords or switching category filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {news.map((item) => (
            <div
              key={item.id}
              className="bg-navy-900 rounded-2xl border border-gray-800 hover:border-gray-700 p-5 flex flex-col justify-between transition-all duration-200 shadow-md hover:shadow-xl group"
            >
              <div>
                {/* Meta Header */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded text-[11px] font-semibold border ${getCategoryColor(
                        item.category,
                      )}`}
                    >
                      {item.category}
                    </span>
                    <span className="text-xs text-gray-400 font-medium">
                      {item.source}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-gray-500">
                    <Clock className="w-3 h-3" />
                    <span>
                      {new Date(item.publishedAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                {/* Title */}
                <h3 className="text-base font-bold text-white group-hover:text-brand-400 transition-colors line-clamp-2 mb-2">
                  {item.title}
                </h3>

                {/* Summary */}
                <p className="text-xs text-gray-300 leading-relaxed line-clamp-3 mb-4">
                  {item.summary}
                </p>
              </div>

              {/* Card Footer: Symbols and Internal Article Reader Link */}
              <div className="pt-3 border-t border-gray-800/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(item.symbols || item.relatedSymbols) && (item.symbols || item.relatedSymbols)!.length > 0 ? (
                    (item.symbols || item.relatedSymbols)!.map((sym) => (
                      <span
                        key={sym}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-navy-950 text-brand-300 border border-brand-800/40"
                      >
                        <Tag className="w-2.5 h-2.5" />
                        {sym}
                      </span>
                    ))
                  ) : (
                    <span className="text-[10px] text-gray-500">Macro Market</span>
                  )}
                </div>

                <Link
                  href={`/news/${item.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600/15 hover:bg-brand-600/25 border border-brand-500/30 text-xs text-brand-300 hover:text-brand-200 font-semibold transition-colors shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Read Article</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
    </DashboardLayout>
  );
}
