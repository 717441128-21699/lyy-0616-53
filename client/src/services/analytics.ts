import api from './api';
import { AnalyticsOverview, StoreStats, SalesTrend, RegionSummary, TopProduct } from '../types';

export const analyticsApi = {
  getOverview: (params?: { start_date?: string; end_date?: string }) =>
    api.get<AnalyticsOverview>('/analytics/overview', { params }).then(res => res.data),

  getStoreComparison: (params?: { start_date?: string; end_date?: string; region?: string }) =>
    api.get<StoreStats[]>('/analytics/store-comparison', { params }).then(res => res.data),

  getSalesTrend: (params?: {
    dimension?: 'day' | 'week' | 'month';
    store_id?: number;
    region?: string;
    start_date?: string;
    end_date?: string;
  }) => api.get<SalesTrend[]>('/analytics/sales-trend', { params }).then(res => res.data),

  getRegionSummary: (params?: { start_date?: string; end_date?: string }) =>
    api.get<RegionSummary[]>('/analytics/region-summary', { params }).then(res => res.data),

  getTopProducts: (params?: { start_date?: string; end_date?: string; limit?: number }) =>
    api.get<TopProduct[]>('/analytics/top-products', { params }).then(res => res.data),

  getStoreTrend: (storeId: number, params?: { dimension?: 'day' | 'month'; start_date?: string; end_date?: string }) =>
    api.get<SalesTrend[]>(`/analytics/store/${storeId}/trend`, { params }).then(res => res.data),
};
