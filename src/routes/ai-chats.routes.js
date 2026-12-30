import { Router } from 'express';
import {
  createProjectAiChat,
  listProjectAiChats,
  softDeleteProjectAiChat,
  updateProjectAiChat
} from '../controllers/ai-chats.controller.js';

const router = Router();

router.get('/:projectId/chats', listProjectAiChats);
router.post('/:projectId/chats', createProjectAiChat);
router.patch('/:projectId/chats/:chatId', updateProjectAiChat);
router.delete('/:projectId/chats/:chatId', softDeleteProjectAiChat);

export default router;
