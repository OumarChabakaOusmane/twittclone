import { Router } from 'express';
import { listByPost, addToPost, deleteComment, updateComment } from '../controllers/comment.controller.js';
import auth from '../middleware/auth.js';

const router = Router();

// Comments under a post
router.get('/posts/:id/comments', listByPost);
router.post('/posts/:id/comments', auth, addToPost);

// Delete a specific comment
router.delete('/comments/:commentId', auth, deleteComment);
router.patch('/comments/:commentId', auth, updateComment);

export default router;
