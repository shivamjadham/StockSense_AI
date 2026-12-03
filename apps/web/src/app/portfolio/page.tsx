'use client';

import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  TrendingUp,
  TrendingDown,
  DollarSign,
  PlusCircle,
  MinusCircle,
  History,
  PieChart,
  AlertCircle,
  CheckCircle2,
  X,
  RefreshCw,
  Search,
  Wallet,
} from 'lucide-react';
import { api } from '../../lib/api';
import { DashboardLayout } from '../../components/layout/DashboardLayout';

interface StockHolding {
  id: string;
  stockId: string;
  quantity: number;
  averageBuyPrice: number;
  stock: {
    id: string;
    symbol: string;
    companyName: string;
    currentPrice: number;
    change: number;
    changePercent: number;
    sector: string;
    exchange: string;
  };
  currentValue: number;
  totalInvested: number;
  pnl: number;
  pnlPercent: number;
}

interface PortfolioSummary {
  totalInvested: number;
  currentValue: number;
  totalPnl: number;
  totalPnlPercent: number;
  cashBalance: number;
  netWorth: number;
  realizedPnl: number;
}

interface Transaction {
  id: string;
  type: 'BUY' | 'SELL' | 'DEPOSIT';
  quantity: number;
  price?: number;
  pricePerShare?: number;
  totalAmount: number;
  realizedPnl?: number | null;
  realizedPnL?: number | null;
  notes: string | null;
  createdAt: string;
  stock: {
    symbol: string;
    companyName: string;
  } | null;
}

