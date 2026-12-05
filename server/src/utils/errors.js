export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function formatErrorResponse(code, message) {
  return {
    error: {
      code,
      message
    }
  };
}

