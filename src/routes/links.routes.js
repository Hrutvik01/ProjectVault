import { Router } from 'express';
import {
  createProjectLink,
  listProjectLinks,
  softDeleteProjectLink,
  updateProjectLink
} from '../controllers/links.controller.js';

const router = Router();

router.get('/:projectId/links', listProjectLinks);
router.post('/:projectId/links', createProjectLink);
router.patch('/:projectId/links/:linkId', updateProjectLink);
router.delete('/:projectId/links/:linkId', softDeleteProjectLink);

export default router;
