import { Router } from 'express';
import {
  changeWorkspacePin,
  getSessionStatus,
  issueCsrfToken,
  logoutWorkspace,
  unlockWorkspace
} from '../controllers/auth.controller.js';
import { csrfProtection } from '../middleware/csrf.js';
import { requireAuth } from '../middleware/require-auth.js';

const router = Router();

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.get('/csrf', issueCsrfToken);
router.get('/session', getSessionStatus);
router.post('/unlock', csrfProtection, unlockWorkspace);
router.post('/logout', csrfProtection, requireAuth, logoutWorkspace);
router.post('/change-pin', csrfProtection, requireAuth, changeWorkspacePin);

export default router;
