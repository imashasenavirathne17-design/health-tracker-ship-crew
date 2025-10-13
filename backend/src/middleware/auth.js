const jwt = require('jsonwebtoken');

exports.authenticate = (req, res, next) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Unauthorized' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
};

exports.requireRole = (...roles) => (req, res, next) => {
  console.log('User role check:', {
    userRole: (req.user && req.user.role) || 'undefined',
    requiredRoles: roles,
    user: req.user ? { id: req.user.id, email: req.user.email } : 'no user'
  });

  const r = (req.user && req.user.role) || '';
  if (!roles.includes(r)) {
    console.log(`Access denied: user role '${r}' not in required roles ${roles.join(', ')}`);
    return res.status(403).json({ message: 'Forbidden', requiredRoles: roles, userRole: r });
  }
  return next();
};
