import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../config/database.js';
import { authenticate, authorize, checkOwnership } from '../middleware/auth.middleware.js';
import { validateRequest, createNoteSchema, updateNoteSchema, idParamSchema } from '../middleware/validate.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/notes
 * Get all notes for current user with filtering and pagination
 */
router.get('/', authorize('admin'), (req, res) => {
  try {
    const { search, favorite, tag, sort = 'updated_at', order = 'desc', page = 1, limit = 50 } = req.query;
    const userId = req.user.id;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE user_id = ?';
    const params = [userId];

    // Search filter
    if (search) {
      whereClause += ' AND (title LIKE ? OR content LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    // Favorite filter
    if (favorite === 'true') {
      whereClause += ' AND is_favorite = 1';
    }

    // Tag filter
    if (tag) {
      whereClause += ' AND tags LIKE ?';
      params.push(`%"${tag}"%`);
    }

    // Validate sort column
    const allowedSorts = ['created_at', 'updated_at', 'title'];
    const sortColumn = allowedSorts.includes(sort) ? sort : 'updated_at';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM notes ${whereClause}`;
    const { total } = db.prepare(countQuery).get(...params);

    // Get notes
    const query = `
      SELECT id, title, content, is_favorite, tags, created_at, updated_at
      FROM notes
      ${whereClause}
      ORDER BY ${sortColumn} ${sortOrder}
      LIMIT ? OFFSET ?
    `;
    const notes = db.prepare(query).all(...params, limit, offset);

    // Parse tags JSON
    const parsedNotes = notes.map(note => ({
      ...note,
      is_favorite: Boolean(note.is_favorite),
      tags: JSON.parse(note.tags || '[]')
    }));

    res.json({
      success: true,
      data: {
        notes: parsedNotes,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get notes error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get notes',
      code: 'GET_NOTES_ERROR'
    });
  }
});

/**
 * GET /api/notes/:id
 * Get single note by ID
 */
router.get('/:id', authorize('admin'), validateRequest({ params: idParamSchema }), checkOwnership('note'), (req, res) => {
  try {
    const note = db.prepare(`
      SELECT id, title, content, is_favorite, tags, created_at, updated_at
      FROM notes WHERE id = ?
    `).get(req.params.id);

    res.json({
      success: true,
      data: {
        ...note,
        is_favorite: Boolean(note.is_favorite),
        tags: JSON.parse(note.tags || '[]')
      }
    });
  } catch (error) {
    console.error('Get note error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get note',
      code: 'GET_NOTE_ERROR'
    });
  }
});

/**
 * POST /api/notes
 * Create a new note
 */
router.post('/', authorize('admin'), validateRequest({ body: createNoteSchema }), (req, res) => {
  try {
    const { title, content, is_favorite, tags } = req.body;
    const id = uuidv4();
    const userId = req.user.id;

    db.prepare(`
      INSERT INTO notes (id, user_id, title, content, is_favorite, tags, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).run(id, userId, title, content || '', is_favorite ? 1 : 0, JSON.stringify(tags || []));

    const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);

    res.status(201).json({
      success: true,
      data: {
        ...note,
        is_favorite: Boolean(note.is_favorite),
        tags: JSON.parse(note.tags || '[]')
      }
    });
  } catch (error) {
    console.error('Create note error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create note',
      code: 'CREATE_NOTE_ERROR'
    });
  }
});

/**
 * PUT /api/notes/:id
 * Update a note
 */
router.put('/:id', authorize('admin'), validateRequest({ params: idParamSchema, body: updateNoteSchema }), checkOwnership('note'), (req, res) => {
  try {
    const { title, content, is_favorite, tags } = req.body;
    const noteId = req.params.id;

    // Build update query dynamically
    const updates = [];
    const params = [];

    if (title !== undefined) {
      updates.push('title = ?');
      params.push(title);
    }
    if (content !== undefined) {
      updates.push('content = ?');
      params.push(content);
    }
    if (is_favorite !== undefined) {
      updates.push('is_favorite = ?');
      params.push(is_favorite ? 1 : 0);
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
    params.push(noteId);

    db.prepare(`UPDATE notes SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(noteId);

    res.json({
      success: true,
      data: {
        ...note,
        is_favorite: Boolean(note.is_favorite),
        tags: JSON.parse(note.tags || '[]')
      }
    });
  } catch (error) {
    console.error('Update note error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update note',
      code: 'UPDATE_NOTE_ERROR'
    });
  }
});

/**
 * DELETE /api/notes/:id
 * Delete a note
 */
router.delete('/:id', authorize('admin'), validateRequest({ params: idParamSchema }), checkOwnership('note'), (req, res) => {
  try {
    db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);

    res.json({
      success: true,
      message: 'Note deleted successfully'
    });
  } catch (error) {
    console.error('Delete note error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete note',
      code: 'DELETE_NOTE_ERROR'
    });
  }
});

/**
 * GET /api/notes/tags/all
 * Get all unique tags
 */
router.get('/tags/all', authorize('admin'), (req, res) => {
  try {
    const notes = db.prepare('SELECT tags FROM notes WHERE user_id = ?').all(req.user.id);
    
    const allTags = new Set();
    notes.forEach(note => {
      const tags = JSON.parse(note.tags || '[]');
      tags.forEach(tag => allTags.add(tag));
    });

    res.json({
      success: true,
      data: Array.from(allTags).sort()
    });
  } catch (error) {
    console.error('Get tags error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get tags',
      code: 'GET_TAGS_ERROR'
    });
  }
});

export default router;