export default function PortfolioPage() {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<PortfolioSummary | null>(null);
  const [holdings, setHoldings] = useState<StockHolding[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [allStocks, setAllStocks] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'holdings' | 'transactions'>('holdings');

  // Trade Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tradeType, setTradeType] = useState<'BUY' | 'SELL'>('BUY');
  const [selectedStockId, setSelectedStockId] = useState('');
  const [tradeQuantity, setTradeQuantity] = useState(1);
  const [tradeNotes, setTradeNotes] = useState('');
  const [tradeLoading, setTradeLoading] = useState(false);
  const [tradeError, setTradeError] = useState<string | null>(null);
  const [tradeSuccess, setTradeSuccess] = useState<string | null>(null);

  // Add Virtual Funds Modal State
  const [isFundsModalOpen, setIsFundsModalOpen] = useState(false);
  const [fundAmount, setFundAmount] = useState<number>(50000);
  const [fundNotes, setFundNotes] = useState('');
  const [fundLoading, setFundLoading] = useState(false);
  const [fundError, setFundError] = useState<string | null>(null);
  const [fundSuccess, setFundSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadPortfolioData();
    loadStocks();
  }, []);

  const loadPortfolioData = async () => {
    setLoading(true);
    try {
      const data = await api.getPortfolio();
      if (data) {
        // Support both direct root metrics and nested summary
        const summaryData: PortfolioSummary = data.summary || {
          netWorth: data.totalPortfolioValue ?? data.cashBalance ?? 1000000,
          cashBalance: data.cashBalance ?? 1000000,
          totalInvested: data.totalInvested ?? 0,
          currentValue: data.totalCurrentValue ?? 0,
          totalPnl: data.totalUnrealizedPnL ?? 0,
          totalPnlPercent: data.totalInvested > 0
            ? Math.round(((data.totalCurrentValue - data.totalInvested) / data.totalInvested) * 10000) / 100
            : 0,
          realizedPnl: data.totalRealizedPnL ?? 0,
        };
        setSummary(summaryData);

        // Normalize holdings
        const rawHoldings = data.holdings || [];
        const normalizedHoldings: StockHolding[] = rawHoldings.map((h: any) => ({
          id: h.id,
          stockId: h.stockId,
          quantity: h.quantity,
          averageBuyPrice: h.averageBuyPrice,
          stock: h.stock,
          currentValue: h.currentValue ?? (h.stock?.currentPrice * h.quantity),
          totalInvested: h.totalInvested ?? (h.averageBuyPrice * h.quantity),
          pnl: h.unrealizedPnL ?? (h.currentValue - (h.averageBuyPrice * h.quantity)),
          pnlPercent: h.unrealizedPnLPct ?? 0,
        }));
        setHoldings(normalizedHoldings);
      }
      const txData = await api.getPortfolioTransactions(1, 30);
      if (txData && (txData.transactions || Array.isArray(txData))) {
        const rawTxs = txData.transactions || txData;
        const list = Array.isArray(rawTxs) ? rawTxs : [];
        const normalizedTxs: Transaction[] = list.map((t: any) => ({
          id: t.id,
          type: t.type,
          quantity: Number(t.quantity || 0),
          price: Number(t.price ?? t.pricePerShare ?? 0),
          pricePerShare: Number(t.pricePerShare ?? t.price ?? 0),
          totalAmount: Number(t.totalAmount || 0),
          realizedPnl: t.realizedPnl ?? t.realizedPnL ?? null,
          realizedPnL: t.realizedPnL ?? t.realizedPnl ?? null,
          notes: t.notes ?? null,
          createdAt: t.createdAt,
          stock: t.stock || null,
        }));
        setTransactions(normalizedTxs);
      }
    } catch (err: any) {
      console.error('Failed to load portfolio:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadStocks = async () => {
    try {
      const res = await api.getStocks({ limit: 50 });
      if (res && (res.stocks || res.data)) {
        setAllStocks(res.stocks || res.data);
      }
    } catch {
      // Ignore
    }
  };

  const openTradeModal = (type: 'BUY' | 'SELL', stockId?: string) => {
    setTradeType(type);
    setSelectedStockId(stockId || (holdings[0]?.stockId || allStocks[0]?.id || ''));
    setTradeQuantity(1);
    setTradeNotes('');
    setTradeError(null);
    setTradeSuccess(null);
    setIsModalOpen(true);
  };

  const handleExecuteTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setTradeLoading(true);
    setTradeError(null);
    setTradeSuccess(null);

    try {
      if (tradeType === 'BUY') {
        await api.buyStock({
          stockId: selectedStockId,
          quantity: tradeQuantity,
          notes: tradeNotes || undefined,
        });
        setTradeSuccess(`Successfully bought ${tradeQuantity} shares!`);
      } else {
        await api.sellStock({
          stockId: selectedStockId,
          quantity: tradeQuantity,
          notes: tradeNotes || undefined,
        });
        setTradeSuccess(`Successfully sold ${tradeQuantity} shares!`);
      }

      await loadPortfolioData();
      setTimeout(() => {
        setIsModalOpen(false);
      }, 1200);
    } catch (err: any) {
      setTradeError(err.message || 'Trade execution failed.');
    } finally {
      setTradeLoading(false);
    }
  };

  const handleAddFundsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(fundAmount) || fundAmount < 100 || fundAmount > 10000000) {
      setFundError('Enter a valid virtual amount between ₹100 and ₹1,00,00,000.');
      return;
    }

    setFundLoading(true);
    setFundError('');
    setFundSuccess('');
    try {
      await api.addVirtualFunds({
        amount: fundAmount,
        notes: fundNotes || undefined,
      });
      setFundSuccess(`Added ₹${fundAmount.toLocaleString('en-IN')} in virtual paper-trading funds!`);
      await loadPortfolioData();
      setTimeout(() => {
        setIsFundsModalOpen(false);
        setFundSuccess('');
        setFundNotes('');
      }, 900);
    } catch (err: any) {
      setFundError(err.message || 'Failed to add virtual funds.');
    } finally {
      setFundLoading(false);
    }
  };

  const selectedStockObj = allStocks.find((s) => s.id === selectedStockId) || holdings.find((h) => h.stockId === selectedStockId)?.stock;
  const holdingForSelected = holdings.find((h) => h.stockId === selectedStockId);
  const estimatedTotal = selectedStockObj ? Math.round(selectedStockObj.currentPrice * tradeQuantity * 100) / 100 : 0;

  return (
    <DashboardLayout>
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 p-6 rounded-2xl border border-gray-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-brand-600/20 text-brand-400 rounded-lg">
              <Briefcase className="w-6 h-6" />
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">Virtual Portfolio Simulator</h1>
          </div>
          <p className="text-gray-400 text-sm mt-1">
            Test investment strategies risk-free with virtual capital in Indian equity markets (NSE/BSE).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => {
              setFundAmount(50000);
              setFundNotes('');
              setFundError('');
              setFundSuccess('');
              setIsFundsModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium text-sm transition-all shadow-lg shadow-brand-900/30"
          >
            <Wallet className="w-4 h-4" />
            <span>Add Virtual Funds</span>
          </button>
          <button
            onClick={() => openTradeModal('BUY')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm transition-all shadow-lg shadow-emerald-900/30"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Buy Stock</span>
          </button>
          <button
            onClick={() => openTradeModal('SELL')}
            disabled={holdings.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:hover:bg-rose-600 text-white font-medium text-sm transition-all shadow-lg shadow-rose-900/30"
          >
            <MinusCircle className="w-4 h-4" />
            <span>Sell Stock</span>
          </button>
          <button
            onClick={loadPortfolioData}
            className="p-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-gray-700 text-gray-300 transition-colors"
            title="Refresh Portfolio"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Educational Zero-cost & Simulation Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs leading-relaxed">
        <AlertCircle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-200">Simulation Only:</span> All virtual cash balances (₹10,00,000 initial virtual allocation), stock holdings, and executions are strictly paper-traded simulations for research and education. No actual orders are routed to brokers or financial exchanges.
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Net Worth */}
        <div className="p-5 rounded-xl bg-navy-900/90 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium uppercase tracking-wider mb-2">
            <span>Total Net Worth</span>
            <PieChart className="w-4 h-4 text-brand-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            ₹{summary ? summary.netWorth.toLocaleString('en-IN') : '10,00,000'}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Cash: ₹{summary ? summary.cashBalance.toLocaleString('en-IN') : '10,00,000'}
          </div>
        </div>

        {/* Invested Amount */}
        <div className="p-5 rounded-xl bg-navy-900/90 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium uppercase tracking-wider mb-2">
            <span>Invested Capital</span>
            <Briefcase className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            ₹{summary ? summary.totalInvested.toLocaleString('en-IN') : '0'}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Current Value: ₹{summary ? summary.currentValue.toLocaleString('en-IN') : '0'}
          </div>
        </div>

        {/* Unrealized P&L */}
        <div className="p-5 rounded-xl bg-navy-900/90 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium uppercase tracking-wider mb-2">
            <span>Unrealized P&L</span>
            {summary && summary.totalPnl >= 0 ? (
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            ) : (
              <TrendingDown className="w-4 h-4 text-rose-400" />
            )}
          </div>
          <div
            className={`text-2xl font-bold ${
              summary && summary.totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {summary && summary.totalPnl >= 0 ? '+' : ''}₹{summary ? summary.totalPnl.toLocaleString('en-IN') : '0'}
          </div>
          <div
            className={`text-xs font-medium mt-1 ${
              summary && summary.totalPnlPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {summary && summary.totalPnlPercent >= 0 ? '+' : ''}{summary?.totalPnlPercent || 0}% overall return
          </div>
        </div>

        {/* Realized P&L */}
        <div className="p-5 rounded-xl bg-navy-900/90 border border-gray-800 shadow-md">
          <div className="flex items-center justify-between text-gray-400 text-xs font-medium uppercase tracking-wider mb-2">
            <span>Realized Booked P&L</span>
            <DollarSign className="w-4 h-4 text-amber-400" />
          </div>
          <div
            className={`text-2xl font-bold ${
              summary && summary.realizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {summary && summary.realizedPnl >= 0 ? '+' : ''}₹{summary ? summary.realizedPnl.toLocaleString('en-IN') : '0'}
          </div>
          <div className="text-xs text-gray-400 mt-1">Booked from closed trades</div>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-gray-800 pb-2">
        <button
          onClick={() => setActiveTab('holdings')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
            activeTab === 'holdings'
              ? 'bg-brand-600/20 text-brand-400 border border-brand-500/30'
              : 'text-gray-400 hover:text-white hover:bg-navy-800/60'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Active Holdings ({holdings.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('transactions')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
            activeTab === 'transactions'
              ? 'bg-brand-600/20 text-brand-400 border border-brand-500/30'
              : 'text-gray-400 hover:text-white hover:bg-navy-800/60'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Transaction Ledger ({transactions.length})</span>
        </button>
      </div>

      {/* Tab 1: Active Holdings */}
      {activeTab === 'holdings' && (
        <div className="bg-navy-900 rounded-2xl border border-gray-800 overflow-hidden shadow-lg">
          {holdings.length === 0 ? (
            <div className="p-12 text-center">
              <Briefcase className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-white">No active holdings in portfolio</h3>
              <p className="text-gray-400 text-sm max-w-md mx-auto mt-1 mb-6">
                You have virtual capital ready to deploy. Click "Buy Stock" to place your first paper trade.
              </p>
              <button
                onClick={() => openTradeModal('BUY')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium text-sm transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Explore & Buy Stocks</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-navy-950/80 text-gray-400 text-xs uppercase tracking-wider border-b border-gray-800">
                  <tr>
                    <th className="px-6 py-4">Stock</th>
                    <th className="px-4 py-4 text-right">Shares</th>
                    <th className="px-4 py-4 text-right">Avg Price</th>
                    <th className="px-4 py-4 text-right">Current Price</th>
                    <th className="px-4 py-4 text-right">Current Value</th>
                    <th className="px-4 py-4 text-right">P&L (₹)</th>
                    <th className="px-4 py-4 text-right">P&L (%)</th>
                    <th className="px-6 py-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60">
                  {holdings.map((holding) => {
                    const isProfit = holding.pnl >= 0;
                    return (
                      <tr key={holding.id} className="hover:bg-navy-800/40 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-white">{holding.stock.symbol}</div>
                          <div className="text-xs text-gray-400">{holding.stock.companyName}</div>
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] bg-navy-800 text-gray-400 mt-1">
                            {holding.stock.sector}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-white">
                          {holding.quantity}
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-gray-300">
                          ₹{Number(holding.averageBuyPrice ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-white">
                          ₹{Number(holding.stock?.currentPrice ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-4 text-right font-mono font-medium text-white">
                          ₹{Number(holding.currentValue ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className={`px-4 py-4 text-right font-mono font-medium ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isProfit ? '+' : ''}₹{Number(holding.pnl ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className={`px-4 py-4 text-right font-mono font-semibold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isProfit ? '+' : ''}{holding.pnlPercent ?? 0}%
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => openTradeModal('BUY', holding.stockId)}
                              className="px-2.5 py-1 text-xs rounded-md bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/60 border border-emerald-800 transition-colors"
                            >
                              Buy
                            </button>
                            <button
                              onClick={() => openTradeModal('SELL', holding.stockId)}
                              className="px-2.5 py-1 text-xs rounded-md bg-rose-950/60 text-rose-300 hover:bg-rose-900/60 border border-rose-800 transition-colors"
                            >
                              Sell
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Transaction History */}
      {activeTab === 'transactions' && (
        <div className="bg-navy-900 rounded-2xl border border-gray-800 overflow-hidden shadow-lg">
          {transactions.length === 0 ? (
            <div className="p-12 text-center">
              <History className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-white">No transactions recorded yet</h3>
              <p className="text-gray-400 text-sm mt-1">
                Your buy and sell orders will be logged here with timestamps and realized P&L records.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-navy-950/80 text-gray-400 text-xs uppercase tracking-wider border-b border-gray-800">
                  <tr>
                    <th className="px-6 py-4">Date & Time</th>
                    <th className="px-4 py-4">Type</th>
                    <th className="px-4 py-4">Stock</th>
                    <th className="px-4 py-4 text-right">Shares</th>
                    <th className="px-4 py-4 text-right">Execution Price</th>
                    <th className="px-4 py-4 text-right">Total Outlay</th>
                    <th className="px-4 py-4 text-right">Realized P&L</th>
                    <th className="px-6 py-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60">
                  {transactions.map((tx) => {
                    const isDeposit = tx.type === 'DEPOSIT';
                    return (
                    <tr key={tx.id} className="hover:bg-navy-800/40 transition-colors">
                      <td className="px-6 py-4 text-xs text-gray-400">
                        {new Date(tx.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            isDeposit
                              ? 'bg-sky-950/70 text-sky-300 border border-sky-800'
                              : tx.type === 'BUY'
                              ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800'
                              : 'bg-rose-950/70 text-rose-300 border border-rose-800'
                          }`}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-semibold text-white">
                        {isDeposit ? (
                          <span className="text-sky-300">Virtual Cash</span>
                        ) : (
                          tx.stock?.symbol || 'N/A'
                        )}
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-white">
                        {isDeposit ? '—' : tx.quantity}
                      </td>
                      <td className="px-4 py-4 text-right font-mono text-gray-300">
                        {isDeposit
                          ? '—'
                          : `₹${Number(tx.price ?? tx.pricePerShare ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                      </td>
                      <td className={`px-4 py-4 text-right font-mono font-medium ${isDeposit ? 'text-sky-300' : 'text-white'}`}>
                        {isDeposit ? '+' : ''}₹{Number(tx.totalAmount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-4 text-right font-mono">
                        {!isDeposit && ((tx.realizedPnl !== null && tx.realizedPnl !== undefined) || (tx.realizedPnL !== null && tx.realizedPnL !== undefined)) ? (
                          (() => {
                            const pnl = Number(tx.realizedPnl ?? tx.realizedPnL ?? 0);
                            return (
                              <span className={pnl >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                                {pnl >= 0 ? '+' : ''}₹{pnl.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </span>
                            );
                          })()
                        ) : (
                          <span className="text-gray-500">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-400 max-w-xs truncate">
                        {tx.notes || '—'}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Trade Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-navy-900 border border-gray-700 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded text-xs font-bold ${
                    tradeType === 'BUY'
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                      : 'bg-rose-950/80 text-rose-300 border border-rose-800'
                  }`}
                >
                  {tradeType} ORDER
                </span>
                <h3 className="font-semibold text-white">Virtual Trade Simulator</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleExecuteTrade} className="p-5 space-y-4">
              {/* Order Type Toggle */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-navy-950 rounded-lg border border-gray-800">
                <button
                  type="button"
                  onClick={() => setTradeType('BUY')}
                  className={`py-2 text-xs font-bold rounded-md transition-all ${
                    tradeType === 'BUY'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  BUY
                </button>
                <button
                  type="button"
                  onClick={() => setTradeType('SELL')}
                  className={`py-2 text-xs font-bold rounded-md transition-all ${
                    tradeType === 'SELL'
                      ? 'bg-rose-600 text-white shadow-md'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  SELL
                </button>
              </div>

              {/* Stock Selector */}
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Select Stock</label>
                <select
                  value={selectedStockId}
                  onChange={(e) => setSelectedStockId(e.target.value)}
                  className="w-full bg-navy-950 border border-gray-700 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-brand-500"
                >
                  {tradeType === 'SELL' ? (
                    holdings.length > 0 ? (
                      holdings.map((h) => (
                        <option key={h.stockId} value={h.stockId}>
                          {h.stock.symbol} — {h.stock.companyName} (Owned: {h.quantity} shares)
                        </option>
                      ))
                    ) : (
                      <option disabled>No holdings to sell</option>
                    )
                  ) : (
                    allStocks.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.symbol} — {s.companyName} (₹{s.currentPrice})
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Available Context */}
              {selectedStockObj && (
                <div className="p-3 rounded-lg bg-navy-950/80 border border-gray-800 text-xs space-y-1">
                  <div className="flex justify-between text-gray-400">
                    <span>Current Price:</span>
                    <span className="font-mono font-medium text-white">
                      ₹{selectedStockObj.currentPrice.toLocaleString('en-IN')}
                    </span>
                  </div>
                  {tradeType === 'BUY' && (
                    <div className="flex justify-between text-gray-400">
                      <span>Available Virtual Cash:</span>
                      <span className="font-mono text-emerald-400">
                        ₹{summary ? summary.cashBalance.toLocaleString('en-IN') : '10,00,000'}
                      </span>
                    </div>
                  )}
                  {tradeType === 'SELL' && (
                    <div className="flex justify-between text-gray-400">
                      <span>Shares Owned:</span>
                      <span className="font-mono text-white">
                        {holdingForSelected ? holdingForSelected.quantity : 0} shares
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Quantity */}
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Quantity (Shares)</label>
                <input
                  type="number"
                  min="1"
                  max={tradeType === 'SELL' ? holdingForSelected?.quantity || 1 : 10000}
                  value={tradeQuantity}
                  onChange={(e) => setTradeQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full bg-navy-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500 font-mono"
                />
              </div>

              {/* Estimated Total */}
              <div className="p-3 rounded-lg bg-navy-800/60 border border-gray-700/80 flex items-center justify-between text-sm">
                <span className="text-gray-300 font-medium">Estimated Total:</span>
                <span className="text-base font-bold text-white font-mono">
                  ₹{estimatedTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>

              {/* Optional Notes */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Trade Notes (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Swing trade test, breakout retest"
                  value={tradeNotes}
                  onChange={(e) => setTradeNotes(e.target.value)}
                  className="w-full bg-navy-950 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              {/* Error & Success Messages */}
              {tradeError && (
                <div className="p-3 rounded-lg bg-red-950/60 border border-red-800 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{tradeError}</span>
                </div>
              )}
              {tradeSuccess && (
                <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{tradeSuccess}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={
                  tradeLoading ||
                  (tradeType === 'SELL' && (!holdingForSelected || holdingForSelected.quantity < tradeQuantity))
                }
                className={`w-full py-2.5 rounded-xl font-semibold text-sm transition-all shadow-lg ${
                  tradeType === 'BUY'
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/30'
                    : 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/30'
                } disabled:opacity-50`}
              >
                {tradeLoading ? 'Executing Order...' : `Confirm ${tradeType} Order`}
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Add Virtual Funds Modal */}
      {isFundsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-navy-900 border border-gray-700 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-5 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-brand-600/20 text-brand-400">
                  <Wallet className="w-4 h-4" />
                </span>
                <span className="font-semibold text-white">Add Virtual Funds</span>
              </div>
              <button
                onClick={() => setIsFundsModalOpen(false)}
                className="text-gray-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddFundsSubmit} className="p-6 space-y-4">
              <div className="p-3 rounded-lg bg-sky-950/40 border border-sky-800/60 text-xs text-sky-200">
                <strong>Paper Trading Only:</strong> These funds are 100% virtual and carry zero real-money value.
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-gray-300">Quick Preset Amounts</label>
                <div className="grid grid-cols-2 gap-3">
                  {[50000, 100000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFundAmount(preset)}
                      className={`py-2.5 px-3 rounded-xl font-mono text-sm font-semibold border transition-all ${
                        fundAmount === preset
                          ? 'bg-brand-600/25 border-brand-500 text-brand-300'
                          : 'bg-navy-950 border-gray-700 text-gray-300 hover:border-gray-600'
                      }`}
                    >
                      +₹{preset.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">
                  Custom Virtual Amount (₹)
                </label>
                <input
                  type="number"
                  min={100}
                  max={10000000}
                  step={100}
                  value={fundAmount}
                  onChange={(e) => setFundAmount(Math.max(0, Number(e.target.value)))}
                  className="w-full bg-navy-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500 font-mono"
                />
                <p className="text-[11px] text-gray-500 mt-1">Allowed range: ₹100 – ₹1,00,00,000</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Note (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Monthly paper-trading practice capital"
                  value={fundNotes}
                  onChange={(e) => setFundNotes(e.target.value)}
                  className="w-full bg-navy-950 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div className="p-3 rounded-lg bg-navy-950 border border-gray-800 flex items-center justify-between text-xs">
                <span className="text-gray-400">New Projected Cash Balance:</span>
                <span className="font-mono font-bold text-emerald-400">
                  ₹{((summary?.cashBalance ?? 0) + (fundAmount || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>

              {fundError && (
                <div className="p-3 rounded-lg bg-red-950/60 border border-red-800 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{fundError}</span>
                </div>
              )}
              {fundSuccess && (
                <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{fundSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={fundLoading}
                className="w-full py-2.5 rounded-xl font-semibold text-sm bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-900/30 transition-all disabled:opacity-50"
              >
                {fundLoading ? 'Adding Virtual Funds...' : `Add ₹${(fundAmount || 0).toLocaleString('en-IN')} Virtual Funds`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
    </DashboardLayout>
  );
}
