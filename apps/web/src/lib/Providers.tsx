'use client';

import React, { useEffect } from 'react';
import { Provider } from 'react-redux';
import { store } from './store';
import { setUser, setLoading } from './slices/authSlice';
import { api } from './api';

function AuthInitializer({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const initializeAuth = async () => {
      const storedUser = localStorage.getItem('stocksense_user');
      const token = localStorage.getItem('stocksense_access_token');

      if (token && storedUser) {
        try {
          store.dispatch(setUser(JSON.parse(storedUser)));
          // Verify with backend
          const me = await api.getMe();
          store.dispatch(setUser(me));
          localStorage.setItem('stocksense_user', JSON.stringify(me));
        } catch {
          // Token expired or invalid
          store.dispatch(setUser(null));
        }
      } else {
        store.dispatch(setLoading(false));
      }
    };

    initializeAuth();
  }, []);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <AuthInitializer>{children}</AuthInitializer>
    </Provider>
  );
}
