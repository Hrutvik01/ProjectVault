import { Router } from 'express';
import {
  listFavorites,
  searchWorkspace,
  setResourceFavorite
} from '../controllers/discovery.controller.js';

const router = Router();

router.get('/search', searchWorkspace);
router.get('/favorites', listFavorites);
router.patch('/resources/:resourceId/favorite', setResourceFavorite);

export default router;
