import { Router } from 'express';
import {
  getWorkspaceSettings,
  updateWorkspaceSettings
} from '../controllers/settings.controller.js';

const router = Router();

router.get('/', getWorkspaceSettings);
router.patch('/', updateWorkspaceSettings);

export default router;
