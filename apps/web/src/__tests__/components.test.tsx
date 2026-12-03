import React from 'react';
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../lib/slices/authSlice';
import { Sidebar } from '../components/layout/Sidebar';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: vi.fn() }),
}));

describe('StockSense AI Frontend Components', () => {
  const createTestStore = () =>
    configureStore({
      reducer: { auth: authReducer },
      preloadedState: {
        auth: {
          user: { id: 'u1', fullName: 'Arjun Mehta', email: 'arjun@stocksense.ai', role: 'USER' },
          accessToken: 'fake-token',
          refreshToken: null,
          isAuthenticated: true,
          loading: false,
          error: null,
        } as any,
      },
    });

  it('renders Sidebar with authenticated user info and Level 4 navigation links', () => {
    const store = createTestStore();
    render(
      <Provider store={store}>
        <Sidebar />
      </Provider>,
    );

    expect(screen.getByText('StockSense AI')).toBeInTheDocument();
    expect(screen.getByText('Arjun Mehta')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('AI Predictions')).toBeInTheDocument();
    expect(screen.getByText('Risk Analytics')).toBeInTheDocument();
    expect(screen.getByText('AI Assistant')).toBeInTheDocument();
    expect(screen.getByText('MLOps & Health')).toBeInTheDocument();
    expect(screen.getByText('Financial News')).toBeInTheDocument();
    expect(screen.getByText('Virtual Portfolio')).toBeInTheDocument();
    expect(screen.getByText('Sign Out')).toBeInTheDocument();
  });

  it('renders close button when mobile drawer onClose handler is supplied', () => {
    const store = createTestStore();
    const onClose = vi.fn();
    render(
      <Provider store={store}>
        <Sidebar isOpen={true} onClose={onClose} />
      </Provider>,
    );
    expect(screen.getByLabelText('Close navigation menu')).toBeInTheDocument();
  });
});
