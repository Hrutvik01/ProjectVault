import { Router } from 'express';
import express from 'express';
import {
  downloadProjectDocument,
  previewProjectDocument,
  listProjectDocuments,
  softDeleteProjectDocument,
  updateProjectDocument,
  uploadProjectDocument
} from '../controllers/documents.controller.js';

const router = Router();

router.get('/:projectId/documents', listProjectDocuments);
router.post('/:projectId/documents', express.raw({
  type: 'application/octet-stream',
  limit: '4mb'
}), uploadProjectDocument);
router.get('/:projectId/documents/:documentId/preview', previewProjectDocument);
router.get('/:projectId/documents/:documentId/download', downloadProjectDocument);
router.patch('/:projectId/documents/:documentId', updateProjectDocument);
router.delete('/:projectId/documents/:documentId', softDeleteProjectDocument);

export default router;
