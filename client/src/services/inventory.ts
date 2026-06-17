import api from './api';
import { Inventory } from '../types';

export const inventoryApi = {
  list: (params?: { store_id?: number; product_id?: number; low_stock?: boolean }) =>
    api.get<Inventory[]>('/inventory', { params }).then(res => res.data),

  getStoreInventory: (storeId: number, params?: { low_stock?: boolean }) =>
    api.get<Inventory[]>(`/inventory/store/${storeId}`, { params }).then(res => res.data),

  update: (storeId: number, productId: number, data: { quantity?: number; warning_threshold?: number }) =>
    api.put(`/inventory/store/${storeId}/product/${productId}`, data).then(res => res.data),

  getLowStock: (storeId: number) =>
    api.get<Inventory[]>(`/inventory/store/${storeId}/low-stock`).then(res => res.data),
};
