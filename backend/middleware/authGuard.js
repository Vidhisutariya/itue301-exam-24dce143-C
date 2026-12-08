const jwt = require('jsonwebtoken');

/**
 * Verifies Bearer JWT token and attaches req.user = { id, role }.
 */
const authGuard = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required: missing or invalid Bearer token',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id, role: decoded.role };
    return next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Authentication failed: token has expired'
        : 'Authentication failed: invalid token';
    return res.status(401).json({ success: false, message });
  }
};

module.exports = authGuard;
