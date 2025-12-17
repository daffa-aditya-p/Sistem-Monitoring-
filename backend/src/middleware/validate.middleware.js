import { z } from 'zod';

/**
 * Middleware factory for request validation using Zod schemas
 * @param {Object} schemas - Object containing body, query, and params schemas
 */
export function validateRequest(schemas) {
  return (req, res, next) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query);
      }
      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(422).json({
          success: false,
          error: 'Validation failed',
          code: 'VALIDATION_ERROR',
          details: error.errors.map(e => ({
            field: e.path.join('.'),
            message: e.message,
            code: e.code
          }))
        });
      }
      next(error);
    }
  };
}

// ========== Auth Schemas ==========
export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required')
});

// ========== Notes Schemas ==========
export const createNoteSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title must be 200 characters or less'),
  content: z.string().optional().default(''),
  is_favorite: z.boolean().optional().default(false),
  tags: z.array(z.string()).optional().default([])
});

export const updateNoteSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title must be 200 characters or less').optional(),
  content: z.string().optional(),
  is_favorite: z.boolean().optional(),
  tags: z.array(z.string()).optional()
});

// ========== Projects Schemas ==========
const programmingLanguages = ['PHP', 'JavaScript', 'TypeScript', 'Python', 'Java', 'Go', 'Rust', 'C++', 'C#', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Other'];
const projectStatuses = ['planning', 'in_progress', 'completed', 'on_hold', 'cancelled'];
const projectPriorities = ['low', 'medium', 'high', 'urgent'];

export const createProjectSchema = z.object({
  name: z.string().min(1, 'Name is required').max(150, 'Name must be 150 characters or less'),
  description: z.string().optional().default(''),
  programming_language: z.enum(programmingLanguages).optional(),
  repository_url: z.string().url('Invalid URL').optional().or(z.literal('')),
  demo_url: z.string().url('Invalid URL').optional().or(z.literal('')),
  status: z.enum(projectStatuses).optional().default('planning'),
  priority: z.enum(projectPriorities).optional().default('medium'),
  start_date: z.string().optional().nullable(),
  end_date: z.string().optional().nullable(),
  completion_percentage: z.number().min(0).max(100).optional().default(0),
  tags: z.array(z.string()).optional().default([])
});

export const updateProjectSchema = createProjectSchema.partial();

// ========== Clients Schemas ==========
const paymentStatuses = ['belum_bayar', 'pending', 'sudah_bayar'];
const paymentMethods = ['bank_transfer', 'e_wallet', 'cash', 'crypto', 'other'];

export const createClientSchema = z.object({
  company_name: z.string().min(1, 'Company name is required'),
  contact_person: z.string().optional().default(''),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional().default(''),
  project_name: z.string().min(1, 'Project name is required'),
  amount: z.number().min(0, 'Amount must be positive'),
  payment_status: z.enum(paymentStatuses).optional().default('belum_bayar'),
  payment_method: z.enum(paymentMethods).optional().nullable(),
  invoice_number: z.string().optional().default(''),
  payment_date: z.string().optional().nullable(),
  due_date: z.string().optional().nullable(),
  description: z.string().optional().default('')
});

export const updateClientSchema = createClientSchema.partial();

// ========== Query Schemas ==========
export const paginationSchema = z.object({
  page: z.string().transform(val => parseInt(val) || 1).optional(),
  limit: z.string().transform(val => Math.min(parseInt(val) || 20, 100)).optional(),
  search: z.string().optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional()
});

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid ID format')
});
