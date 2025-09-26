import Comment from '../models/Comment.js';
import Post from '../models/Post.js';

export const listByPost = async (req, res) => {
  try {
    const { id } = req.params; // post id
    const page = parseInt(req.query.page, 10) || 0;
    const limit = parseInt(req.query.limit, 10) || 0;

    const base = Comment.find({ post: id })
      .sort({ createdAt: -1 })
      .populate('user', 'username email avatarUrl createdAt')
      .lean();

    let items;
    if (page > 0 && limit > 0) {
      const total = await Comment.countDocuments({ post: id });
      const totalPages = Math.ceil(total / limit);
      items = await base.skip((page - 1) * limit).limit(limit);
      return res.json({ data: items, page, totalPages, total });
    } else {
      items = await base;
      return res.json(items);
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const addToPost = async (req, res) => {
  try {
    const { id } = req.params; // post id
    const { content } = req.body;
    if (!content || !content.trim()) return res.status(400).json({ message: 'Content is required' });
    if (content.trim().length > 280) return res.status(400).json({ message: 'Content exceeds 280 characters' });

    const post = await Post.findById(id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const comment = await Comment.create({ content: content.trim(), user: req.user._id, post: id });
    await Post.findByIdAndUpdate(id, { $inc: { commentsCount: 1 } });
    const populated = await comment.populate('user', 'username email avatarUrl createdAt');
    return res.status(201).json(populated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const c = await Comment.findById(commentId);
    if (!c) return res.status(404).json({ message: 'Comment not found' });
    if (String(c.user) !== String(req.user._id)) return res.status(403).json({ message: 'Not allowed' });
    await c.deleteOne();
    await Post.findByIdAndUpdate(c.post, { $inc: { commentsCount: -1 } });
    return res.json({ message: 'Deleted' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;
    if (!content || !content.trim()) return res.status(400).json({ message: 'Content is required' });
    if (content.trim().length > 280) return res.status(400).json({ message: 'Content exceeds 280 characters' });
    const c = await Comment.findById(commentId);
    if (!c) return res.status(404).json({ message: 'Comment not found' });
    if (String(c.user) !== String(req.user._id)) return res.status(403).json({ message: 'Not allowed' });
    c.content = content.trim();
    await c.save();
    const populated = await c.populate('user', 'username email avatarUrl createdAt');
    return res.json(populated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};
