export function requireAuth(req, res, next) {
  if (req.session?.authenticated === true) return next();

  return res.status(401).json({
    success: false,
    error: {
      code: 'AUTHENTICATION_REQUIRED',
      message: 'Unlock Project Vault to continue.'
    }
  });
}
