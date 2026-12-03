'use client';

import React, { useState, useEffect } from 'react';
import {
  Bell,
  BellRing,
  PlusCircle,
  Trash2,
  CheckCircle2,
  Clock,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  Play,
  MailCheck,
} from 'lucide-react';
import { api } from '../../lib/api';
import { getSocket } from '../../lib/socket';
import { DashboardLayout } from '../../components/layout/DashboardLayout';

interface StockAlert {
  id: string;
  stockId: string;
  targetPrice: number;
  condition: 'ABOVE' | 'BELOW';
  status: 'ACTIVE' | 'TRIGGERED' | 'DISABLED';
  createdAt: string;
  triggeredAt: string | null;
  stock: {
    symbol: string;
    companyName: string;
    currentPrice: number;
    exchange: string;
  };
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'PRICE_ALERT' | 'PORTFOLIO' | 'MARKET_NEWS' | 'SYSTEM';
  isRead: boolean;
  createdAt: string;
}

export default function AlertsPage() {
  const [activeTab, setActiveTab] = useState<'alerts' | 'notifications'>('alerts');
  const [alerts, setAlerts] = useState<StockAlert[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [stocks, setStocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Alert Form State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedStockId, setSelectedStockId] = useState('');
  const [condition, setCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [targetPrice, setTargetPrice] = useState<number>(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<string | null>(null);

  useEffect(() => {
    loadAllData();

    // Listen to real-time notification pushes
    const socket = getSocket();
    if (socket) {
      socket.on('notification', (newNotif: NotificationItem) => {
        setNotifications((prev) => [newNotif, ...prev]);
        loadAlerts();
      });
    }

    return () => {
      if (socket) {
        socket.off('notification');
      }
    };
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    await Promise.all([loadAlerts(), loadNotifications(), loadStocks()]);
    setLoading(false);
  };

  const loadAlerts = async () => {
    try {
      const data = await api.getAlerts();
      if (Array.isArray(data)) {
        setAlerts(data);
      }
    } catch (err) {
      console.error('Failed to load alerts:', err);
    }
  };

  const loadNotifications = async () => {
    try {
      const data = await api.getNotifications();
      const notifList = (data as any)?.notifications || (Array.isArray(data) ? data : []);
      setNotifications(notifList);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  const loadStocks = async () => {
    try {
      const res = await api.getStocks({ limit: 50 });
      const stockList = res?.stocks || res?.data;
      if (Array.isArray(stockList)) {
        setStocks(stockList);
        if (stockList.length > 0 && !selectedStockId) {
          setSelectedStockId(stockList[0].id);
          setTargetPrice(Math.round(stockList[0].currentPrice * 1.05 * 100) / 100);
        }
      }
    } catch {
      // Ignore
    }
  };

  const handleStockSelect = (stockId: string) => {
    setSelectedStockId(stockId);
    const s = stocks.find((item) => item.id === stockId);
    if (s) {
      setTargetPrice(Math.round(s.currentPrice * (condition === 'ABOVE' ? 1.05 : 0.95) * 100) / 100);
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedStockId) {
      setFormError('Please select a stock.');
      return;
    }
    if (!targetPrice || targetPrice <= 0) {
      setFormError('Please enter a valid target price greater than 0.');
      return;
    }

    try {
      await api.createAlert({
        stockId: selectedStockId,
        targetPrice,
        condition,
      });
      setIsCreateOpen(false);
      await loadAlerts();
    } catch (err: any) {
      setFormError(err.message || 'Failed to create alert.');
    }
  };

  const handleToggleAlert = async (alertId: string) => {
    try {
      await api.toggleAlert(alertId);
      await loadAlerts();
    } catch (err) {
      console.error('Failed to toggle alert:', err);
    }
  };

  const handleDeleteAlert = async (alertId: string) => {
    try {
      await api.deleteAlert(alertId);
      await loadAlerts();
    } catch (err) {
      console.error('Failed to delete alert:', err);
    }
  };

  const handleEvaluateAlerts = async () => {
    setEvaluating(true);
    setEvalResult(null);
    try {
      const res = await api.evaluateAlerts();
      setEvalResult(`Checked ${res?.checked || 0} active alerts (${res?.triggered || 0} triggered).`);
      await Promise.all([loadAlerts(), loadNotifications()]);
    } catch (err: any) {
      setEvalResult(`Evaluation error: ${err.message}`);
    } finally {
      setEvaluating(false);
      setTimeout(() => setEvalResult(null), 4000);
    }
  };

  const handleMarkNotification = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
    } catch (err) {
      console.error('Failed to mark notification read:', err);
    }
  };

  const handleMarkAllNotifications = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Failed to mark all read:', err);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <DashboardLayout>
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 p-6 rounded-2xl border border-gray-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-brand-600/20 text-brand-400 rounded-lg">
              <BellRing className="w-6 h-6" />
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">Alerts & Notifications Hub</h1>
          </div>
          <p className="text-gray-400 text-sm mt-1">
            Automated threshold evaluation powered by BullMQ background jobs and real-time WebSockets.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium text-sm transition-all shadow-lg shadow-brand-900/30"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Alert</span>
          </button>
          <button
            onClick={handleEvaluateAlerts}
            disabled={evaluating}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-gray-700 text-gray-200 font-medium text-sm transition-all disabled:opacity-50"
            title="Trigger BullMQ Alert Evaluation"
          >
            <Play className={`w-4 h-4 text-emerald-400 ${evaluating ? 'animate-spin' : ''}`} />
            <span>{evaluating ? 'Evaluating...' : 'Evaluate Now'}</span>
          </button>
          <button
            onClick={loadAllData}
            className="p-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-gray-700 text-gray-300 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Evaluation Result Toast */}
      {evalResult && (
        <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{evalResult}</span>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="flex items-center justify-between border-b border-gray-800 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('alerts')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'alerts'
                ? 'bg-brand-600/20 text-brand-400 border border-brand-500/30'
                : 'text-gray-400 hover:text-white hover:bg-navy-800/60'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Price Alerts ({alerts.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeTab === 'notifications'
                ? 'bg-brand-600/20 text-brand-400 border border-brand-500/30'
                : 'text-gray-400 hover:text-white hover:bg-navy-800/60'
            }`}
          >
            <MailCheck className="w-4 h-4" />
            <span>Notifications ({notifications.length})</span>
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-red-500 text-white font-bold">
                {unreadCount} new
              </span>
            )}
          </button>
        </div>

        {activeTab === 'notifications' && notifications.length > 0 && (
          <button
            onClick={handleMarkAllNotifications}
            className="text-xs text-brand-400 hover:text-brand-300 font-medium transition-colors"
          >
            Mark all read
          </button>
        )}
      </div>

      {/* Tab 1: Price Alerts List */}
      {activeTab === 'alerts' && (
        <div className="bg-navy-900 rounded-2xl border border-gray-800 overflow-hidden shadow-lg">
          {alerts.length === 0 ? (
            <div className="p-12 text-center">
              <BellRing className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-white">No active price alerts</h3>
              <p className="text-gray-400 text-sm max-w-md mx-auto mt-1 mb-6">
                Set price alerts on your favourite Indian stocks to be notified when targets cross.
              </p>
              <button
                onClick={() => setIsCreateOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium text-sm transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create First Alert</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-navy-950/80 text-gray-400 text-xs uppercase tracking-wider border-b border-gray-800">
                  <tr>
                    <th className="px-6 py-4">Stock</th>
                    <th className="px-4 py-4">Condition</th>
                    <th className="px-4 py-4 text-right">Target Price</th>
                    <th className="px-4 py-4 text-right">Current Price</th>
                    <th className="px-4 py-4 text-center">Status</th>
                    <th className="px-6 py-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60">
                  {alerts.map((alert) => {
                    const isMet =
                      alert.condition === 'ABOVE'
                        ? alert.stock.currentPrice >= alert.targetPrice
                        : alert.stock.currentPrice <= alert.targetPrice;

                    return (
                      <tr key={alert.id} className="hover:bg-navy-800/40 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-white">{alert.stock.symbol}</div>
                          <div className="text-xs text-gray-400">{alert.stock.companyName}</div>
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold ${
                              alert.condition === 'ABOVE'
                                ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800'
                                : 'bg-rose-950/70 text-rose-300 border border-rose-800'
                            }`}
                          >
                            {alert.condition === 'ABOVE' ? (
                              <TrendingUp className="w-3 h-3" />
                            ) : (
                              <TrendingDown className="w-3 h-3" />
                            )}
                            Crosses {alert.condition}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right font-mono font-medium text-white">
                          ₹{alert.targetPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-gray-300">
                          ₹{alert.stock.currentPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                              alert.status === 'ACTIVE'
                                ? 'bg-sky-950/70 border-sky-800 text-sky-300'
                                : alert.status === 'TRIGGERED'
                                ? 'bg-amber-950/70 border-amber-800 text-amber-300'
                                : 'bg-gray-800 border-gray-700 text-gray-400'
                            }`}
                          >
                            {alert.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-3">
                            <button
                              onClick={() => handleToggleAlert(alert.id)}
                              className="text-gray-400 hover:text-white transition-colors"
                              title={alert.status === 'ACTIVE' ? 'Disable alert' : 'Enable alert'}
                            >
                              {alert.status === 'ACTIVE' ? (
                                <ToggleRight className="w-6 h-6 text-brand-400" />
                              ) : (
                                <ToggleLeft className="w-6 h-6 text-gray-500" />
                              )}
                            </button>
                            <button
                              onClick={() => handleDeleteAlert(alert.id)}
                              className="text-gray-500 hover:text-rose-400 transition-colors"
                              title="Delete alert"
                            >
                              <Trash2 className="w-4 h-4" />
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

      {/* Tab 2: Notifications Center */}
      {activeTab === 'notifications' && (
        <div className="bg-navy-900 rounded-2xl border border-gray-800 overflow-hidden shadow-lg">
          {notifications.length === 0 ? (
            <div className="p-12 text-center">
              <MailCheck className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-white">No notifications yet</h3>
              <p className="text-gray-400 text-sm mt-1">
                You will be notified when your price alerts trigger or portfolio transactions take place.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-800">
              {notifications.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 flex items-start justify-between gap-4 transition-colors ${
                    item.isRead ? 'bg-navy-900/60' : 'bg-brand-950/20 border-l-4 border-l-brand-500'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-xl mt-0.5 ${
                        item.type === 'PRICE_ALERT'
                          ? 'bg-amber-950/60 text-amber-400 border border-amber-800/80'
                          : 'bg-brand-950/60 text-brand-400 border border-brand-800/80'
                      }`}
                    >
                      <Bell className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                        {!item.isRead && (
                          <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse" />
                        )}
                      </div>
                      <p className="text-xs text-gray-300 mt-1 leading-relaxed">{item.message}</p>
                      <div className="flex items-center gap-1.5 text-[11px] text-gray-500 mt-2">
                        <Clock className="w-3 h-3" />
                        <span>
                          {new Date(item.createdAt).toLocaleString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {!item.isRead && (
                    <button
                      onClick={() => handleMarkNotification(item.id)}
                      className="px-3 py-1 rounded text-xs bg-navy-800 hover:bg-navy-700 text-gray-300 border border-gray-700 shrink-0 transition-colors"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Alert Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-navy-900 border border-gray-700 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-5 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <BellRing className="w-5 h-5 text-brand-400" />
                <h3 className="font-semibold text-white">Create Stock Price Alert</h3>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAlert} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Select Stock</label>
                <select
                  value={selectedStockId}
                  onChange={(e) => handleStockSelect(e.target.value)}
                  className="w-full bg-navy-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                >
                  {stocks.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.symbol} — {s.companyName} (₹{s.currentPrice})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Alert Condition</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCondition('ABOVE')}
                    className={`py-2 text-xs font-semibold rounded-lg border transition-all ${
                      condition === 'ABOVE'
                        ? 'bg-emerald-950/80 border-emerald-600 text-emerald-300'
                        : 'bg-navy-950 border-gray-800 text-gray-400'
                    }`}
                  >
                    Price Crosses Above
                  </button>
                  <button
                    type="button"
                    onClick={() => setCondition('BELOW')}
                    className={`py-2 text-xs font-semibold rounded-lg border transition-all ${
                      condition === 'BELOW'
                        ? 'bg-rose-950/80 border-rose-600 text-rose-300'
                        : 'bg-navy-950 border-gray-800 text-gray-400'
                    }`}
                  >
                    Price Drops Below
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">
                  Target Price (₹)
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(parseFloat(e.target.value) || 0)}
                  className="w-full bg-navy-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500 font-mono"
                />
              </div>

              {formError && (
                <div className="p-3 rounded-lg bg-red-950/60 border border-red-800 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl font-semibold text-sm bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-900/30 transition-all"
              >
                Set Price Alert
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
    </DashboardLayout>
  );
}
