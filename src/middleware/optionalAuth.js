import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Attach req.user if a valid Bearer token is present; otherwise continue without error
const optionalAuth = async (req, _res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return next();
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'devsecret');
    const user = await User.findById(decoded.id).select('-passwordHash');
    if (user) req.user = user;
    return next();
  } catch (_err) {
    return next();
  }
};

export default optionalAuth;
