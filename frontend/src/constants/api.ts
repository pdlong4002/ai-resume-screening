export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_URL || '/api',
  TIMEOUT: 20000,
} as const;

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
  },
  RESUMES: {
    BASE: '/resumes',
    UPLOAD: '/resumes/upload',
    MY: '/resumes/me',
    DETAIL: (id: number | string) => `/resumes/${id}`,
  },
  JDS: {
    BASE: '/jds',
    SAMPLES: '/jds/samples',
    DETAIL: (id: number | string) => `/jds/${id}`,
  },
  MATCHES: {
    BASE: '/matches',
    DETAIL: (id: number | string) => `/matches/${id}`,
    MY: '/matches/me',
    SEARCH: '/matches/search',
  },
  TASKS: {
    STATUS: (id: number | string) => `/tasks/${id}`,
  },
  SCREENINGS: {
    BASE: '/screenings',
    DETAIL: (id: number | string) => `/screenings/${id}`,
    RESUMES: (id: number | string) => `/screenings/${id}/resumes`,
    RESULTS: (id: number | string) => `/screenings/${id}/results`,
    ITEM: (id: number | string, itemId: number | string) => `/screenings/${id}/items/${itemId}`,
    EXPORT: (id: number | string) => `/screenings/${id}/export.csv`,
  },
} as const;
