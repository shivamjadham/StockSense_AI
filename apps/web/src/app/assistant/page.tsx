'use client';

import React, { useEffect, useState } from 'react';
import { Bot, Send, BookOpen, RefreshCw, AlertCircle, Sparkles, Clock } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { api } from '../../lib/api';

const SUGGESTED_QUESTIONS = [
  'Why is RELIANCE classified as Bullish and what are its major risks?',
  'Explain the latest ML prediction and technical indicators for TCS.',
  'Summarize the available financial news sentiment across Indian stocks.',
  'Compare the risk and research metrics of RELIANCE and HDFCBANK.',
];

export default function AiAssistantPage() {
  const [stocks, setStocks] = useState<any[]>([]);
  const [selectedStockId, setSelectedStockId] = useState<string>('');
  const [question, setQuestion] = useState<string>('');
  const [asking, setAsking] = useState<boolean>(false);
  const [reindexing, setReindexing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<any | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    loadInitial();
  }, []);

  const loadInitial = async () => {
    try {
      const [stockRes, histRes] = await Promise.all([
        api.getStocks({ limit: 50 }),
        api.getAssistantHistory().catch(() => []),
      ]);
      setStocks(stockRes?.stocks || stockRes?.data || []);
      setHistory(Array.isArray(histRes) ? histRes : []);
    } catch {
      // Non-blocking
    }
  };

  const handleAsk = async (qText?: string) => {
    const query = (qText ?? question).trim();
    if (query.length < 3) return;
    setAsking(true);
    setError(null);
    try {
      const res = await api.askAssistant(query, selectedStockId || undefined);
      setResponse(res);
      if (!qText) setQuestion('');
      const updatedHist = await api.getAssistantHistory().catch(() => history);
      if (Array.isArray(updatedHist)) setHistory(updatedHist);
    } catch (err: any) {
      setError(err.message || 'Failed to query AI Research Assistant.');
    } finally {
      setAsking(false);
    }
  };

  const handleReindex = async () => {
    setReindexing(true);
    setError(null);
    try {
      await api.reindexAssistant();
    } catch (err: any) {
      setError(err.message || 'Failed to reindex knowledge base.');
    } finally {
      setReindexing(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-navy-900 border border-gray-800 p-6 rounded-2xl">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-brand-600/20 text-brand-400">
                <Bot className="w-6 h-6" />
              </span>
              <h1 className="text-2xl font-bold text-white">AI Research Assistant (Local RAG)</h1>
            </div>
            <p className="text-sm text-gray-400 mt-1">
              Ask grounded research questions over stored predictions, technicals, FinBERT news sentiment, and risk profiles with source citations.
            </p>
          </div>

          <button
            onClick={handleReindex}
            disabled={reindexing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-gray-700 text-gray-200 text-xs font-medium disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${reindexing ? 'animate-spin' : ''}`} />
            <span>{reindexing ? 'Indexing...' : 'Refresh Knowledge Index'}</span>
          </button>
        </div>

        {/* Question Form */}
        <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <select
              value={selectedStockId}
              onChange={(e) => setSelectedStockId(e.target.value)}
              className="md:w-64 bg-navy-950 border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white"
            >
              <option value="">All Indexed Indian Stocks</option>
              {stocks.map((s) => (
                <option key={s.id} value={s.id}>
                  Focus: {s.symbol}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
              placeholder="Ask about predictions, Bullish/Bearish factors, risk metrics, or news sentiment..."
              className="flex-1 bg-navy-950 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500"
            />

            <button
              onClick={() => handleAsk()}
              disabled={asking || question.trim().length < 3}
              className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>{asking ? 'Retrieving...' : 'Ask'}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                onClick={() => {
                  setQuestion(q);
                  handleAsk(q);
                }}
                className="text-xs px-3 py-1.5 rounded-lg bg-navy-950 hover:bg-navy-800 border border-gray-800 text-gray-300 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-200 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Answer & Citations Panel */}
          <div className="lg:col-span-2 bg-navy-900 border border-gray-800 rounded-2xl p-6 space-y-5">
            {asking ? (
              <div className="py-12 text-center text-gray-400">
                Searching local embeddings & synthesizing grounded research answer...
              </div>
            ) : response ? (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-gray-800 pb-3">
                  <div className="flex items-center gap-2 text-white font-semibold">
                    <Sparkles className="w-4 h-4 text-brand-400" />
                    <span>{response.question}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-brand-600/20 text-brand-300 border border-brand-500/30">
                    {response.generation_mode}
                  </span>
                </div>

                {Array.isArray(response.stored_facts) && response.stored_facts.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                      Stored Facts (Verified Database Records)
                    </h3>
                    <ul className="space-y-2 text-sm text-gray-200 bg-navy-950 p-4 rounded-xl border border-gray-800">
                      {response.stored_facts.map((fact: string, i: number) => (
                        <li key={i} className="leading-relaxed">• {fact}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-400">
                    Model Explanation
                  </h3>
                  <p className="text-sm text-gray-300 bg-navy-950/60 p-4 rounded-xl border border-gray-800 leading-relaxed">
                    {response.model_explanation}
                  </p>
                </div>

                {Array.isArray(response.unavailable_information) && response.unavailable_information.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                      Unavailable Information & Scope
                    </h3>
                    <ul className="text-xs text-amber-200/80 bg-amber-950/20 p-3 rounded-xl border border-amber-800/30 space-y-1">
                      {response.unavailable_information.map((u: string, i: number) => (
                        <li key={i}>• {u}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-2 pt-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    Source References ({response.sources_used?.length || 0})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(response.sources_used || []).map((src: any, idx: number) => (
                      <div key={idx} className="p-3 rounded-xl bg-navy-950 border border-gray-800 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-brand-300">{src.source_type}</span>
                          <span className="text-gray-500">Match {(src.similarity_score * 100).toFixed(0)}%</span>
                        </div>
                        <div className="font-medium text-white truncate">{src.title}</div>
                        <div className="text-gray-400 line-clamp-2">{src.snippet}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-gray-400 space-y-2">
                <Bot className="w-10 h-10 text-gray-600 mx-auto" />
                <p className="text-sm font-medium text-gray-300">Ask a research question to begin</p>
                <p className="text-xs text-gray-500">
                  Answers strictly separate stored facts from model synthesis and never fabricate market data.
                </p>
              </div>
            )}
          </div>

          {/* Query History */}
          <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-400" />
              Your Recent Research Queries
            </h2>
            {history.length === 0 ? (
              <p className="text-xs text-gray-500">No private research history recorded yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {history.map((h: any) => (
                  <button
                    key={h.id}
                    onClick={() => handleAsk(h.question)}
                    className="w-full text-left p-3 rounded-xl bg-navy-950 hover:bg-navy-800 border border-gray-800 transition-colors"
                  >
                    <p className="text-xs font-medium text-gray-200 line-clamp-2">{h.question}</p>
                    <div className="flex items-center justify-between text-[10px] text-gray-500 mt-1.5">
                      <span>{h.generationMode}</span>
                      <span>{new Date(h.createdAt).toLocaleDateString('en-IN')}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
