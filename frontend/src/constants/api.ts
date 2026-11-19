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
    UPDATE_PROFILE: '/auth/profile',
    CHANGE_PASSWORD: '/auth/change-password',
  },
  RESUMES: {
    BASE: '/resumes',
    UPLOAD: '/resumes/upload',
    MY: '/resumes/me',
    DETAIL: (id: number | string) => `/resumes/${id}`,
  },
  JDS: {
    BASE: '/jds',
    SUBMIT: '/jds/submit',
    SAMPLES: '/jds/samples',
    EXPLORE: '/jds/explore',
    MY_APPLICATIONS: '/jds/my-applications',
    DETAIL: (id: number | string) => `/jds/${id}`,
    STATUS: (id: number | string) => `/jds/${id}/status`,
    APPLY: (id: number | string) => `/jds/${id}/apply`,
    APPLICATIONS: (id: number | string) => `/jds/${id}/applications`,
    APPLICATION_DELETE: (applicationId: number | string) => `/jds/applications/${applicationId}`,
    APPLICATION_STATUS: (applicationId: number | string) => `/jds/applications/${applicationId}/status`,
  },
  MATCHES: {
    BASE: '/matches',
    DETAIL: (id: number | string) => `/matches/${id}`,
    MY: '/matches/me',
    SIMULATE: (id: number | string) => `/matches/${id}/simulate`,
    CLAIMED_SKILLS: (id: number | string) => `/matches/${id}/claimed-skills`,
    HISTORY: '/matches/history',
    SEARCH: '/matches/search',
  },
  TASKS: {
    STATUS: (id: number | string) => `/tasks/${id}`,
  },
  NOTIFICATIONS: {
    BASE: '/notifications',
    UNREAD_COUNT: '/notifications/unread-count',
    READ: (id: number | string) => `/notifications/${id}/read`,
    READ_ALL: '/notifications/read-all',
  },
  SCREENINGS: {
    BASE: '/screenings',
    DETAIL: (id: number | string) => `/screenings/${id}`,
    RESUMES: (id: number | string) => `/screenings/${id}/resumes`,
    RESULTS: (id: number | string) => `/screenings/${id}/results`,
    ITEM: (id: number | string, itemId: number | string) => `/screenings/${id}/items/${itemId}`,
    IMPORT: (id: number | string) => `/screenings/${id}/import-resumes`,
    EXPORT: (id: number | string) => `/screenings/${id}/export.csv`,
    BLIND_MODE: (id: number | string) => `/screenings/${id}/blind-mode`,
    COMPARE: (id: number | string) => `/screenings/${id}/compare`,
  },
} as const;
