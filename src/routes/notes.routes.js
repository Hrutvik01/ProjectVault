import { Router } from 'express';
import {
  createProjectNote,
  exportProjectNote,
  getProjectNote,
  listProjectNotes,
  softDeleteProjectNote,
  updateProjectNote
} from '../controllers/notes.controller.js';

const router = Router();

router.get('/:projectId/notes', listProjectNotes);
router.post('/:projectId/notes', createProjectNote);
router.get('/:projectId/notes/:noteId/export', exportProjectNote);
router.get('/:projectId/notes/:noteId', getProjectNote);
router.patch('/:projectId/notes/:noteId', updateProjectNote);
router.delete('/:projectId/notes/:noteId', softDeleteProjectNote);

export default router;
