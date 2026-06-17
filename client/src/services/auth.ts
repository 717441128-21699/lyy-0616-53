import api from './api';
import { User, Store } from '../types';

export interface LoginResponse {
  token: string;
  user: User;
  store: Store | null;
}

export const authApi = {
  login: (username: string, password: string) =>
    api.post<LoginResponse>('/auth/login', { username, password }).then(res => res.data),
  getMe: () =>
    api.get<{ user: User; store: Store | null }>('/auth/me').then(res => res.data),
};
