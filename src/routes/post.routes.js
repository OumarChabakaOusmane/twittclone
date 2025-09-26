import { Router } from 'express';
import { listPosts, createPost, deletePost, likePost, unlikePost, updatePost } from '../controllers/post.controller.js';
import auth from '../middleware/auth.js';
import optionalAuth from '../middleware/optionalAuth.js';

const router = Router();

router.get('/', optionalAuth, listPosts);
router.post('/', auth, createPost);
router.put('/:id', auth, updatePost);
router.delete('/:id', auth, deletePost);
router.patch('/:id', auth, updatePost);
router.post('/:id/like', auth, likePost);
router.delete('/:id/like', auth, unlikePost);

export default router;
