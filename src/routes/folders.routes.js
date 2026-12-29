import { Router } from 'express';
import {
  createFolder,
  deleteFolder,
  listFolders,
  updateFolder
} from '../controllers/folders.controller.js';

const router = Router({ mergeParams: true });

router.get('/', listFolders);
router.post('/', createFolder);
router.patch('/:folderId', updateFolder);
router.delete('/:folderId', deleteFolder);

export default router;
