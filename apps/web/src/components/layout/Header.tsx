'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import { RootState } from '../../lib/store';
import { Bell, Database, Menu, Radio } from 'lucide-react';
import { api } from '../../lib/api';
import { getSocket } from '../../lib/socket';

interface HeaderProps {
  onMenuClick?: () => void;
}

export function Header({ onMenuClick }: HeaderProps = {}) {
  const { user } = useSelector((state: RootState) => state.auth);
  const [marketStatus, setMarketStatus] = useState<any | null>(null);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isConnected, setIsConnected] = useState<boolean>(false);

  useEffect(() => {
    loadStatus();
    loadUnreadNotifications();

    // Socket connection
    const socket = getSocket();
    if (socket) {
      if (socket.connected) {
        setIsConnected(true);
      }
      socket.on('connect', () => setIsConnected(true));
      socket.on('disconnect', () => setIsConnected(false));

      if (user?.id) {
        socket.emit('joinUser', user.id);
      }

      socket.on('notification', () => {
        setUnreadCount((prev) => prev + 1);
      });
    }

    const interval = setInterval(loadStatus, 60000);
    return () => {
      clearInterval(interval);
      if (socket) {
        socket.off('connect');
        socket.off('disconnect');
        socket.off('notification');
      }
    };
  }, [user?.id]);

  const loadStatus = async () => {
    try {
      const status = await api.getMarketStatus();
      setMarketStatus(status);
    } catch {
      // Ignore background status failure
    }
  };

  const loadUnreadNotifications = async () => {
    try {
      const unread: any = await api.getNotifications(true);
      if (typeof unread?.unreadCount === 'number') {
        setUnreadCount(unread.unreadCount);
      } else if (Array.isArray(unread?.notifications)) {
        setUnreadCount(unread.notifications.filter((n: any) => !n.isRead).length);
      } else if (Array.isArray(unread)) {
        setUnreadCount(unread.filter((n: any) => !n.isRead).length);
      }
    } catch {
      // Ignore
    }
  };

  const isLive = marketStatus?.isOpen;

  return (
    <header className="h-16 bg-navy-900/80 backdrop-blur-md border-b border-gray-800 sticky top-0 z-20 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-gray-300 hover:text-white hover:bg-navy-800 border border-gray-800 transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        {/* Market Status Pill */}
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
            isLive
              ? 'bg-emerald-950/70 border-emerald-600 text-emerald-300'
              : 'bg-navy-950/80 border-gray-700 text-gray-400'
          }`}
          title={marketStatus?.message || 'Indian market session'}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isLive ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'
            }`}
          ></span>
          <span>
            {isLive ? 'NSE/BSE: OPEN' : 'NSE/BSE: CLOSED'}
          </span>
          {marketStatus?.currentTimeIST && (
            <span className="hidden lg:inline text-[10px] text-gray-400 pl-1 border-l border-gray-700">
              {marketStatus.currentTimeIST}
            </span>
          )}
        </div>

        {/* WebSocket Stream indicator */}
        <span
          className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
            isConnected
              ? 'bg-sky-950/60 border-sky-800 text-sky-300'
              : 'bg-gray-800/60 border-gray-700 text-gray-400'
          }`}
          title={isConnected ? 'Live WebSocket Connected' : 'WebSocket Reconnecting'}
        >
          <Radio className={`w-3 h-3 ${isConnected ? 'text-sky-400 animate-pulse' : 'text-gray-500'}`} />
          <span className="text-[11px]">{isConnected ? 'Live Feed' : 'Offline'}</span>
        </span>

        {/* Zero-cost Sample Data indicator */}
        <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-950/60 border border-amber-800/80 text-amber-300">
          <Database className="w-3.5 h-3.5 text-amber-400" />
          <span>Sample Data (Level 2)</span>
        </span>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right hidden sm:block">
          <div className="text-sm font-medium text-white">{user?.fullName || 'Investor'}</div>
          <div className="text-xs text-brand-400 font-mono">StockSense Pro</div>
        </div>
        
        {/* Notification Bell */}
        <div className="relative">
          <Link
            href="/alerts"
            className="w-9 h-9 rounded-full bg-navy-800 hover:bg-navy-700 border border-gray-700 flex items-center justify-center text-gray-300 hover:text-white transition-colors relative"
            title="Notifications & Alerts"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-500 text-white font-bold text-[10px] rounded-full flex items-center justify-center px-1 shadow-md animate-bounce">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
