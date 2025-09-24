import User from '../models/User.js';
import Post from '../models/Post.js';

export const getUserByUsername = async (req, res) => {
  try {
    const { username } = req.params;
    const user = await User.findOne({ username: username.toLowerCase() }).select('-passwordHash');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const posts = await Post.find({ user: user._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      user,
      stats: { posts: posts.length },
      posts,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const updateAvatar = async (req, res) => {
  try {
    const { avatarUrl } = req.body;
    if (typeof avatarUrl !== 'string' || avatarUrl.length > 2048) {
      return res.status(400).json({ message: 'Invalid avatarUrl' });
    }
    req.user.avatarUrl = avatarUrl.trim();
    await req.user.save();
    return res.json({
      user: {
        id: req.user._id,
        username: req.user.username,
        email: req.user.email,
        createdAt: req.user.createdAt,
        avatarUrl: req.user.avatarUrl,
      },
      message: 'Avatar updated',
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};
