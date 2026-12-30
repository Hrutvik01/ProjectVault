import { Router } from 'express';
import express from 'express';
import {
  downloadProjectArchive,
  listProjectArchives,
  softDeleteProjectArchive,
  updateProjectArchive,
  uploadProjectArchive
} from '../controllers/archives.controller.js';

const router = Router();

router.get('/:projectId/archives', listProjectArchives);
router.post('/:projectId/archives', express.raw({
  type: 'application/octet-stream',
  limit: '4mb'
}), uploadProjectArchive);
router.get('/:projectId/archives/:archiveId/download', downloadProjectArchive);
router.patch('/:projectId/archives/:archiveId', updateProjectArchive);
router.delete('/:projectId/archives/:archiveId', softDeleteProjectArchive);

export default router;
