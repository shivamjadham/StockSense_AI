// StockSense AI - Centralized Frontend API Service

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

class ApiService {

     private refreshPromise: Promise<boolean> | null = null;

  private getAccessToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('stocksense_access_token');
  }

  private getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('stocksense_refresh_token');
  }

  setTokens(accessToken: string, refreshToken: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('stocksense_access_token', accessToken);
      localStorage.setItem('stocksense_refresh_token', refreshToken);
    }
  }

  clearTokens() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('stocksense_access_token');
      localStorage.removeItem('stocksense_refresh_token');
      localStorage.removeItem('stocksense_user');
    }
  }

 
async request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const isAuthEndpoint =
    endpoint.includes('/auth/login') ||
    endpoint.includes('/auth/register') ||
    endpoint.includes('/auth/refresh');

  // STEP 1: Proactive token refresh
  if (!isAuthEndpoint) {
    await this.refreshAccessTokenIfNeeded();
  }

  // STEP 2: Get latest access token
  const token = this.getAccessToken();

  // STEP 3: Prepare headers
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    // STEP 4: Make original API request
    const response = await fetch(url, {
      ...options,
      headers,
    });

    // STEP 5: Fallback if API still returns 401
    if (response.status === 401 && !isAuthEndpoint) {
      const refreshed = await this.tryRefreshToken();

      if (refreshed) {
        // Get newly generated access token
        headers['Authorization'] =
          `Bearer ${this.getAccessToken()}`;

        // Retry original API request
        const retryResponse = await fetch(url, {
          ...options,
          headers,
        });

        if (!retryResponse.ok) {
          const errData = await retryResponse.json().catch(() => ({}));

          throw new Error(
            errData.message ||
            `Request failed with status ${retryResponse.status}`
          );
        }

        return retryResponse.json();
      } else {
        // Refresh failed: clear session
        this.clearTokens();

        if (
          typeof window !== 'undefined' &&
          !window.location.pathname.includes('/login')
        ) {
          window.location.href = '/login?expired=1';
        }

        throw new Error('Session expired. Please login again.');
      }
    }

    // STEP 6: Handle other API errors
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));

      throw new Error(
        errorData.message || `HTTP error ${response.status}`
      );
    }

    // STEP 7: Return successful response
    return response.json();

  } catch (error: any) {
    throw error;
  }
}


  // private async tryRefreshToken(): Promise<boolean> {


  //   const refreshToken = this.getRefreshToken();
  //   if (!refreshToken) return false;

  //   try {
  //     const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
  //       method: 'POST',
  //       headers: { 'Content-Type': 'application/json' },
  //       body: JSON.stringify({ refreshToken }),
  //     });

  //     if (!response.ok) return false;

  //     const data = await response.json();
  //     if (data?.tokens?.accessToken) {
  //       this.setTokens(data.tokens.accessToken, data.tokens.refreshToken);
  //       return true;
  //     }
  //     return false;
  //   } catch {
  //     return false;
  //   }
  // }



private isTokenExpiringSoon(token: string): boolean {
  try {
    // JWT ke second part mein payload hota hai
    const payload = token.split('.')[1];

    if (!payload) return false;

    // Base64URL ko normal Base64 mein convert karo
    const base64 = payload
      .replace(/-/g, '+')
      .replace(/_/g, '/');


          // Add missing Base64 padding
    const paddedBase64 = base64.padEnd(
      base64.length + (4 - base64.length % 4) % 4,
      '='
    );


    const decodedPayload = atob(base64);
    const tokenData = JSON.parse(decodedPayload);

    // exp seconds mein hota hai, Date.now milliseconds mein
    const expiryTime = tokenData.exp * 1000;

    // Current time se expiry tak remaining time
    const remainingTime = expiryTime - Date.now();

    // 60 seconds ya usse kam bache hain?
    return remainingTime <= 60 * 1000;
  } catch {
    // Invalid token payload
    return false;
  }
}



private async refreshAccessTokenIfNeeded(): Promise<boolean> {

  
  const accessToken = this.getAccessToken();

  // Access token hi nahi hai toh kuch nahi karna
  if (!accessToken) return true;

  // Token abhi expire hone wala nahi hai
  if (!this.isTokenExpiringSoon(accessToken)) return true;

  // Token expiry ke close hai, refresh karo
  return await this.tryRefreshToken();
}


  private async tryRefreshToken(): Promise<boolean> {
  // Is refresh request already running?
  if (this.refreshPromise) {
    return this.refreshPromise;
  }

  // Start one refresh operation
  this.refreshPromise = this.performTokenRefresh();

  try {
    return await this.refreshPromise;
  } finally {
    this.refreshPromise = null;
  }
}

