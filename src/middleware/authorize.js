const { ROLES } = require('../models/User');


const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}. Your role: ${req.user.role}.`,
      });
    }

    next();
  };
};

const adminOnly = authorize(ROLES.ADMIN);
const analystOrAdmin = authorize(ROLES.ANALYST, ROLES.ADMIN);
const anyRole = authorize(ROLES.VIEWER, ROLES.ANALYST, ROLES.ADMIN);

module.exports = { authorize, adminOnly, analystOrAdmin, anyRole, ROLES };
