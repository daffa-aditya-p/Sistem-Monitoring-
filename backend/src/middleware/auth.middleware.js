import jwt from 'jsonwebtoken';
import { getDb } from '../config/database.js';

/**
 * Middleware to authenticate JWT tokens
 */
export function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Access token required',
        code: 'AUTH_TOKEN_MISSING'
      });
    }

    const token = authHeader.split(' ')[1];
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from database
    const db = getDb();
    const user = db.prepare('SELECT id, email, name, role FROM users WHERE id = ?').get(decoded.userId);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Token expired',
        code: 'TOKEN_EXPIRED'
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: 'Invalid token',
        code: 'INVALID_TOKEN'
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Authentication failed',
      code: 'AUTH_ERROR'
    });
  }
}

/**
 * Middleware to authorize based on user role
 * @param {string[]} allowedRoles - Array of allowed roles
 */
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions',
        code: 'FORBIDDEN',
        details: {
          required: allowedRoles,
          current: req.user.role
        }
      });
    }

    next();
  };
}

/**
 * Middleware to check resource ownership
 */
export function checkOwnership(resourceType) {
  return async (req, res, next) => {
    try {
      const db = getDb();
      const resourceId = req.params.id;
      const userId = req.user.id;

      let query;
      switch (resourceType) {
        case 'note':
          query = db.prepare('SELECT user_id FROM notes WHERE id = ?');
          break;
        case 'project':
          query = db.prepare('SELECT user_id FROM projects WHERE id = ?');
          break;
        case 'client':
          query = db.prepare('SELECT user_id FROM clients WHERE id = ?');
          break;
        default:
          return res.status(400).json({
            success: false,
            error: 'Invalid resource type',
            code: 'INVALID_RESOURCE'
          });
      }

      const resource = query.get(resourceId);

      if (!resource) {
        return res.status(404).json({
          success: false,
          error: `${resourceType.charAt(0).toUpperCase() + resourceType.slice(1)} not found`,
          code: 'NOT_FOUND'
        });
      }

      if (resource.user_id !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied - not owner',
          code: 'NOT_OWNER'
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        error: 'Ownership check failed',
        code: 'OWNERSHIP_CHECK_ERROR'
      });
    }
  };
}
