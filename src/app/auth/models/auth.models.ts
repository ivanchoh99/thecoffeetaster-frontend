export type Role = 'ANONYMOUS' | 'ROLE_USER' | 'ROLE_ADMIN';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  createdAt: string;
}

export type ApiStatus = 'success' | 'client_error' | 'server_error';

export interface ApiResponse<T> {
  timestamp: string;
  status: ApiStatus;
  message: string;
  data: T;
}

export interface ErrorDetail {
  code: string;
  message: string;
  field?: string;
}

export interface LoginResponse {
  user: UserProfile;
  accessToken: string;
}

export interface RefreshResponse {
  accessToken: string;
}

export interface CurrentUserResponse {
  user: UserProfile;
}

export interface RegisterRequest {
  email: string;
  password: string;
  passwordConfirm: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface PasswordRecoveryRequest {
  email: string;
}

export interface PasswordResetRequest {
  token: string;
  newPassword: string;
  newPasswordConfirm: string;
}
