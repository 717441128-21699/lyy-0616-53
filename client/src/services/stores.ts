import api from './api';
import { Store } from '../types';

export const storeApi = {
  apply: (data: {
    name: string; address: string; business_hours?: string; manager_name: string;
    manager_phone: string; region?: string; apply_reason?: string; username: string; password: string;
  }) => api.post('/stores/apply', data).then(res => res.data),

  list: (params?: { status?: string; region?: string }) =>
    api.get<Store[]>('/stores', { params }).then(res => res.data),

  get: (id: number) =>
    api.get<Store>(`/stores/${id}`).then(res => res.data),

  approve: (id: number) =>
    api.put(`/stores/${id}/approve`).then(res => res.data),

  reject: (id: number, reason?: string) =>
    api.put(`/stores/${id}/reject`, { reason }).then(res => res.data),

  update: (id: number, data: Partial<Store>) =>
    api.put(`/stores/${id}`, data).then(res => res.data),

  close: (id: number) =>
    api.put(`/stores/${id}/close`).then(res => res.data),

  getRegions: () =>
    api.get<string[]>('/stores/options/regions').then(res => res.data),
};
