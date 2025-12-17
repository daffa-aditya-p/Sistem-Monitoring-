import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../database.sqlite');
const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

/**
 * Initialize database tables and seed data
 */
export function initializeDatabase() {
  // Create Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT CHECK(role IN ('admin', 'demo')) NOT NULL DEFAULT 'demo',
      avatar_url TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );
    
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
  `);

  // Create Notes table
  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL CHECK(length(title) <= 200),
      content TEXT,
      is_favorite INTEGER DEFAULT 0,
      tags TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    
    CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
    CREATE INDEX IF NOT EXISTS idx_notes_favorite ON notes(is_favorite);
    CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(created_at);
  `);

  // Create Projects table
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL CHECK(length(name) <= 150),
      description TEXT,
      programming_language TEXT CHECK(programming_language IN ('PHP', 'JavaScript', 'TypeScript', 'Python', 'Java', 'Go', 'Rust', 'C++', 'C#', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Other')),
      repository_url TEXT,
      demo_url TEXT,
      status TEXT CHECK(status IN ('planning', 'in_progress', 'completed', 'on_hold', 'cancelled')) DEFAULT 'planning',
      priority TEXT CHECK(priority IN ('low', 'medium', 'high', 'urgent')) DEFAULT 'medium',
      start_date TEXT,
      end_date TEXT,
      completion_percentage INTEGER DEFAULT 0 CHECK(completion_percentage >= 0 AND completion_percentage <= 100),
      tags TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    
    CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
    CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
    CREATE INDEX IF NOT EXISTS idx_projects_language ON projects(programming_language);
    CREATE INDEX IF NOT EXISTS idx_projects_priority ON projects(priority);
    CREATE INDEX IF NOT EXISTS idx_projects_created_at ON projects(created_at);
  `);

  // Create Clients table
  db.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      company_name TEXT NOT NULL,
      contact_person TEXT,
      email TEXT,
      phone TEXT,
      project_name TEXT NOT NULL,
      amount REAL NOT NULL CHECK(amount >= 0),
      payment_status TEXT CHECK(payment_status IN ('belum_bayar', 'pending', 'sudah_bayar')) DEFAULT 'belum_bayar',
      payment_method TEXT CHECK(payment_method IN ('bank_transfer', 'e_wallet', 'cash', 'crypto', 'other')),
      invoice_number TEXT,
      payment_date TEXT,
      due_date TEXT,
      description TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    
    CREATE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id);
    CREATE INDEX IF NOT EXISTS idx_clients_payment_status ON clients(payment_status);
    CREATE INDEX IF NOT EXISTS idx_clients_due_date ON clients(due_date);
    CREATE INDEX IF NOT EXISTS idx_clients_created_at ON clients(created_at);
  `);

  // Create Refresh Tokens table
  db.exec(`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    
    CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
    CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token);
  `);

  // Seed default users if they don't exist
  seedDefaultUsers();
  
  // Only seed sample data if explicitly enabled (for development/demo)
  if (process.env.SEED_SAMPLE_DATA === 'true') {
    seedSampleData();
  }
}

/**
 * Seed default admin and demo users
 */
function seedDefaultUsers() {
  const checkUser = db.prepare('SELECT id FROM users WHERE email = ?');
  const insertUser = db.prepare(`
    INSERT INTO users (id, email, password, name, role, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))
  `);

  // Admin user
  const adminExists = checkUser.get('daffaaditya@daffadev.my.id');
  if (!adminExists) {
    const adminPassword = bcrypt.hashSync('daffajago123', 12);
    insertUser.run(
      uuidv4(),
      'daffaaditya@daffadev.my.id',
      adminPassword,
      'Daffa Aditya Pratama Admin',
      'admin'
    );
    console.log('✅ Admin user created');
  }

  // Demo user
  const demoExists = checkUser.get('demo@daffadev.my.id');
  if (!demoExists) {
    const demoPassword = bcrypt.hashSync('demo123', 12);
    insertUser.run(
      uuidv4(),
      'demo@daffadev.my.id',
      demoPassword,
      'Demo User',
      'demo'
    );
    console.log('✅ Demo user created');
  }
}

