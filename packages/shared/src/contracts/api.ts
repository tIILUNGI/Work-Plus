export type ApiSuccess<T> = {
  success: true;
  data: T;
  meta: { timestamp: string; requestId?: string };
};

export type ApiErrorBody = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta: { timestamp: string; requestId?: string };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiErrorBody;

export const ok = <T>(data: T, requestId?: string): ApiSuccess<T> => ({
  success: true,
  data,
  meta: { timestamp: new Date().toISOString(), requestId },
});

export const err = (
  code: string,
  message: string,
  details?: unknown,
  requestId?: string,
): ApiErrorBody => ({
  success: false,
  error: { code, message, details },
  meta: { timestamp: new Date().toISOString(), requestId },
});
