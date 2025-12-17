import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb, saveDatabase } from '../config/database.js';
import { authenticate, authorize, checkOwnership } from '../middleware/auth.middleware.js';
import { validateRequest, createProjectSchema, updateProjectSchema, idParamSchema } from '../middleware/validate.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/projects
 * Get all projects with filtering and pagination
 */
router.get('/', authorize('admin'), (req, res) => {
  try {
    const db = getDb();
    const { 
      search, status, language, priority, 
      sort = 'updated_at', order = 'desc', 
      page = 1, limit = 50 
    } = req.query;
    const userId = req.user.id;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE user_id = ?';
    const params = [userId];

    // Search filter
    if (search) {
      whereClause += ' AND (name LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    // Status filter (supports multiple values)
    if (status) {
      const statuses = status.split(',');
      whereClause += ` AND status IN (${statuses.map(() => '?').join(',')})`;
      params.push(...statuses);
    }

    // Language filter (supports multiple values)
    if (language) {
      const languages = language.split(',');
      whereClause += ` AND programming_language IN (${languages.map(() => '?').join(',')})`;
      params.push(...languages);
    }

    // Priority filter
    if (priority) {
      const priorities = priority.split(',');
      whereClause += ` AND priority IN (${priorities.map(() => '?').join(',')})`;
      params.push(...priorities);
    }

    // Validate sort column
    const allowedSorts = ['created_at', 'updated_at', 'name', 'status', 'priority', 'completion_percentage'];
    const sortColumn = allowedSorts.includes(sort) ? sort : 'updated_at';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM projects ${whereClause}`;
    const countResult = db.prepare(countQuery).get(...params);
    const total = countResult?.total || 0;

    // Get projects
    const query = `
      SELECT *
      FROM projects
      ${whereClause}
      ORDER BY ${sortColumn} ${sortOrder}
      LIMIT ? OFFSET ?
    `;
    const projects = db.prepare(query).all(...params, parseInt(limit), parseInt(offset));

    // Parse tags JSON
    const parsedProjects = projects.map(project => ({
      ...project,
      tags: JSON.parse(project.tags || '[]')
    }));

    res.json({
      success: true,
      data: {
        projects: parsedProjects,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get projects',
      code: 'GET_PROJECTS_ERROR'
    });
  }
});

/**
 * GET /api/projects/stats
 * Get project statistics for dashboard
 */
router.get('/stats', authorize('admin', 'demo'), (req, res) => {
  try {
    const db = getDb();
    // For demo users, get admin's data for demonstration
    let userId;
    if (req.user.role === 'demo') {
      const adminUser = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
      userId = adminUser?.id;
    } else {
      userId = req.user.id;
    }

    if (!userId) {
      return res.json({
        success: true,
        data: {
          total: 0,
          byStatus: [],
          byLanguage: [],
          monthlyCreated: []
        }
      });
    }

    // Total projects
    const totalResult = db.prepare('SELECT COUNT(*) as total FROM projects WHERE user_id = ?').get(userId);
    const total = totalResult?.total || 0;

    // Projects by status
    const byStatus = db.prepare(`
      SELECT status, COUNT(*) as count
      FROM projects WHERE user_id = ?
      GROUP BY status
    `).all(userId);

    // Projects by programming language
    const byLanguage = db.prepare(`
      SELECT programming_language as language, COUNT(*) as count
      FROM projects WHERE user_id = ? AND programming_language IS NOT NULL
      GROUP BY programming_language
      ORDER BY count DESC
    `).all(userId);

    // Projects created per month (last 12 months)
    const monthlyCreated = db.prepare(`
      SELECT 
        strftime('%Y-%m', created_at) as month,
        COUNT(*) as count
      FROM projects 
      WHERE user_id = ? AND created_at >= date('now', '-12 months')
      GROUP BY strftime('%Y-%m', created_at)
      ORDER BY month ASC
    `).all(userId);

    res.json({
      success: true,
      data: {
        total,
        byStatus,
        byLanguage,
        monthlyCreated
      }
    });
  } catch (error) {
    console.error('Get project stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get project statistics',
      code: 'GET_STATS_ERROR'
    });
  }
});

/**
 * GET /api/projects/:id
 * Get single project by ID
 */
router.get('/:id', authorize('admin'), validateRequest({ params: idParamSchema }), checkOwnership('project'), (req, res) => {
  try {
    const db = getDb();
    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);

    res.json({
      success: true,
      data: {
        ...project,
        tags: JSON.parse(project.tags || '[]')
      }
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get project',
      code: 'GET_PROJECT_ERROR'
    });
  }
});

/**
 * POST /api/projects
 * Create a new project
 */
router.post('/', authorize('admin'), validateRequest({ body: createProjectSchema }), (req, res) => {
  try {
    const db = getDb();
    const {
      name, description, programming_language, repository_url, demo_url,
      status, priority, start_date, end_date, completion_percentage, tags
    } = req.body;
    
    const id = uuidv4();
    const userId = req.user.id;

    db.prepare(`
      INSERT INTO projects (
        id, user_id, name, description, programming_language, repository_url, demo_url,
        status, priority, start_date, end_date, completion_percentage, tags,
        created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).run(
      id, userId, name, description || '', programming_language || null,
      repository_url || null, demo_url || null,
      status || 'planning', priority || 'medium',
      start_date || null, end_date || null,
      completion_percentage || 0, JSON.stringify(tags || [])
    );

    saveDatabase();

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);

    res.status(201).json({
      success: true,
      data: {
        ...project,
        tags: JSON.parse(project.tags || '[]')
      }
    });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create project',
      code: 'CREATE_PROJECT_ERROR'
    });
  }
});

/**
 * PUT /api/projects/:id
 * Update a project
 */
router.put('/:id', authorize('admin'), validateRequest({ params: idParamSchema, body: updateProjectSchema }), checkOwnership('project'), (req, res) => {
  try {
    const db = getDb();
    const {
      name, description, programming_language, repository_url, demo_url,
      status, priority, start_date, end_date, completion_percentage, tags
    } = req.body;
    const projectId = req.params.id;

    // Build update query dynamically
    const updates = [];
    const params = [];

    const fields = {
      name, description, programming_language, repository_url, demo_url,
      status, priority, start_date, end_date, completion_percentage
    };

    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) {
        updates.push(`${key} = ?`);
        params.push(value === '' ? null : value);
      }
    }

    if (tags !== undefined) {
      updates.push('tags = ?');
      params.push(JSON.stringify(tags));
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No fields to update',
        code: 'NO_UPDATE_FIELDS'
      });
    }

    updates.push("updated_at = datetime('now')");
    params.push(projectId);

    db.prepare(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    saveDatabase();

    const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);

    res.json({
      success: true,
      data: {
        ...project,
        tags: JSON.parse(project.tags || '[]')
      }
    });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update project',
      code: 'UPDATE_PROJECT_ERROR'
    });
  }
});

/**
 * DELETE /api/projects/:id
 * Delete a project
 */
router.delete('/:id', authorize('admin'), validateRequest({ params: idParamSchema }), checkOwnership('project'), (req, res) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    saveDatabase();

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete project',
      code: 'DELETE_PROJECT_ERROR'
    });
  }
});

export default router;
