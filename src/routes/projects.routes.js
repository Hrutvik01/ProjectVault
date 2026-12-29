import { Router } from 'express';
import {
  createProject,
  deleteProject,
  listProjects,
  setProjectFavorite,
  updateProject
} from '../controllers/projects.controller.js';

const router = Router();

router.get('/', listProjects);
router.post('/', createProject);
router.patch('/:projectId', updateProject);
router.patch('/:projectId/favorite', setProjectFavorite);
router.delete('/:projectId', deleteProject);

export default router;
