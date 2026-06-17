import api from './api';
import { Order, StoreSummary } from '../types';

export interface OrdersResponse {
  data: Order[];
  pagination: {
    page: number;
    page_size: number;
    total: number;
  };
}

export const orderApi = {
  list: (params?: {
    store_id?: number;
    start_date?: string;
    end_date?: string;
    status?: string;
    page?: number;
    page_size?: number;
  }) => api.get<OrdersResponse>('/orders', { params }).then(res => res.data),

  get: (id: number) =>
    api.get<Order>(`/orders/${id}`).then(res => res.data),

  create: (data: { store_id?: number; customer_phone?: string; items: Array<{ product_id: number; quantity: number }> }) =>
    api.post('/orders', data).then(res => res.data),

  getStoreSummary: (storeId: number, params?: { start_date?: string; end_date?: string }) =>
    api.get<StoreSummary>(`/orders/store/${storeId}/summary`, { params }).then(res => res.data),
};
