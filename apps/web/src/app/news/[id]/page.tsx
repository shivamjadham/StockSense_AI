'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  Clock,
  ExternalLink,
  Newspaper,
  ShieldCheck,
  Sparkles,
  Tag,
  AlertCircle,
} from 'lucide-react';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import { api } from '../../../lib/api';

export default function NewsArticleReaderPage() {
  const params = useParams();
  const articleId = typeof params?.id === 'string' ? params.id : '';

  const [article, setArticle] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!articleId) return;
    loadArticle();
  }, [articleId]);

  const loadArticle = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getNewsById(articleId);
      setArticle(data);
    } catch (err: any) {
      setError(err.message || 'Unable to load article details.');
    } finally {
      setLoading(false);
    }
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

  const getSentimentBadge = (sent: any) => {
    if (!sent) return null;
    const type = sent.sentiment;
    const style =
      type === 'POSITIVE'
        ? 'bg-emerald-950/70 border-emerald-700 text-emerald-300'
        : type === 'NEGATIVE'
        ? 'bg-rose-950/70 border-rose-700 text-rose-300'
        : 'bg-gray-800 border-gray-600 text-gray-300';

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${style}`}>
        <Sparkles className="w-3.5 h-3.5" />
        <span>
          AI Sentiment: {type} ({sent.compoundScore >= 0 ? '+' : ''}
          {Number(sent.compoundScore ?? 0).toFixed(2)})
        </span>
      </span>
    );
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6 pb-12">
        {/* Top Navigation */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/news"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 border border-gray-700 text-sm font-medium text-gray-200 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-brand-400" />
            <span>Back to Finance News</span>
          </Link>

          {article?.url && (
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium transition-colors shadow-lg shadow-brand-900/30"
            >
              <span>View Original Source</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>

        {loading ? (
          <div className="bg-navy-900 border border-gray-800 rounded-2xl p-8 space-y-4 animate-pulse">
            <div className="h-5 w-40 bg-navy-800 rounded" />
            <div className="h-8 w-3/4 bg-navy-800 rounded" />
            <div className="h-32 w-full bg-navy-800 rounded" />
          </div>
        ) : error || !article ? (
          <div className="bg-navy-900 border border-rose-800/60 rounded-2xl p-8 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
            <h2 className="text-lg font-bold text-white">Article Not Found</h2>
            <p className="text-sm text-gray-400">{error || 'The requested financial news item could not be found.'}</p>
            <Link
              href="/news"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Finance News</span>
            </Link>
          </div>
        ) : (
          <article className="bg-navy-900 border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
            {/* Article Header */}
            <div className="p-6 sm:p-8 border-b border-gray-800 space-y-4 bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`px-2.5 py-0.5 rounded text-xs font-semibold border ${getCategoryColor(article.category)}`}>
                  {article.category}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-300">
                  <Building2 className="w-3.5 h-3.5 text-brand-400" />
                  <span>Source: {article.source}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-gray-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {new Date(article.publishedAt).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </span>
                {getSentimentBadge(article.sentiment)}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-white leading-snug">
                {article.title}
              </h1>

              {(article.symbols || article.relatedSymbols)?.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs text-gray-400">Related Securities:</span>
                  {(article.symbols || article.relatedSymbols).map((sym: string) => (
                    <span
                      key={sym}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-mono bg-navy-950 text-brand-300 border border-brand-800/40"
                    >
                      <Tag className="w-3 h-3" />
                      {sym}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Article Body & AI Summary */}
            <div className="p-6 sm:p-8 space-y-6">
              {/* AI-Generated Summary */}
              <div className="p-5 rounded-xl bg-brand-950/25 border border-brand-800/40 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-300">
                  <Sparkles className="w-4 h-4 text-brand-400" />
                  <span>AI-Generated Research Summary</span>
                </div>
                <p className="text-sm sm:text-base text-gray-200 leading-relaxed">
                  {article.aiSummary || article.summary}
                </p>
              </div>

              {/* Full Article Content or Copyright-Respecting Fallback */}
              {article.content && !article.isFullContentRestricted ? (
                <div className="space-y-3">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-2">
                    <Newspaper className="w-4 h-4 text-gray-400" />
                    <span>Article Content</span>
                  </h2>
                  <div className="text-sm sm:text-base text-gray-300 leading-relaxed whitespace-pre-line">
                    {article.content}
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-xl bg-navy-950/80 border border-gray-800 space-y-3">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1.5">
                      <h2 className="text-sm font-semibold text-white">
                        Publisher Attribution & Copyright Notice
                      </h2>
                      <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
                        {article.copyrightNotice ||
                          `Full article content from ${article.source} is unavailable locally due to publisher copyright restrictions. StockSense AI displays the AI-curated research summary above and preserves direct attribution to the original publisher.`}
                      </p>
                    </div>
                  </div>

                  {article.url && (
                    <div className="pt-2">
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-gray-700 text-xs sm:text-sm font-semibold text-brand-300 hover:text-brand-200 transition-colors"
                      >
                        <span>View Original Source ({article.source})</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          </article>
        )}
      </div>
    </DashboardLayout>
  );
}
