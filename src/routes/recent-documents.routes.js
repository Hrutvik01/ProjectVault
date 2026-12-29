import { Router } from 'express';
import { listRecentDocuments } from '../controllers/documents.controller.js';

const router = Router();
router.get('/', listRecentDocuments);
export default router;
