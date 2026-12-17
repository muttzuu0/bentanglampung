import { api } from './client';

export interface User {
  id: number;
  nama_lengkap: string;
  username: string;
  email: string;
  email_verified_at?: string | null;
  kode_user: string;
  nomor_hp?: string | null;
  is_active: boolean;
  last_login?: string | null;
  roles?: any[];
  permission_codes?: string[];
  require_password_change?: boolean;
}

export interface BackendAuthResponse {
  success: boolean;
  message: string;
  data: {
    state: string;
    user?: User;
    permissions?: string[];
    qr_code_url?: string;
    secret?: string;
    recovery_codes?: string[];
    available_methods?: string[];
    masked_email?: string | null;
  };
}

export interface BackendMeResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
  };
}

export interface TrustedDevice {
  id: number;
  device_label: string;
  ip_address: string | null;
  last_used_at: string | null;
  expires_at: string;
  created_at: string;
}

export interface EmailOtpRequestResponse {
  success: boolean;
  message: string;
  data: {
    masked_email: string;
    cooldown_seconds: number;
    expires_in: number;
  };
}

export interface EmailVerificationResponse {
  success: boolean;
  message: string;
  data: {
    masked_email: string;
    cooldown_seconds?: number;
    expires_in?: number;
    email_verified_at?: string;
  };
}

export const authService = {
  getCsrfCookie: async (): Promise<void> => {
    return api.get('/sanctum/csrf-cookie', { baseURL: '/' });
  },

  login: async (credentials: Record<string, string>): Promise<BackendAuthResponse> => {
    return api.post<BackendAuthResponse>('/auth/login', credentials);
  },

  verify2fa: async (totp: string, trust_device: boolean = false): Promise<BackendAuthResponse> => {
    return api.post<BackendAuthResponse>('/auth/verify-2fa', { totp, trust_device });
  },

  requestEmailOtp: async (): Promise<EmailOtpRequestResponse> => {
    return api.post<EmailOtpRequestResponse>('/auth/mfa/email/request');
  },

  verifyEmailOtp: async (otp: string, trust_device: boolean = false): Promise<BackendAuthResponse> => {
    return api.post<BackendAuthResponse>('/auth/mfa/email/verify', { otp, trust_device });
  },

  requestEmailVerification: async (email: string): Promise<EmailVerificationResponse> => {
    return api.post<EmailVerificationResponse>('/auth/mfa/email/setup/request', { email });
  },

  verifyEmailVerification: async (otp: string): Promise<EmailVerificationResponse> => {
    return api.post<EmailVerificationResponse>('/auth/mfa/email/setup/verify', { otp });
  },

  forceChangePassword: async (password: string, password_confirmation: string): Promise<BackendAuthResponse> => {
    return api.post<BackendAuthResponse>('/auth/force-change-password', { password, password_confirmation });
  },

  me: async (): Promise<BackendMeResponse> => {
    return api.get<BackendMeResponse>('/auth/me');
  },

  updateProfile: async (data: { nama_lengkap: string; email: string; nomor_hp?: string }): Promise<BackendMeResponse> => {
    return api.put<BackendMeResponse>('/auth/profile', data);
  },

  changePassword: async (data: Record<string, string>): Promise<{ success: boolean; message: string }> => {
    return api.put('/auth/password', data);
  },

  trustDevice: async (): Promise<{ success: boolean; message: string }> => {
    return api.post('/auth/trust-device');
  },

  logoutOtherDevices: async (password: string): Promise<{ success: boolean; message: string }> => {
    return api.post('/auth/logout-other-devices', { password });
  },

  logout: async (): Promise<void> => {
    return api.post('/auth/logout');
  },

  forgotPassword: async (email: string): Promise<{ success: boolean; message: string }> => {
    return api.post('/auth/forgot-password', { email });
  },

  resetPassword: async (data: Record<string, string>): Promise<{ success: boolean; message: string }> => {
    return api.post('/auth/reset-password', data);
  },

  getTrustedDevices: async (): Promise<{ success: boolean; data: { devices: TrustedDevice[] } }> => {
    return api.get('/auth/mfa/trusted-devices');
  },

  revokeTrustedDevice: async (id: number): Promise<{ success: boolean; message: string }> => {
    return api.delete(`/auth/mfa/trusted-devices/${id}`);
  },

  revokeAllTrustedDevices: async (): Promise<{ success: boolean; message: string }> => {
    return api.delete('/auth/mfa/trusted-devices');
  },
};
