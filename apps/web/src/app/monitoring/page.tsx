'use client';

import React, { useEffect, useState } from 'react';
import { Activity, Cpu, Database, AlertTriangle, CheckCircle2, RefreshCw, Layers } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { api } from '../../lib/api';

export default function MonitoringDashboardPage() {
  const [health, setHealth] = useState<any | null>(null);
  const [experiments, setExperiments] = useState<any | null>(null);
  const [driftReports, setDriftReports] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [checkingDrift, setCheckingDrift] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [h, exp, dr] = await Promise.all([
        api.getDetailedHealth().catch(() => null),
        api.getAiExperiments().catch(() => null),
        api.getDriftReports(15).catch(() => []),
      ]);
      setHealth(h);
      setExperiments(exp);
      setDriftReports(Array.isArray(dr) ? dr : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load monitoring data.');
    } finally {
      setLoading(false);
    }
  };

  const handleRunDriftCheck = async () => {
    setCheckingDrift(true);
    try {
      await api.triggerDriftCheck('XGBoost Regressor');
      const dr = await api.getDriftReports(15);
      setDriftReports(Array.isArray(dr) ? dr : []);
    } catch (err: any) {
      setError(err.message || 'Drift check failed.');
    } finally {
      setCheckingDrift(false);
    }
  };

  const statusBadge = (status: string) => {
    if (status === 'NORMAL' || status === 'HEALTHY' || status === 'ONLINE' || status === 'connected') {
      return 'bg-emerald-950/70 text-emerald-300 border-emerald-700';
    }
    if (status === 'DRIFT_DETECTED' || status === 'DEGRADED' || status === 'disconnected' || status === 'offline') {
      return 'bg-rose-950/70 text-rose-300 border-rose-700';
    }
    if (status === 'INSUFFICIENT_DATA') {
      return 'bg-gray-800 text-gray-300 border-gray-600';
    }
    return 'bg-amber-950/70 text-amber-300 border-amber-700';
  };

  const latestDrift = driftReports[0];

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-navy-900 border border-gray-800 p-6 rounded-2xl">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400">
                <Activity className="w-6 h-6" />
              </span>
              <h1 className="text-2xl font-bold text-white">MLOps, Drift Monitoring & System Health</h1>
            </div>
            <p className="text-sm text-gray-400 mt-1">
              MLflow model tracking, input feature drift vs performance degradation, BullMQ queue telemetry, and structured logs.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRunDriftCheck}
              disabled={checkingDrift}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-medium disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${checkingDrift ? 'animate-spin' : ''}`} />
              <span>{checkingDrift ? 'Checking Drift...' : 'Run Drift Check'}</span>
            </button>
            <button
              onClick={loadAll}
              className="px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-gray-700 text-gray-200 text-sm font-medium"
            >
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-200 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-gray-400 bg-navy-900 rounded-2xl border border-gray-800">
            Loading observability telemetry & MLflow registry...
          </div>
        ) : (
          <>
            {/* Application Service Health */}
            {health && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-navy-900 border border-gray-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span className="flex items-center gap-1.5"><Database className="w-4 h-4 text-brand-400" /> PostgreSQL</span>
                    <span className={`px-2 py-0.5 rounded-full border text-[11px] ${statusBadge(health.database?.status)}`}>
                      {health.database?.status}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-white">{health.database?.currentDatabase}</div>
                  <div className="text-xs text-gray-500">Latency: {health.database?.latencyMs} ms</div>
                </div>

                <div className="p-5 rounded-2xl bg-navy-900 border border-gray-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span className="flex items-center gap-1.5"><Layers className="w-4 h-4 text-emerald-400" /> Redis & BullMQ</span>
                    <span className={`px-2 py-0.5 rounded-full border text-[11px] ${statusBadge(health.redisAndQueue?.status)}`}>
                      {health.redisAndQueue?.status}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-white">
                    Completed Jobs: {health.redisAndQueue?.jobCounts?.completed ?? 0}
                  </div>
                  <div className="text-xs text-gray-500">Failed: {health.redisAndQueue?.jobCounts?.failed ?? 0}</div>
                </div>

                <div className="p-5 rounded-2xl bg-navy-900 border border-gray-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span className="flex items-center gap-1.5"><Cpu className="w-4 h-4 text-indigo-400" /> Python AI Service</span>
                    <span className={`px-2 py-0.5 rounded-full border text-[11px] ${statusBadge(health.aiMicroservice?.status === 'healthy' ? 'HEALTHY' : 'offline')}`}>
                      {health.aiMicroservice?.status || 'offline'}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-white">
                    Python {health.aiMicroservice?.python_version || '3.12'}
                  </div>
                  <div className="text-xs text-gray-500">Latency: {health.aiMicroservice?.latencyMs} ms</div>
                </div>

                <div className="p-5 rounded-2xl bg-navy-900 border border-gray-800 space-y-2">
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>API Requests</span>
                    <span className="text-brand-300 font-mono">{health.uptimeSeconds}s up</span>
                  </div>
                  <div className="text-lg font-bold text-white">
                    {health.httpObservability?.totalRequests ?? 0} <span className="text-xs text-gray-400 font-normal">reqs</span>
                  </div>
                  <div className="text-xs text-gray-500">
                    Errors: {health.httpObservability?.totalErrors ?? 0} • Avg {health.httpObservability?.avgLatencyMs ?? 0} ms
                  </div>
                </div>
              </div>
            )}

            {/* Drift Monitoring Card */}
            <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-white">Model Drift & Performance Status</h2>
                {latestDrift && (
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusBadge(latestDrift.dataDriftStatus)}`}>
                      Data Drift: {latestDrift.dataDriftStatus}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusBadge(latestDrift.performanceStatus)}`}>
                      Performance: {latestDrift.performanceStatus}
                    </span>
                  </div>
                )}
              </div>

              {latestDrift ? (
                <>
                  <p className="text-sm text-gray-300 bg-navy-950 p-4 rounded-xl border border-gray-800">
                    {latestDrift.summary}
                  </p>
                  {latestDrift.featureDriftDetails && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {Object.entries(latestDrift.featureDriftDetails).map(([feat, info]: [string, any]) => (
                        <div key={feat} className="p-3 rounded-xl bg-navy-950 border border-gray-800 text-xs">
                          <div className="flex justify-between font-semibold text-white">
                            <span>{feat}</span>
                            <span className={info.status === 'STABLE' ? 'text-emerald-400' : 'text-amber-300'}>
                              {info.status}
                            </span>
                          </div>
                          <div className="text-gray-400 mt-1">PSI: {info.psi} | KS p: {info.ks_p_value}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="p-6 text-sm text-gray-400 bg-navy-950 rounded-xl border border-gray-800">
                  No drift checks executed yet. Click &quot;Run Drift Check&quot; to inspect PSI/KS feature distributions.
                </div>
              )}
            </div>

            {/* MLflow Experiments Table */}
            <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">MLflow Model Experiments & Active Versions</h2>
                <span className="text-xs text-gray-400 font-mono">
                  Experiment: {experiments?.experiment_name || 'StockSense_AI_Level4'}
                </span>
              </div>

              {experiments?.runs && experiments.runs.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs text-gray-400 uppercase border-b border-gray-800">
                      <tr>
                        <th className="py-3 pr-4">Model</th>
                        <th className="py-3 px-4">MLflow Run ID</th>
                        <th className="py-3 px-4 text-right">MAE</th>
                        <th className="py-3 px-4 text-right">RMSE</th>
                        <th className="py-3 px-4 text-right">R²</th>
                        <th className="py-3 px-4 text-right">Dir Acc %</th>
                        <th className="py-3 pl-4 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/60">
                      {experiments.runs.map((run: any) => (
                        <tr key={run.id}>
                          <td className="py-3 pr-4 font-semibold text-white">{run.model?.name}</td>
                          <td className="py-3 px-4 font-mono text-xs text-gray-400">{run.mlflowRunId.slice(0, 12)}...</td>
                          <td className="py-3 px-4 text-right font-mono text-gray-200">{run.metricsSnapshot?.mae}</td>
                          <td className="py-3 px-4 text-right font-mono text-gray-200">{run.metricsSnapshot?.rmse}</td>
                          <td className="py-3 px-4 text-right font-mono text-emerald-300">{run.metricsSnapshot?.r2}</td>
                          <td className="py-3 px-4 text-right font-mono text-brand-300">
                            {run.metricsSnapshot?.directional_accuracy}%
                          </td>
                          <td className="py-3 pl-4 text-center">
                            {run.isActiveProduction ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-emerald-950 text-emerald-300 border border-emerald-700">
                                <CheckCircle2 className="w-3 h-3" /> Active
                              </span>
                            ) : (
                              <span className="text-xs text-gray-500">Tracked</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-gray-400">No MLflow experiment runs recorded yet.</p>
              )}
            </div>

            {/* Sanitized Error Log Viewer */}
            <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 space-y-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Recent Structured API Error Logs (Sanitized)
              </h2>
              {health?.httpObservability?.recentErrors?.length > 0 ? (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {health.httpObservability.recentErrors.map((err: any, i: number) => (
                    <div key={i} className="p-2.5 rounded-lg bg-navy-950 border border-gray-800 font-mono text-xs text-gray-300 flex justify-between">
                      <span>[{err.statusCode}] {err.method} {err.path}</span>
                      <span className="text-gray-500">{err.latencyMs}ms • {new Date(err.timestamp).toLocaleTimeString()}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500">Zero API errors recorded in this session.</p>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
