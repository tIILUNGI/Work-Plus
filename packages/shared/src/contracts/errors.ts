export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;

  constructor(code: string, message: string, status = 400, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export const Errors = {
  unauthorized: (msg = "Authentication required") => new AppError("UNAUTHORIZED", msg, 401),
  forbidden: (msg = "You do not have permission to perform this action") =>
    new AppError("FORBIDDEN", msg, 403),
  notFound: (msg = "Resource not found") => new AppError("NOT_FOUND", msg, 404),
  conflict: (msg = "Conflict") => new AppError("CONFLICT", msg, 409),
  validation: (details?: unknown, msg = "Validation failed") =>
    new AppError("VALIDATION_ERROR", msg, 422, details),
  badRequest: (msg = "Bad request") => new AppError("BAD_REQUEST", msg, 400),
  internal: (msg = "Internal server error") => new AppError("INTERNAL_ERROR", msg, 500),
};
