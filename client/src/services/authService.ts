import { apiRequest } from './api';
import { User } from '../types';
import { LoginFormValues, RegisterFormValues } from '../utils/validators';

export interface AuthResponse {
  user: User;
  token: string;
}

export const authService = {
  login: (values: LoginFormValues) =>
    apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(values),
    }),

  register: (values: RegisterFormValues) =>
    apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(values),
    }),

  getMe: () => apiRequest<{ user: User }>('/auth/me'),

  updateProfile: (payload: {
    fullName?: string;
    institution?: string;
    department?: string;
    walletAddress?: string;
  }) =>
    apiRequest<{ user: User }>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
