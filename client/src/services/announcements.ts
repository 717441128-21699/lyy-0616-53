import api from './api';
import { Announcement } from '../types';

export const announcementApi = {
  list: () =>
    api.get<Announcement[]>('/announcements').then(res => res.data),

  getMy: () =>
    api.get<Announcement[]>('/announcements/my').then(res => res.data),

  get: (id: number) =>
    api.get<Announcement>(`/announcements/${id}`).then(res => res.data),

  create: (data: { title: string; content: string; target_type: 'all' | 'specified'; store_ids?: number[] }) =>
    api.post('/announcements', data).then(res => res.data),

  markRead: (id: number) =>
    api.put(`/announcements/${id}/read`).then(res => res.data),

  getUnreadCount: () =>
    api.get<{ count: number }>('/announcements/unread/count').then(res => res.data),
};
