'use client';

import React, { useState, useEffect } from 'react';
import {
  Brain,
  TrendingUp,
  TrendingDown,
  Sparkles,
  BarChart2,
  ShieldAlert,
  Info,
  RefreshCw,
  Play,
  Cpu,
  Layers,
  CheckCircle2,
  Database,
  ArrowRight,
} from 'lucide-react';
import { api } from '../../lib/api';
import { DashboardLayout } from '../../components/layout/DashboardLayout';

const MODELS = [
  { name: 'XGBoost Regressor', desc: 'Gradient boosted trees with L2 regularization' },
  { name: 'Random Forest Regressor', desc: 'Bootstrap aggregated ensemble of 100 decision trees' },
  { name: 'Linear Regression Baseline', desc: 'Ordinary least squares linear baseline model' },
];

export default function AiPredictionsPage() {
  const [stocks, setStocks] = useState<any[]>([]);
  const [selectedStockId, setSelectedStockId] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('XGBoost Regressor');
  const [loading, setLoading] = useState<boolean>(true);
  const [predicting, setPredicting] = useState<boolean>(false);
  const [prediction, setPrediction] = useState<any | null>(null);
  const [recommendation, setRecommendation] = useState<any | null>(null);
  const [shapData, setShapData] = useState<any | null>(null);
  const [registeredModels, setRegisteredModels] = useState<any[]>([]);
  const [training, setTraining] = useState<boolean>(false);
  const [trainStatus, setTrainStatus] = useState<string | null>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const stockRes = await api.getStocks({ limit: 50 });
      const stockList = stockRes?.stocks || stockRes?.data || [];
      setStocks(stockList);

      if (stockList.length > 0) {
        const defaultId = stockList[0].id;
        setSelectedStockId(defaultId);
        await runAnalysis(defaultId, selectedModel);
      }

      // Load registered models
      const models = await api.getRegisteredMlModels().catch(() => []);
      if (Array.isArray(models)) {
        setRegisteredModels(models);
      }
    } catch (err) {
      console.error('Failed to load initial data:', err);
    } finally {
      setLoading(false);
    }
  };

  const runAnalysis = async (stockId: string, modelName: string) => {
    setPredicting(true);
    try {
      const [predRes, recRes, shapRes] = await Promise.all([
        api.getStockPrediction(stockId, modelName).catch(() => null),
        api.getAiRecommendation(stockId).catch(() => null),
        api.getShapExplanation(stockId, modelName).catch(() => null),
      ]);

      setPrediction(predRes);
      setRecommendation(recRes);
      setShapData(shapRes);
    } catch (err) {
      console.error('Error running AI inference:', err);
    } finally {
      setPredicting(false);
    }
  };

  const handleStockChange = (newStockId: string) => {
    setSelectedStockId(newStockId);
    runAnalysis(newStockId, selectedModel);
  };

  const handleModelChange = (newModel: string) => {
    setSelectedModel(newModel);
    if (selectedStockId) {
      runAnalysis(selectedStockId, newModel);
    }
  };

  const handleTrainModels = async () => {
    setTraining(true);
    setTrainStatus('Training models on historical candles...');
    try {
      const res = await api.triggerModelTraining();
      setTrainStatus(`Training Complete! ${res?.models_trained?.join(', ')} updated.`);
      const models = await api.getRegisteredMlModels().catch(() => []);
      setRegisteredModels(models);
      if (selectedStockId) {
        await runAnalysis(selectedStockId, selectedModel);
      }
    } catch (err: any) {
      setTrainStatus(`Training error: ${err.message || 'Check FastAPI connection'}`);
    } finally {
      setTraining(false);
      setTimeout(() => setTrainStatus(null), 5000);
    }
  };

  const selectedStock = stocks.find((s) => s.id === selectedStockId);
  const isUp = prediction?.predicted_return_pct >= 0;

  return (
    <DashboardLayout>
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-navy-900 via-indigo-950/40 to-navy-900 p-6 rounded-2xl border border-gray-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg">
              <Brain className="w-6 h-6" />
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">AI & Machine Learning Stock Predictor</h1>
          </div>
          <p className="text-gray-400 text-sm mt-1">
            Predictive time-series regression models, multi-factor recommendation synthesis, and SHAP explainability for Indian equities (NSE/BSE).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-950/60 border border-amber-800 text-amber-300">
            <Database className="w-3.5 h-3.5 text-amber-400" />
            <span>Sample Data (Level 3)</span>
          </span>
          <button
            onClick={handleTrainModels}
            disabled={training}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-sm transition-all shadow-lg shadow-indigo-900/30"
          >
            <Cpu className={`w-4 h-4 ${training ? 'animate-spin' : ''}`} />
            <span>{training ? 'Training...' : 'Retrain Models'}</span>
          </button>
        </div>
      </div>

      {/* Training Status Notification */}
      {trainStatus && (
        <div className="p-3.5 rounded-xl bg-indigo-950/60 border border-indigo-800 text-indigo-300 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>{trainStatus}</span>
        </div>
      )}

      {/* Control Panel: Stock and Model Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-navy-900 p-5 rounded-2xl border border-gray-800 shadow-md">
        <div>
          <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
            Select Indian Stock (NSE/BSE)
          </label>
          <select
            value={selectedStockId}
            onChange={(e) => handleStockChange(e.target.value)}
            className="w-full bg-navy-950 border border-gray-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 font-medium"
          >
            {stocks.map((s) => (
              <option key={s.id} value={s.id}>
                {s.symbol} — {s.companyName} (₹{s.currentPrice})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
            Select Predictive ML Algorithm
          </label>
          <select
            value={selectedModel}
            onChange={(e) => handleModelChange(e.target.value)}
            className="w-full bg-navy-950 border border-gray-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 font-medium"
          >
            {MODELS.map((m) => (
              <option key={m.name} value={m.name}>
                {m.name} ({m.desc})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Prediction & Multi-Factor Recommendation Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Next-Day Price Prediction Card */}
        <div className="lg:col-span-2 bg-navy-900 p-6 rounded-2xl border border-gray-800 shadow-lg relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-lg bg-indigo-950 text-indigo-400 border border-indigo-800">
                  <TrendingUp className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-bold text-lg text-white">Next-Day Price Projection</h3>
                  <p className="text-xs text-gray-400">Target Horizon: Next Trading Day</p>
                </div>
              </div>

              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  isUp
                    ? 'bg-emerald-950/80 border-emerald-700 text-emerald-300'
                    : 'bg-rose-950/80 border-rose-700 text-rose-300'
                }`}
              >
                {prediction?.direction || (isUp ? 'UP' : 'DOWN')}
              </span>
            </div>

            {predicting ? (
              <div className="h-44 flex items-center justify-center">
                <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin" />
              </div>
            ) : prediction ? (
              <div className="space-y-4">
                <div className="flex items-baseline gap-4">
                  <div>
                    <span className="text-xs text-gray-400 block mb-1">Current Price</span>
                    <span className="text-2xl font-bold font-mono text-gray-300">
                      ₹{prediction.current_price?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  <ArrowRight className="w-5 h-5 text-gray-600 mb-1" />

                  <div>
                    <span className="text-xs text-indigo-400 block mb-1 font-semibold">Predicted Close</span>
                    <span
                      className={`text-3xl font-extrabold font-mono ${
                        isUp ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      ₹{prediction.predicted_price?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="ml-auto text-right">
                    <span className="text-xs text-gray-400 block mb-1">Expected Return</span>
                    <span
                      className={`text-xl font-bold font-mono ${
                        isUp ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {prediction.predicted_return_pct >= 0 ? '+' : ''}
                      {prediction.predicted_return_pct}%
                    </span>
                  </div>
                </div>

                {/* 95% Confidence Interval */}
                {prediction.confidence_lower && prediction.confidence_upper && (
                  <div className="p-3 rounded-xl bg-navy-950/80 border border-gray-800 text-xs flex items-center justify-between">
                    <span className="text-gray-400">95% Confidence Interval:</span>
                    <span className="font-mono text-gray-200">
                      ₹{prediction.confidence_lower.toLocaleString('en-IN')} — ₹{prediction.confidence_upper.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}

                {/* Explanation */}
                <p className="text-xs text-gray-300 leading-relaxed bg-navy-950/40 p-3 rounded-xl border border-gray-800/80">
                  {prediction.explanation}
                </p>
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 text-xs">
                Prediction unavailable. Click "Retrain Models" to build baseline models.
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-gray-800/80 mt-4 flex items-center justify-between text-[11px] text-gray-500">
            <span>Model: {prediction?.model_name || selectedModel}</span>
            <span>Generated: {new Date().toLocaleTimeString()}</span>
            {/* <span>7:11:09 PM</span> */}
          </div>
        </div>

        {/* AI Research Recommendation Synthesis */}
        <div className="bg-navy-900 p-6 rounded-2xl border border-gray-800 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="p-2 rounded-lg bg-purple-950 text-purple-400 border border-purple-800">
                <Sparkles className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-bold text-lg text-white">AI Research Stance</h3>
                <p className="text-xs text-gray-400">Multi-Factor Synthesis</p>
              </div>
            </div>

            {recommendation ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span
                    className={`px-3.5 py-1.5 rounded-xl font-bold text-sm border tracking-wide ${
                      recommendation.classification === 'BULLISH'
                        ? 'bg-emerald-950/80 border-emerald-600 text-emerald-300'
                        : recommendation.classification === 'BEARISH'
                        ? 'bg-rose-950/80 border-rose-600 text-rose-300'
                        : 'bg-amber-950/80 border-amber-600 text-amber-300'
                    }`}
                  >
                    {recommendation.classification}
                  </span>

                  <div className="text-right">
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider block">Confidence</span>
                    <span className="text-sm font-bold font-mono text-white">
                      {Math.round(recommendation.confidence_score * 100)}%
                    </span>
                  </div>
                </div>

                {/* Risk Level */}
                <div className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-navy-950 border border-gray-800">
                  <span className="text-gray-400">Calculated Volatility Risk:</span>
                  <span
                    className={`font-semibold ${
                      recommendation.risk_level === 'HIGH'
                        ? 'text-rose-400'
                        : recommendation.risk_level === 'LOW'
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {recommendation.risk_level}
                  </span>
                </div>

                {/* Factor Breakdown */}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-gray-400">
                    <span>Technical Factor (RSI / MA):</span>
                    <span className="font-mono text-white">
                      {recommendation.technical_factors?.technical_score > 0 ? '+Bullish' : '-Bearish'}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-400">
                    <span>ML Projected Trajectory:</span>
                    <span className="font-mono text-white">
                      {recommendation.prediction_factors?.predicted_return_pct >= 0 ? '+' : ''}
                      {recommendation.prediction_factors?.predicted_return_pct}%
                    </span>
                  </div>
                </div>

                <p className="text-xs text-gray-300 leading-relaxed bg-navy-950/50 p-3 rounded-xl border border-gray-800/80">
                  {recommendation.summary}
                </p>
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 text-xs">Loading recommendation...</div>
            )}
          </div>

          <div className="text-[10px] text-gray-500 mt-4 pt-3 border-t border-gray-800">
            Educational synthesis. Not financial advice.
          </div>
        </div>
      </div>

      {/* SHAP Feature Explainability Section */}
      <div className="bg-navy-900 p-6 rounded-2xl border border-gray-800 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-sky-950 text-sky-400 border border-sky-800">
              <Layers className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-lg text-white">SHAP Model Explainability</h3>
              <p className="text-xs text-gray-400">Feature contributions to the predicted price</p>
            </div>
          </div>
          <span className="text-xs text-gray-400">TreeExplainer Attribution</span>
        </div>

        {shapData && shapData.top_contributors ? (
          <div className="space-y-3">
            <p className="text-xs text-gray-300 leading-relaxed">{shapData.explanation}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
              {shapData.top_contributors.map((contrib: any) => {
                const isPos = contrib.shap_value >= 0;
                return (
                  <div
                    key={contrib.feature}
                    className="p-3 rounded-xl bg-navy-950 border border-gray-800 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white font-mono">{contrib.feature}</div>
                      <div className="text-[11px] text-gray-500">Value: {contrib.value.toLocaleString()}</div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${
                          isPos
                            ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800'
                            : 'bg-rose-950/70 text-rose-300 border border-rose-800'
                        }`}
                      >
                        {isPos ? '+' : ''}{contrib.shap_value.toFixed(2)}
                      </span>
                      <span className="block text-[10px] text-gray-500 mt-0.5">
                        {isPos ? 'Pushes price UP' : 'Pushes price DOWN'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-6 text-center text-gray-500 text-xs">
            SHAP explanation values are computed during model inference.
          </div>
        )}
      </div>

      {/* Model Benchmark Comparison Table */}
      <div className="bg-navy-900 rounded-2xl border border-gray-800 overflow-hidden shadow-lg">
        <div className="p-5 border-b border-gray-800 flex items-center justify-between">
          <h3 className="font-bold text-base text-white">Model Evaluation Benchmarks</h3>
          <span className="text-xs text-gray-400">Evaluated on holdout chronological test split (20%)</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-navy-950 text-gray-400 text-xs uppercase tracking-wider border-b border-gray-800">
              <tr>
                <th className="px-6 py-3.5">Model Name</th>
                <th className="px-4 py-3.5">Algorithm</th>
                <th className="px-4 py-3.5 text-right">MAE (₹)</th>
                <th className="px-4 py-3.5 text-right">RMSE (₹)</th>
                <th className="px-4 py-3.5 text-right">R² Score</th>
                <th className="px-4 py-3.5 text-right">Directional Acc</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {registeredModels.map((m) => {
                const evalMetric = m.evaluations?.[0];
                return (
                  <tr key={m.id} className="hover:bg-navy-800/40 transition-colors">
                    <td className="px-6 py-3.5 font-semibold text-white">{m.name}</td>
                    <td className="px-4 py-3.5 text-xs text-gray-400 font-mono">{m.algorithm}</td>
                    <td className="px-4 py-3.5 text-right font-mono">
                      {evalMetric ? `₹${evalMetric.mae.toFixed(2)}` : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono">
                      {evalMetric ? `₹${evalMetric.rmse.toFixed(2)}` : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-emerald-400 font-semibold">
                      {evalMetric ? evalMetric.r2.toFixed(4) : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-indigo-400 font-semibold">
                      {evalMetric?.directionalAccuracy ? `${evalMetric.directionalAccuracy.toFixed(1)}%` : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    </DashboardLayout>
  );
}
