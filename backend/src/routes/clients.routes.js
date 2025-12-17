import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb, saveDatabase } from '../config/database.js';
import { authenticate, authorize, checkOwnership } from '../middleware/auth.middleware.js';
import { validateRequest, createClientSchema, updateClientSchema, idParamSchema } from '../middleware/validate.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/clients
 * Get all clients with filtering and pagination
 */
router.get('/', authorize('admin'), (req, res) => {
  try {
    const db = getDb();
    const { 
      search, payment_status, payment_method,
      min_amount, max_amount, due_from, due_to,
      sort = 'updated_at', order = 'desc', 
      page = 1, limit = 50 
    } = req.query;
    const userId = req.user.id;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE user_id = ?';
    const params = [userId];

    // Search filter
    if (search) {
      whereClause += ' AND (company_name LIKE ? OR project_name LIKE ? OR invoice_number LIKE ? OR contact_person LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    // Payment status filter (supports multiple values)
    if (payment_status) {
      const statuses = payment_status.split(',');
      whereClause += ` AND payment_status IN (${statuses.map(() => '?').join(',')})`;
      params.push(...statuses);
    }

    // Payment method filter
    if (payment_method) {
      const methods = payment_method.split(',');
      whereClause += ` AND payment_method IN (${methods.map(() => '?').join(',')})`;
      params.push(...methods);
    }

    // Amount range filter
    if (min_amount) {
      whereClause += ' AND amount >= ?';
      params.push(parseFloat(min_amount));
    }
    if (max_amount) {
      whereClause += ' AND amount <= ?';
      params.push(parseFloat(max_amount));
    }

    // Due date range filter
    if (due_from) {
      whereClause += ' AND due_date >= ?';
      params.push(due_from);
    }
    if (due_to) {
      whereClause += ' AND due_date <= ?';
      params.push(due_to);
    }

    // Validate sort column
    const allowedSorts = ['created_at', 'updated_at', 'company_name', 'project_name', 'amount', 'payment_status', 'due_date'];
    const sortColumn = allowedSorts.includes(sort) ? sort : 'updated_at';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM clients ${whereClause}`;
    const countResult = db.prepare(countQuery).get(...params);
    const total = countResult?.total || 0;

    // Get clients
    const query = `
      SELECT *
      FROM clients
      ${whereClause}
      ORDER BY ${sortColumn} ${sortOrder}
      LIMIT ? OFFSET ?
    `;
    const clients = db.prepare(query).all(...params, parseInt(limit), parseInt(offset));

    res.json({
      success: true,
      data: {
        clients,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get clients',
      code: 'GET_CLIENTS_ERROR'
    });
  }
});

/**
 * GET /api/clients/stats
 * Get financial statistics for dashboard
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
          totalIncome: 0,
          pendingIncome: 0,
          outstandingIncome: 0,
          totalClients: 0,
          byPaymentStatus: [],
          monthlyIncome: [],
          overdueCount: 0,
          thisMonthIncome: 0,
          lastMonthIncome: 0
        }
      });
    }

    // Total paid income
    const totalIncomeResult = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as totalIncome 
      FROM clients WHERE user_id = ? AND payment_status = 'sudah_bayar'
    `).get(userId);
    const totalIncome = totalIncomeResult?.totalIncome || 0;

    // Pending income
    const pendingIncomeResult = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as pendingIncome 
      FROM clients WHERE user_id = ? AND payment_status = 'pending'
    `).get(userId);
    const pendingIncome = pendingIncomeResult?.pendingIncome || 0;

    // Outstanding (belum_bayar) income
    const outstandingIncomeResult = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as outstandingIncome 
      FROM clients WHERE user_id = ? AND payment_status = 'belum_bayar'
    `).get(userId);
    const outstandingIncome = outstandingIncomeResult?.outstandingIncome || 0;

    // Total clients
    const totalClientsResult = db.prepare(`
      SELECT COUNT(*) as totalClients FROM clients WHERE user_id = ?
    `).get(userId);
    const totalClients = totalClientsResult?.totalClients || 0;

    // Income by payment status
    const byPaymentStatus = db.prepare(`
      SELECT payment_status as status, COUNT(*) as count, COALESCE(SUM(amount), 0) as total
      FROM clients WHERE user_id = ?
      GROUP BY payment_status
    `).all(userId);

    // This month income (paid)
    const thisMonthIncomeResult = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as thisMonthIncome 
      FROM clients 
      WHERE user_id = ? 
        AND payment_status = 'sudah_bayar'
        AND strftime('%Y-%m', payment_date) = strftime('%Y-%m', 'now')
    `).get(userId);
    const thisMonthIncome = thisMonthIncomeResult?.thisMonthIncome || 0;

    // Last month income (paid)
    const lastMonthIncomeResult = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as lastMonthIncome 
      FROM clients 
      WHERE user_id = ? 
        AND payment_status = 'sudah_bayar'
        AND strftime('%Y-%m', payment_date) = strftime('%Y-%m', 'now', '-1 month')
    `).get(userId);
    const lastMonthIncome = lastMonthIncomeResult?.lastMonthIncome || 0;

    // Overdue count (unpaid and past due date)
    const overdueCountResult = db.prepare(`
      SELECT COUNT(*) as overdueCount 
      FROM clients 
      WHERE user_id = ? 
        AND payment_status IN ('belum_bayar', 'pending')
        AND due_date < date('now')
    `).get(userId);
    const overdueCount = overdueCountResult?.overdueCount || 0;

    // Monthly income (last 12 months)
    const monthlyIncome = db.prepare(`
      SELECT 
        strftime('%Y-%m', payment_date) as month,
        COALESCE(SUM(amount), 0) as total
      FROM clients 
      WHERE user_id = ? 
        AND payment_status = 'sudah_bayar'
        AND payment_date >= date('now', '-12 months')
      GROUP BY strftime('%Y-%m', payment_date)
      ORDER BY month ASC
    `).all(userId);

    res.json({
      success: true,
      data: {
        totalIncome,
        pendingIncome,
        outstandingIncome,
        totalClients,
        byPaymentStatus,
        monthlyIncome,
        overdueCount,
        thisMonthIncome,
        lastMonthIncome
      }
    });
  } catch (error) {
    console.error('Get client stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get client statistics',
      code: 'GET_STATS_ERROR'
    });
  }
});