private async performTokenRefresh(): Promise<boolean> {
  const refreshToken = this.getRefreshToken();

  if (!refreshToken) return false;

  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) return false;

    const data = await response.json();

    if (data?.tokens?.accessToken) {
      this.setTokens(
        data.tokens.accessToken,
        data.tokens.refreshToken || refreshToken
      );

      return true;
    }

    return false;
  } catch {
    return false;
  }
}

  // Health
  getHealth() {
    return this.request<{ status: string; database: string; timestamp: string }>('/health');
  }

  // Auth APIs
  register(payload: { fullName: string; email: string; password: string }) {
    return this.request<any>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  login(payload: { email: string; password: string }) {
    return this.request<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  logout() {
    return this.request<any>('/auth/logout', { method: 'POST' }).finally(() => {
      this.clearTokens();
    });
  }

  getMe() {
    return this.request<any>('/auth/me');
  }

  // Stock APIs
  getStocks(params: { query?: string; exchange?: string; sector?: string; page?: number; limit?: number } = {}) {
    const searchParams = new URLSearchParams();
    if (params.query) searchParams.set('query', params.query);
    if (params.exchange) searchParams.set('exchange', params.exchange);
    if (params.sector) searchParams.set('sector', params.sector);
    if (params.page) searchParams.set('page', params.page.toString());
    if (params.limit) searchParams.set('limit', params.limit.toString());

    const qs = searchParams.toString();
    return this.request<any>(`/stocks${qs ? `?${qs}` : ''}`);
  }

  searchStocks(query: string) {
    return this.request<any>(`/stocks/search?q=${encodeURIComponent(query)}`);
  }

  getStockById(id: string) {
    return this.request<any>(`/stocks/${id}`);
  }

  getStockHistory(id: string, timeframe = '1D', range = '1Y') {
    return this.request<any>(`/stocks/${id}/history?timeframe=${timeframe}&range=${range}`);
  }

  compareStocks(id: string, compareId: string, range = '1M') {
    return this.request<any>(`/stocks/${id}/compare/${compareId}?range=${range}`);
  }

  getTechnicalAnalysis(id: string) {
    return this.request<any>(`/stocks/${id}/technical-analysis`);
  }

  getMarketOverview() {
    return this.request<any>('/stocks/overview/market');
  }

  getMarketDashboard() {
    return this.request<any>('/stocks/dashboard/market');
  }

  getMarketStatus() {
    return this.request<any>('/stocks/market-status');
  }

  // Watchlist APIs
  getWatchlists() {
    return this.request<any[]>('/watchlists');
  }

  getWatchlistById(id: string) {
    return this.request<any>(`/watchlists/${id}`);
  }

  createWatchlist(name: string) {
    return this.request<any>('/watchlists', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  addStockToWatchlist(watchlistId: string, stockId: string) {
    return this.request<any>(`/watchlists/${watchlistId}/stocks`, {
      method: 'POST',
      body: JSON.stringify({ stockId }),
    });
  }

  removeStockFromWatchlist(watchlistId: string, stockId: string) {
    return this.request<any>(`/watchlists/${watchlistId}/stocks/${stockId}`, {
      method: 'DELETE',
    });
  }

  deleteWatchlist(watchlistId: string) {
    return this.request<any>(`/watchlists/${watchlistId}`, {
      method: 'DELETE',
    });
  }

  // Portfolio APIs (Level 2)
  getPortfolio() {
    return this.request<any>('/portfolios');
  }

  buyStock(payload: { stockId: string; quantity: number; notes?: string }) {
    return this.request<any>('/portfolios/buy', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  sellStock(payload: { stockId: string; quantity: number; notes?: string }) {
    return this.request<any>('/portfolios/sell', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getPortfolioTransactions(page = 1, limit = 20) {
    return this.request<any>(`/portfolios/transactions?page=${page}&limit=${limit}`);
  }

  addVirtualFunds(payload: { amount: number; notes?: string }) {
    return this.request<any>('/portfolios/add-funds', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // News APIs (Level 2)
  getNews(params: { category?: string; search?: string; page?: number; limit?: number } = {}) {
    const searchParams = new URLSearchParams();
    if (params.category) searchParams.set('category', params.category);
    if (params.search) searchParams.set('search', params.search);
    if (params.page) searchParams.set('page', params.page.toString());
    if (params.limit) searchParams.set('limit', params.limit.toString());
    const qs = searchParams.toString();
    return this.request<any>(`/news${qs ? `?${qs}` : ''}`);
  }

  getNewsById(id: string) {
    return this.request<any>(`/news/${id}`);
  }

  // Alerts APIs (Level 2)
  getAlerts() {
    return this.request<any[]>('/alerts');
  }

  createAlert(payload: { stockId: string; targetPrice: number; condition: 'ABOVE' | 'BELOW' }) {
    return this.request<any>('/alerts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  toggleAlert(id: string) {
    return this.request<any>(`/alerts/${id}/toggle`, {
      method: 'PATCH',
    });
  }

  deleteAlert(id: string) {
    return this.request<any>(`/alerts/${id}`, {
      method: 'DELETE',
    });
  }

  evaluateAlerts() {
    return this.request<any>('/alerts/evaluate', {
      method: 'POST',
    });
  }

  // Notifications APIs (Level 2)
  getNotifications(unreadOnly = false) {
    return this.request<any[]>(`/notifications${unreadOnly ? '?unreadOnly=true' : ''}`);
  }

  markNotificationRead(id: string) {
    return this.request<any>(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
  }

  markAllNotificationsRead() {
    return this.request<any>('/notifications/read-all', {
      method: 'PATCH',
    });
  }

  // Queue APIs (Level 2)
  getQueueStatus() {
    return this.request<any>('/queue/status');
  }

  // AI & Machine Learning APIs (Level 3)
  getAiStatus() {
    return this.request<any>('/ai/status');
  }

  getRegisteredMlModels() {
    return this.request<any[]>('/ai/models');
  }

  getStockPrediction(stockId: string, modelName?: string) {
    const qs = modelName ? `?model=${encodeURIComponent(modelName)}` : '';
    return this.request<any>(`/ai/predictions/${stockId}${qs}`);
  }

  predictStock(stockId: string, modelName?: string) {
    return this.request<any>(`/ai/predictions/${stockId}`, {
      method: 'POST',
      body: JSON.stringify({ modelName }),
    });
  }

  getAiRecommendation(stockId: string) {
    return this.request<any>(`/ai/recommendations/${stockId}`);
  }

  getShapExplanation(stockId: string, modelName?: string) {
    const qs = modelName ? `?model=${encodeURIComponent(modelName)}` : '';
    return this.request<any>(`/ai/explain/${stockId}${qs}`);
  }

  getNewsSentiments(limit = 20) {
    return this.request<any>(`/ai/sentiment/news?limit=${limit}`);
  }

  analyzeCustomHeadline(text: string, stockSymbol?: string) {
    return this.request<any>('/ai/sentiment/analyze', {
      method: 'POST',
      body: JSON.stringify({ text, stockSymbol }),
    });
  }

  triggerModelTraining() {
    return this.request<any>('/ai/train', {
      method: 'POST',
    });
  }

  // Level 4: Risk Management APIs
  getStockRisk(stockId: string, days = 90) {
    return this.request<any>(`/risk/stock/${stockId}?days=${days}`);
  }

  getPortfolioRisk(days = 90) {
    return this.request<any>(`/risk/portfolio?days=${days}`);
  }

  // Level 4: AI Research Assistant (RAG) APIs
  askAssistant(question: string, stockId?: string) {
    return this.request<any>('/assistant/ask', {
      method: 'POST',
      body: JSON.stringify({ question, stockId }),
    });
  }

  getAssistantHistory() {
    return this.request<any[]>('/assistant/history');
  }

  reindexAssistant() {
    return this.request<any>('/assistant/reindex', {
      method: 'POST',
    });
  }

  // Level 4: MLflow, Drift & Health Observability APIs
  getAiExperiments() {
    return this.request<any>('/ai/experiments');
  }

  getDriftReports(limit = 20) {
    return this.request<any[]>(`/ai/drift?limit=${limit}`);
  }

  triggerDriftCheck(modelName = 'XGBoost Regressor', stockId?: string) {
    const qs = new URLSearchParams({ model: modelName });
    if (stockId) qs.set('stockId', stockId);
    return this.request<any>(`/ai/drift/check?${qs.toString()}`, {
      method: 'POST',
    });
  }

  getDetailedHealth() {
    return this.request<any>('/health/detailed');
  }
}

export const api = new ApiService();