/**
 * Seed sample data for demonstration
 */
function seedSampleData() {
  const adminUser = db.prepare('SELECT id FROM users WHERE role = ?').get('admin');
  if (!adminUser) return;

  const userId = adminUser.id;
  
  // Check if data already exists
  const notesCount = db.prepare('SELECT COUNT(*) as count FROM notes WHERE user_id = ?').get(userId);
  if (notesCount.count > 0) return;

  console.log('📝 Seeding sample data...');

  // Sample Notes
  const insertNote = db.prepare(`
    INSERT INTO notes (id, user_id, title, content, is_favorite, tags, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))
  `);

  const sampleNotes = [
    {
      title: 'Welcome to DaffaHub!',
      content: '# Welcome to DaffaHub\n\nThis is your personal management dashboard. Here you can:\n\n- 📝 Create and manage notes\n- 💼 Track your projects\n- 💰 Manage client invoices\n\nEnjoy using DaffaHub!',
      is_favorite: 1,
      tags: JSON.stringify(['welcome', 'important']),
      daysAgo: '-0 days'
    },
    {
      title: 'Project Planning Ideas',
      content: '## Next Quarter Projects\n\n1. Mobile App Development\n2. API Gateway Implementation\n3. Dashboard Redesign\n\n### Priority Tasks\n- [ ] Research new technologies\n- [ ] Create wireframes\n- [ ] Setup CI/CD pipeline',
      is_favorite: 0,
      tags: JSON.stringify(['planning', 'projects']),
      daysAgo: '-3 days'
    },
    {
      title: 'Meeting Notes - Client ABC',
      content: '**Date:** December 15, 2024\n**Attendees:** John, Sarah, Mike\n\n### Discussion Points\n- Project timeline review\n- Budget allocation\n- Feature prioritization\n\n### Action Items\n- Send proposal by Friday\n- Schedule follow-up meeting',
      is_favorite: 1,
      tags: JSON.stringify(['meeting', 'client', 'important']),
      daysAgo: '-5 days'
    },
    {
      title: 'Tech Stack Research',
      content: '## Frontend Options\n- React + Vite ✅\n- Next.js\n- Vue + Nuxt\n\n## Backend Options\n- Node.js + Express ✅\n- FastAPI\n- Go + Fiber\n\n## Database\n- PostgreSQL\n- SQLite ✅\n- MongoDB',
      is_favorite: 0,
      tags: JSON.stringify(['research', 'tech']),
      daysAgo: '-7 days'
    }
  ];

  sampleNotes.forEach(note => {
    insertNote.run(uuidv4(), userId, note.title, note.content, note.is_favorite, note.tags, note.daysAgo, note.daysAgo);
  });

  // Sample Projects
  const insertProject = db.prepare(`
    INSERT INTO projects (id, user_id, name, description, programming_language, repository_url, demo_url, status, priority, start_date, end_date, completion_percentage, tags, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))
  `);

  const sampleProjects = [
    {
      name: 'DaffaHub Dashboard',
      description: 'Modern web management dashboard with React and Express',
      language: 'TypeScript',
      repo: 'https://github.com/daffa-aditya-p/daffahub',
      demo: 'https://daffahub.demo.com',
      status: 'in_progress',
      priority: 'high',
      start: '2024-11-01',
      end: '2024-12-31',
      completion: 75,
      tags: JSON.stringify(['react', 'dashboard', 'fullstack']),
      daysAgo: '-30 days'
    },
    {
      name: 'E-Commerce API',
      description: 'RESTful API for e-commerce platform with payment integration',
      language: 'JavaScript',
      repo: 'https://github.com/daffa-aditya-p/ecommerce-api',
      demo: null,
      status: 'completed',
      priority: 'medium',
      start: '2024-08-15',
      end: '2024-10-20',
      completion: 100,
      tags: JSON.stringify(['api', 'nodejs', 'ecommerce']),
      daysAgo: '-60 days'
    },
    {
      name: 'Mobile Banking App',
      description: 'Cross-platform mobile banking application',
      language: 'Dart',
      repo: 'https://github.com/daffa-aditya-p/mobile-banking',
      demo: null,
      status: 'in_progress',
      priority: 'urgent',
      start: '2024-10-01',
      end: '2025-02-28',
      completion: 45,
      tags: JSON.stringify(['flutter', 'mobile', 'fintech']),
      daysAgo: '-45 days'
    },
    {
      name: 'AI Chatbot Service',
      description: 'Intelligent chatbot using OpenAI API',
      language: 'Python',
      repo: 'https://github.com/daffa-aditya-p/ai-chatbot',
      demo: 'https://chatbot.demo.com',
      status: 'planning',
      priority: 'medium',
      start: '2025-01-15',
      end: null,
      completion: 0,
      tags: JSON.stringify(['ai', 'python', 'openai']),
      daysAgo: '-10 days'
    },
    {
      name: 'Inventory Management System',
      description: 'Complete inventory and warehouse management',
      language: 'PHP',
      repo: null,
      demo: null,
      status: 'on_hold',
      priority: 'low',
      start: '2024-06-01',
      end: null,
      completion: 30,
      tags: JSON.stringify(['php', 'laravel', 'inventory']),
      daysAgo: '-90 days'
    },
    {
      name: 'Real-time Analytics Dashboard',
      description: 'Live data visualization with WebSocket',
      language: 'TypeScript',
      repo: 'https://github.com/daffa-aditya-p/analytics',
      demo: null,
      status: 'completed',
      priority: 'high',
      start: '2024-07-01',
      end: '2024-09-15',
      completion: 100,
      tags: JSON.stringify(['websocket', 'analytics', 'react']),
      daysAgo: '-120 days'
    },
    {
      name: 'Cloud Infrastructure Automation',
      description: 'Terraform scripts for AWS infrastructure',
      language: 'Go',
      repo: 'https://github.com/daffa-aditya-p/infra',
      demo: null,
      status: 'in_progress',
      priority: 'medium',
      start: '2024-11-15',
      end: '2025-01-31',
      completion: 60,
      tags: JSON.stringify(['devops', 'aws', 'terraform']),
      daysAgo: '-25 days'
    },
    {
      name: 'Blockchain Wallet',
      description: 'Cryptocurrency wallet with multi-chain support',
      language: 'Rust',
      repo: null,
      demo: null,
      status: 'planning',
      priority: 'low',
      start: null,
      end: null,
      completion: 0,
      tags: JSON.stringify(['blockchain', 'crypto', 'rust']),
      daysAgo: '-5 days'
    }
  ];

  sampleProjects.forEach(project => {
    insertProject.run(
      uuidv4(), userId, project.name, project.description, project.language,
      project.repo, project.demo, project.status, project.priority,
      project.start, project.end, project.completion, project.tags,
      project.daysAgo, project.daysAgo
    );
  });

  // Sample Clients
  const insertClient = db.prepare(`
    INSERT INTO clients (id, user_id, company_name, contact_person, email, phone, project_name, amount, payment_status, payment_method, invoice_number, payment_date, due_date, description, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))
  `);

  const sampleClients = [
    {
      company: 'PT Teknologi Maju',
      contact: 'Budi Santoso',
      email: 'budi@tekno-maju.co.id',
      phone: '+6281234567890',
      project: 'E-Commerce Platform Development',
      amount: 75000000,
      status: 'sudah_bayar',
      method: 'bank_transfer',
      invoice: 'INV-2024-001',
      paymentDate: '2024-11-15',
      dueDate: '2024-11-30',
      description: 'Full-stack e-commerce development with payment gateway integration',
      daysAgo: '-45 days'
    },
    {
      company: 'CV Solusi Digital',
      contact: 'Siti Rahayu',
      email: 'siti@solusi-digital.com',
      phone: '+6282345678901',
      project: 'Company Profile Website',
      amount: 15000000,
      status: 'sudah_bayar',
      method: 'e_wallet',
      invoice: 'INV-2024-002',
      paymentDate: '2024-10-20',
      dueDate: '2024-10-25',
      description: 'Modern responsive company profile with CMS',
      daysAgo: '-60 days'
    },
    {
      company: 'Startup Inovasi Indonesia',
      contact: 'Ahmad Faisal',
      email: 'ahmad@startup-inovasi.id',
      phone: '+6283456789012',
      project: 'Mobile App MVP',
      amount: 50000000,
      status: 'pending',
      method: 'bank_transfer',
      invoice: 'INV-2024-003',
      paymentDate: null,
      dueDate: '2024-12-20',
      description: 'React Native mobile application MVP development',
      daysAgo: '-20 days'
    },
    {
      company: 'PT Retail Nusantara',
      contact: 'Dewi Lestari',
      email: 'dewi@retail-nusantara.co.id',
      phone: '+6284567890123',
      project: 'Inventory Management System',
      amount: 35000000,
      status: 'belum_bayar',
      method: null,
      invoice: 'INV-2024-004',
      paymentDate: null,
      dueDate: '2025-01-15',
      description: 'Custom inventory and warehouse management solution',
      daysAgo: '-10 days'
    },
    {
      company: 'Yayasan Pendidikan Bangsa',
      contact: 'Dr. Hendra',
      email: 'hendra@ypb.or.id',
      phone: '+6285678901234',
      project: 'Learning Management System',
      amount: 45000000,
      status: 'pending',
      method: 'bank_transfer',
      invoice: 'INV-2024-005',
      paymentDate: null,
      dueDate: '2024-12-31',
      description: 'Online learning platform with video streaming',
      daysAgo: '-15 days'
    },
    {
      company: 'PT Finansial Sejahtera',
      contact: 'Riko Wijaya',
      email: 'riko@finansial-sejahtera.com',
      phone: '+6286789012345',
      project: 'Financial Dashboard',
      amount: 85000000,
      status: 'sudah_bayar',
      method: 'bank_transfer',
      invoice: 'INV-2024-006',
      paymentDate: '2024-09-30',
      dueDate: '2024-09-25',
      description: 'Real-time financial analytics dashboard',
      daysAgo: '-90 days'
    },
    {
      company: 'Klinik Sehat Mandiri',
      contact: 'Dr. Maria',
      email: 'maria@klinik-sehat.id',
      phone: '+6287890123456',
      project: 'Patient Management System',
      amount: 28000000,
      status: 'belum_bayar',
      method: null,
      invoice: 'INV-2024-007',
      paymentDate: null,
      dueDate: '2025-01-30',
      description: 'Healthcare patient records and appointment system',
      daysAgo: '-5 days'
    },
    {
      company: 'PT Logistik Express',
      contact: 'Joko Prasetyo',
      email: 'joko@logistik-express.co.id',
      phone: '+6288901234567',
      project: 'Delivery Tracking App',
      amount: 62000000,
      status: 'sudah_bayar',
      method: 'bank_transfer',
      invoice: 'INV-2024-008',
      paymentDate: '2024-12-01',
      dueDate: '2024-11-30',
      description: 'Real-time delivery tracking with driver app',
      daysAgo: '-30 days'
    }
  ];

  sampleClients.forEach(client => {
    insertClient.run(
      uuidv4(), userId, client.company, client.contact, client.email, client.phone,
      client.project, client.amount, client.status, client.method, client.invoice,
      client.paymentDate, client.dueDate, client.description, client.daysAgo, client.daysAgo
    );
  });

  console.log('✅ Sample data seeded successfully');
}

export default db;