/**
 * GET /api/clients/:id
 * Get single client by ID
 */
router.get('/:id', authorize('admin'), validateRequest({ params: idParamSchema }), checkOwnership('client'), (req, res) => {
  try {
    const db = getDb();
    const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);

    res.json({
      success: true,
      data: client
    });
  } catch (error) {
    console.error('Get client error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get client',
      code: 'GET_CLIENT_ERROR'
    });
  }
});

/**
 * POST /api/clients
 * Create a new client
 */
router.post('/', authorize('admin'), validateRequest({ body: createClientSchema }), (req, res) => {
  try {
    const db = getDb();
    const {
      company_name, contact_person, email, phone,
      project_name, amount, payment_status, payment_method,
      invoice_number, payment_date, due_date, description
    } = req.body;
    
    const id = uuidv4();
    const userId = req.user.id;

    db.prepare(`
      INSERT INTO clients (
        id, user_id, company_name, contact_person, email, phone,
        project_name, amount, payment_status, payment_method,
        invoice_number, payment_date, due_date, description,
        created_at, updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).run(
      id, userId, company_name, contact_person || '', email || '', phone || '',
      project_name, amount, payment_status || 'belum_bayar', payment_method || null,
      invoice_number || '', payment_date || null, due_date || null, description || ''
    );

    saveDatabase();

    const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);

    res.status(201).json({
      success: true,
      data: client
    });
  } catch (error) {
    console.error('Create client error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create client',
      code: 'CREATE_CLIENT_ERROR'
    });
  }
});

/**
 * PUT /api/clients/:id
 * Update a client
 */
router.put('/:id', authorize('admin'), validateRequest({ params: idParamSchema, body: updateClientSchema }), checkOwnership('client'), (req, res) => {
  try {
    const db = getDb();
    const {
      company_name, contact_person, email, phone,
      project_name, amount, payment_status, payment_method,
      invoice_number, payment_date, due_date, description
    } = req.body;
    const clientId = req.params.id;

    // Build update query dynamically
    const updates = [];
    const params = [];

    const fields = {
      company_name, contact_person, email, phone,
      project_name, amount, payment_status, payment_method,
      invoice_number, payment_date, due_date, description
    };

    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) {
        updates.push(`${key} = ?`);
        params.push(value === '' ? null : value);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No fields to update',
        code: 'NO_UPDATE_FIELDS'
      });
    }

    updates.push("updated_at = datetime('now')");
    params.push(clientId);

    db.prepare(`UPDATE clients SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    saveDatabase();

    const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId);

    res.json({
      success: true,
      data: client
    });
  } catch (error) {
    console.error('Update client error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update client',
      code: 'UPDATE_CLIENT_ERROR'
    });
  }
});

/**
 * DELETE /api/clients/:id
 * Delete a client
 */
router.delete('/:id', authorize('admin'), validateRequest({ params: idParamSchema }), checkOwnership('client'), (req, res) => {
  try {
    const db = getDb();
    db.prepare('DELETE FROM clients WHERE id = ?').run(req.params.id);
    saveDatabase();

    res.json({
      success: true,
      message: 'Client deleted successfully'
    });
  } catch (error) {
    console.error('Delete client error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete client',
      code: 'DELETE_CLIENT_ERROR'
    });
  }
});

export default router;
