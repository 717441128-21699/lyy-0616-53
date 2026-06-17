import api from './api';
import { Product } from '../types';

export const productApi = {
  list: (params?: { category?: string; status?: string }) =>
    api.get<Product[]>('/products', { params }).then(res => res.data),

  getCategories: () =>
    api.get<string[]>('/products/categories').then(res => res.data),

  create: (data: Partial<Product>) =>
    api.post('/products', data).then(res => res.data),

  update: (id: number, data: Partial<Product>) =>
    api.put(`/products/${id}`, data).then(res => res.data),

  remove: (id: number) =>
    api.delete(`/products/${id}`).then(res => res.data),

  getStoreProducts: (storeId: number) =>
    api.get<Product[]>(`/products/store/${storeId}`).then(res => res.data),

  updateStorePrice: (storeId: number, productId: number, data: { custom_price?: number; discount_active?: boolean }) =>
    api.put(`/products/store/${storeId}/product/${productId}/price`, data).then(res => res.data),
};
