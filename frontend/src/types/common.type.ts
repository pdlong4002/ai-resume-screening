export interface ApiResponse<T> {
  code: number;
  message?: string;
  result: T;
}

export interface PageResponse<T> {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  items: T[];
}

export interface ApiError {
  code: number;
  message: string;
  fieldErrors?: Record<string, string>;
}
