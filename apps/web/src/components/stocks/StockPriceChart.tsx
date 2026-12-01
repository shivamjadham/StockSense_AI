
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { Activity } from 'lucide-react';

interface StockPriceChartProps {
  stockId: string;
  symbol: string;
  currentPrice: number;
}

interface Candle {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export function StockPriceChart({
  stockId,
  symbol,
  currentPrice,
}: StockPriceChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);

  const [chartType, setChartType] = useState<'candlestick' | 'area'>(
    'candlestick'
  );

  const [timeRange, setTimeRange] = useState<
    '1W' | '1M' | '3M' | '1Y' | 'ALL'
  >('1M');

  const [candles, setCandles] = useState<Candle[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoveredCandle, setHoveredCandle] = useState<Candle | null>(null);

  // Fetch historical stock data
  useEffect(() => {
    let isCancelled = false;

    const loadChartData = async () => {
      setLoading(true);

      try {
        const data = await api.getStockHistory(stockId, '1D', timeRange);

        if (isCancelled) return;

        const fetchedCandles: Candle[] = data.candles || [];

        setCandles(fetchedCandles);

        if (fetchedCandles.length > 0) {
          setHoveredCandle(fetchedCandles[fetchedCandles.length - 1]);
        } else {
          setHoveredCandle(null);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Failed to load stock history:', err);
          setCandles([]);
          setHoveredCandle(null);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadChartData();

    return () => {
      isCancelled = true;
    };
  }, [stockId, timeRange]);

  // Initialize Lightweight Charts
  useEffect(() => {
    if (!chartContainerRef.current || candles.length === 0) return;

    let chart: any = null;
    let isCancelled = false;
    let handleResize: (() => void) | null = null;

    import('lightweight-charts').then(
      ({ createChart, ColorType, CandlestickSeries, AreaSeries }) => {
        if (isCancelled || !chartContainerRef.current) return;

        const container = chartContainerRef.current;

        // Clear previous chart
        container.innerHTML = '';

        const containerWidth = container.clientWidth;

        chart = createChart(container, {
          width: containerWidth || 600,
          height: 380,

          layout: {
            background: {
              type: ColorType.Solid,
              color: '#0b0f19',
            },
            textColor: '#94a3b8',
          },

          grid: {
            vertLines: {
              color: 'rgba(51, 65, 85, 0.25)',
            },
            horzLines: {
              color: 'rgba(51, 65, 85, 0.25)',
            },
          },

          crosshair: {
            mode: 1,
          },

          rightPriceScale: {
            borderColor: 'rgba(51, 65, 85, 0.4)',
          },

          timeScale: {
            borderColor: 'rgba(51, 65, 85, 0.4)',
            timeVisible: true,
          },
        });

        // Prepare OHLC data
        const formattedData = candles.map((c) => ({
          time: c.date,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }));

        if (chartType === 'candlestick') {
          // Lightweight Charts v5 API
          const candlestickSeries = chart.addSeries(
            CandlestickSeries,
            {
              upColor: '#10b981',
              downColor: '#ef4444',
              borderVisible: false,
              wickUpColor: '#10b981',
              wickDownColor: '#ef4444',
            }
          );

          candlestickSeries.setData(formattedData);

          // Update OHLC information on hover
          chart.subscribeCrosshairMove((param: any) => {
            if (!param.time) return;

            const match = candles.find(
              (c) => c.date === param.time
            );

            if (match) {
              setHoveredCandle(match);
            }
          });
        } else {
          // Lightweight Charts v5 API
          const areaSeries = chart.addSeries(
            AreaSeries,
            {
              topColor: 'rgba(42, 139, 255, 0.45)',
              bottomColor: 'rgba(42, 139, 255, 0.02)',
              lineColor: '#2a8bff',
              lineWidth: 2,
            }
          );

          const areaData = candles.map((c) => ({
            time: c.date,
            value: c.close,
          }));

          areaSeries.setData(areaData);
        }

        // Fit chart to available data
        chart.timeScale().fitContent();

        // Responsive resize
        handleResize = () => {
          if (chart && chartContainerRef.current) {
            chart.applyOptions({
              width: chartContainerRef.current.clientWidth,
            });
          }
        };

        window.addEventListener('resize', handleResize);
      }
    ).catch((error) => {
      if (!isCancelled) {
        console.error('Failed to initialize Lightweight Charts:', error);
      }
    });

    // Cleanup
    return () => {
      isCancelled = true;

      if (handleResize) {
        window.removeEventListener('resize', handleResize);
      }

      if (chart) {
        chart.remove();
        chart = null;
      }
    };
  }, [candles, chartType]);

  const activeCandle =
    hoveredCandle ||
    (candles.length > 0 ? candles[candles.length - 1] : null);

  return (
    <div className="bg-navy-900 border border-gray-800 rounded-2xl p-6 shadow-xl space-y-4">

      {/* Chart Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-800">

        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-400" />
              <span>{symbol} Interactive Price Chart</span>
            </h3>

            <span className="text-[10px] font-semibold text-amber-300 bg-amber-950/60 border border-amber-800/80 px-2 py-0.5 rounded">
              Sample OHLCV
            </span>
          </div>

          {activeCandle && (
            <div className="flex items-center gap-3 text-xs font-mono text-gray-300 flex-wrap">
              <span>
                Date: <strong className="text-white">{activeCandle.date}</strong>
              </span>

              <span>
                O: <strong className="text-white">₹{activeCandle.open}</strong>
              </span>

              <span>
                H: <strong className="text-emerald-400">₹{activeCandle.high}</strong>
              </span>

              <span>
                L: <strong className="text-red-400">₹{activeCandle.low}</strong>
              </span>

              <span>
                C: <strong className="text-brand-300">₹{activeCandle.close}</strong>
              </span>

              <span className="hidden md:inline">
                Vol:{' '}
                <strong className="text-gray-400">
                  {activeCandle.volume?.toLocaleString('en-IN')}
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* View Mode & Range Pickers */}
        <div className="flex items-center gap-2 flex-wrap">

          {/* Chart Type Toggle */}
          <div className="bg-navy-950 border border-gray-700/80 rounded-lg p-0.5 flex text-xs">

            <button
              onClick={() => setChartType('candlestick')}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                chartType === 'candlestick'
                  ? 'bg-brand-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Candles
            </button>

            <button
              onClick={() => setChartType('area')}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                chartType === 'area'
                  ? 'bg-brand-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Area
            </button>

          </div>

          {/* Timeframe Range */}
          <div className="bg-navy-950 border border-gray-700/80 rounded-lg p-0.5 flex text-xs">

            {(['1W', '1M', '3M', '1Y', 'ALL'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-2 py-1 rounded font-medium transition-colors ${
                  timeRange === r
                    ? 'bg-gray-800 text-white font-bold'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}

          </div>
        </div>
      </div>

      {/* Chart Canvas Area */}
      <div className="relative min-h-[380px] w-full flex items-center justify-center">

        {loading && (
          <div className="absolute inset-0 bg-navy-900/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center gap-2">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>

            <p className="text-xs text-gray-400">
              Loading historical OHLCV data...
            </p>
          </div>
        )}

        <div
          ref={chartContainerRef}
          className="w-full h-[380px]"
        />

        {!loading && candles.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-gray-400">
            No historical stock data available.
          </div>
        )}

      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between text-[11px] text-gray-500 pt-2 border-t border-gray-800/80">
        <span>
          Powered by Lightweight Charts™ (TradingView Open Source)
        </span>

        <span>
          Daily OHLCV • Indian Equities Simulator
        </span>
      </div>

    </div>
  );
}
