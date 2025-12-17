import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { getDb, saveDatabase } from '../config/database.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateRequest, loginSchema, refreshTokenSchema } from '../middleware/validate.middleware.js';

const router = express.Router();

/**
 * Generate JWT tokens
 */
function generateTokens(userId) {
  const accessToken = jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );

  const refreshToken = jwt.sign(
    { userId, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );

  return { accessToken, refreshToken };
}

/**
 * Store refresh token in database
 */
function storeRefreshToken(userId, token) {
  const db = getDb();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  db.prepare(`
    INSERT INTO refresh_tokens (id, user_id, token, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(uuidv4(), userId, token, expiresAt.toISOString());
  saveDatabase();
}

/**
 * POST /api/auth/login
 * Authenticate user and return tokens
 */
router.post('/login', validateRequest({ body: loginSchema }), (req, res) => {
  try {
    const db = getDb();
    const { email, password } = req.body;

    // Find user by email
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS'
      });
    }

    // Verify password
    const isValidPassword = bcrypt.compareSync(password, user.password);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS'
      });
    }

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user.id);

    // Store refresh token
    storeRefreshToken(user.id, refreshToken);

    // Return user data and tokens
    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          avatar_url: user.avatar_url
        },
        accessToken,
        refreshToken,
        expiresIn: 900 // 15 minutes in seconds
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed',
      code: 'LOGIN_ERROR'
    });
  }
});

/**
 * POST /api/auth/refresh
 * Refresh access token using refresh token
 */
router.post('/refresh', validateRequest({ body: refreshTokenSchema }), (req, res) => {
  try {
    const db = getDb();
    const { refreshToken } = req.body;

    // Verify refresh token
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (error) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired refresh token',
        code: 'INVALID_REFRESH_TOKEN'
      });
    }

    // Check if token exists in database
    const storedToken = db.prepare(`
      SELECT * FROM refresh_tokens 
      WHERE token = ? AND user_id = ? AND expires_at > datetime('now')
    `).get(refreshToken, decoded.userId);

    if (!storedToken) {
      return res.status(401).json({
        success: false,
        error: 'Refresh token not found or expired',
        code: 'REFRESH_TOKEN_INVALID'
      });
    }

    // Get user
    const user = db.prepare('SELECT id, email, name, role, avatar_url FROM users WHERE id = ?').get(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    // Delete old refresh token
    db.prepare('DELETE FROM refresh_tokens WHERE id = ?').run(storedToken.id);

    // Generate new tokens
    const tokens = generateTokens(user.id);

    // Store new refresh token
    storeRefreshToken(user.id, tokens.refreshToken);
    saveDatabase();

    res.json({
      success: true,
      data: {
        user,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: 900
      }
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({
      success: false,
      error: 'Token refresh failed',
      code: 'REFRESH_ERROR'
    });
  }
});

/**
 * POST /api/auth/logout
 * Invalidate refresh token
 */
router.post('/logout', authenticate, (req, res) => {
  try {
    const db = getDb();
    // Delete all refresh tokens for user
    db.prepare('DELETE FROM refresh_tokens WHERE user_id = ?').run(req.user.id);
    saveDatabase();

    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      error: 'Logout failed',
      code: 'LOGOUT_ERROR'
    });
  }
});

/**
 * GET /api/auth/me
 * Get current authenticated user
 */
router.get('/me', authenticate, (req, res) => {
  try {
    const db = getDb();
    const user = db.prepare(`
      SELECT id, email, name, role, avatar_url, created_at, updated_at 
      FROM users WHERE id = ?
    `).get(req.user.id);

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get user',
      code: 'GET_USER_ERROR'
    });
  }
});

export default router;
