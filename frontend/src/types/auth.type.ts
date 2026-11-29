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
  /** N14: URL ảnh đại diện (kèm ?v=), dùng qua avatarSrc() */
  avatarUrl?: string | null;
  /** N14: ứng viên cho nhà tuyển dụng xem ảnh (mặc định không) */
  avatarVisibleToRecruiters?: boolean;
  createdAt?: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  phoneNumber?: string;
  title?: string;
  company?: string;
  bio?: string;
  /** N14: undefined = giữ nguyên */
  avatarVisibleToRecruiters?: boolean;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** N7: chức năng đăng nhập đang bật trên máy chủ */
export interface AuthOptions {
  passwordResetEnabled: boolean;
  googleClientId: string | null;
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
