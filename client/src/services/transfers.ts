import api from './api';
import { TransferRequest } from '../types';

export const transferApi = {
  list: (params?: { status?: string }) =>
    api.get<TransferRequest[]>('/transfers', { params }).then(res => res.data),

  create: (data: {
    from_store_id?: number;
    to_store_id?: number;
    product_id: number;
    quantity: number;
    reason?: string;
  }) => api.post('/transfers', data).then(res => res.data),

  approve: (id: number) =>
    api.put(`/transfers/${id}/approve`).then(res => res.data),

  reject: (id: number) =>
    api.put(`/transfers/${id}/reject`).then(res => res.data),

  getRecords: (params?: { start_date?: string; end_date?: string }) =>
    api.get('/transfers/records', { params }).then(res => res.data),
};
