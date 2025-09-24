import { Router } from 'express';
import { getUserByUsername, updateAvatar } from '../controllers/user.controller.js';
import auth from '../middleware/auth.js';

const router = Router();

router.get('/:username', getUserByUsername);
router.put('/me/avatar', auth, updateAvatar);

export default router;
