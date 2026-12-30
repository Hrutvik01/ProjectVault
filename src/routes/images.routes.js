import { Router } from 'express';
import express from 'express';
import {
  downloadProjectImage,
  listProjectImages,
  previewProjectImage,
  softDeleteProjectImage,
  updateProjectImage,
  uploadProjectImage
} from '../controllers/images.controller.js';

const router = Router();

router.get('/:projectId/images', listProjectImages);
router.post('/:projectId/images', express.raw({
  type: 'application/octet-stream',
  limit: '8mb'
}), uploadProjectImage);
router.get('/:projectId/images/:imageId/preview', previewProjectImage);
router.get('/:projectId/images/:imageId/download', downloadProjectImage);
router.patch('/:projectId/images/:imageId', updateProjectImage);
router.delete('/:projectId/images/:imageId', softDeleteProjectImage);

export default router;
