export type Role = 'CANDIDATE' | 'RECRUITER' | 'ADMIN';

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  phoneNumber?: string;
  title?: string;
  company?: string;
  bio?: string;
  createdAt?: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  phoneNumber?: string;
  title?: string;
  company?: string;
  bio?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  user: User;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken?: string;
}

export interface LoginRequest {
  email: string;
  password?: string;
}

export interface RegisterRequest {
  email: string;
  password?: string;
  fullName: string;
  role: Role;
}
