import Post from '../models/Post.js';
import Like from '../models/Like.js';
import User from '../models/User.js';

export const listPosts = async (req, res) => {
  try {
    const { q } = req.query;
    const page = parseInt(req.query.page, 10) || 0;
    const limit = parseInt(req.query.limit, 10) || 0;
    let criteria = {};
    if (q && q.trim()) {
      const regex = new RegExp(q.trim(), 'i');
      const matchedUsers = await User.find({ username: regex }).select('_id').lean();
      const userIds = matchedUsers.map(u => u._id);
      criteria = { $or: [ { content: regex }, { user: { $in: userIds } } ] };
    }

    const query = Post.find(criteria).sort({ createdAt: -1 }).populate('user', 'username email createdAt avatarUrl').lean();

    let posts;
    let total = 0;
    let totalPages = 0;
    if (page > 0 && limit > 0) {
      total = await Post.countDocuments(criteria);
      totalPages = Math.ceil(total / limit);
      posts = await query.skip((page - 1) * limit).limit(limit);
    } else {
      posts = await query;
    }

    if (req.user) {
      const userLikes = await Like.find({ user: req.user._id, post: { $in: posts.map(p => p._id) } }).lean();
      const likedSet = new Set(userLikes.map(l => String(l.post)));
      const withLiked = posts.map(p => ({ ...p, likedByMe: likedSet.has(String(p._id)) }));
      if (page > 0 && limit > 0) {
        return res.json({ data: withLiked, page, totalPages, total });
      }
      return res.json(withLiked);
    }

    if (page > 0 && limit > 0) {
      return res.json({ data: posts, page, totalPages, total });
    }
    return res.json(posts);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const createPost = async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || content.trim().length === 0) {
      return res.status(400).json({ message: 'Content is required' });
    }
    if (content.length > 280) {
      return res.status(400).json({ message: 'Content exceeds 280 characters' });
    }
    const post = await Post.create({ content: content.trim(), user: req.user._id });
    const populated = await post.populate('user', 'username email createdAt avatarUrl');
    return res.status(201).json(populated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const deletePost = async (req, res) => {
  try {
    const { id } = req.params;
    const post = await Post.findById(id);
    
    if (!post) {
      return res.status(404).json({ message: 'Publication non trouvée' });
    }

    if (String(post.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Non autorisé à supprimer cette publication' });
    }

    await Like.deleteMany({ post: post._id });
    
    await post.deleteOne();
    
    return res.json({ message: 'Publication supprimée avec succès' });
    
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Erreur lors de la suppression de la publication' });
  }
};

export const updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    if (!content || !content.trim()) return res.status(400).json({ message: 'Content is required' });
    if (content.trim().length > 280) return res.status(400).json({ message: 'Content exceeds 280 characters' });

    const post = await Post.findById(id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (String(post.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    post.content = content.trim();
    await post.save();
    const populated = await post.populate('user', 'username email createdAt avatarUrl');
    return res.json(populated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const likePost = async (req, res) => {
  try {
    const { id } = req.params;
    const exists = await Like.findOne({ user: req.user._id, post: id });
    if (exists) return res.status(200).json({ message: 'Already liked' });

    await Like.create({ user: req.user._id, post: id });
    await Post.findByIdAndUpdate(id, { $inc: { likesCount: 1 } });
    return res.status(201).json({ message: 'Liked' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const unlikePost = async (req, res) => {
  try {
    const { id } = req.params;
    const removed = await Like.findOneAndDelete({ user: req.user._id, post: id });
    if (removed) {
      await Post.findByIdAndUpdate(id, { $inc: { likesCount: -1 } });
    }
    return res.json({ message: 'Unliked' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ message: 'Le contenu est requis' });
    }
    if (content.length > 280) {
      return res.status(400).json({ message: 'Le contenu ne doit pas dépasser 280 caractères' });
    }

    const post = await Post.findById(id);
    
    if (!post) {
      return res.status(404).json({ message: 'Publication non trouvée' });
    }

    if (String(post.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Non autorisé à modifier cette publication' });
    }

    post.content = content.trim();
    post.updatedAt = new Date();
    await post.save();

    const updatedPost = await Post.findById(id).populate('user', 'username email createdAt avatarUrl');
    return res.json(updatedPost);

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur' });
  }
};
