import { Router } from 'express';

const router = Router();

function healthResponse(_req, res) {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      service: 'project-vault-api',
      timestamp: new Date().toISOString()
    },
    message: 'Project Vault foundation is running.'
  });
}

router.get('/health', healthResponse);

export default router;
