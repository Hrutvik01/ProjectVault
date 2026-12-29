export function errorHandler(err, _req, res, _next) {
  // Keep internal error details in server logs only. Do not expose stack traces.
  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;

  if (process.env.NODE_ENV !== 'test') {
    console.error('[Project Vault] Request error:', err.message);
  }

  if (res.headersSent) return;

  res.status(statusCode).json({
    success: false,
    error: {
      code: statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR',
      message: statusCode >= 500
        ? 'An unexpected error occurred.'
        : err.message
    }
  });
}
