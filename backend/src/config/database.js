/**
 * Database module using sql.js (WebAssembly SQLite)
 * This works on all platforms including Termux without native compilation
 */
import initSqlJs from 'sql.js';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../database.sqlite');

// Global database instance
let db = null;
let SQL = null;

/**
 * Adapter class to mimic better-sqlite3 API
 */
class StatementAdapter {
  constructor(database, sql) {
    this.database = database;
    this.sql = sql;
  }

  run(...params) {
    try {
      this.database.run(this.sql, params);
      return { changes: this.database.getRowsModified() };
    } catch (err) {
      throw new Error(`SQL Error: ${err.message}`);
    }
  }

  get(...params) {
    try {
      const stmt = this.database.prepare(this.sql);
      stmt.bind(params);
      if (stmt.step()) {
        const row = stmt.getAsObject();
        stmt.free();
        return row;
      }
      stmt.free();
      return undefined;
    } catch (err) {
      throw new Error(`SQL Error: ${err.message}`);
    }
  }

  all(...params) {
    try {
      const stmt = this.database.prepare(this.sql);
      stmt.bind(params);
      const results = [];
      while (stmt.step()) {
        results.push(stmt.getAsObject());
      }
      stmt.free();
      return results;
    } catch (err) {
      throw new Error(`SQL Error: ${err.message}`);
    }
  }
}

/**
 * Database adapter to mimic better-sqlite3 API
 */
class DatabaseAdapter {
  constructor(sqlJsDb) {
    this.db = sqlJsDb;
  }

  prepare(sql) {
    return new StatementAdapter(this.db, sql);
  }

  exec(sql) {
    try {
      this.db.run(sql);
    } catch (err) {
      throw new Error(`SQL Error: ${err.message}`);
    }
  }

  pragma(pragma) {
    try {
      this.db.run(`PRAGMA ${pragma}`);
    } catch (err) {
      // Ignore pragma errors in sql.js
    }
  }

  close() {
    this.db.close();
  }

  // Export database to buffer
  export() {
    return this.db.export();
  }
}

/**
 * Initialize sql.js and load/create database
 */
export async function initializeSqlJs() {
  if (db) return db;

  try {
    // Initialize sql.js
    SQL = await initSqlJs();
    
    // Check if database file exists
    if (fs.existsSync(dbPath)) {
      console.log('📂 Loading existing database...');
      const fileBuffer = fs.readFileSync(dbPath);
      db = new DatabaseAdapter(new SQL.Database(fileBuffer));
    } else {
      console.log('📂 Creating new database...');
      db = new DatabaseAdapter(new SQL.Database());
    }

    // Enable foreign keys
    db.pragma('foreign_keys = ON');
    
    return db;
  } catch (err) {
    console.error('❌ Failed to initialize database:', err);
    throw err;
  }
}

/**
 * Save database to file
 */
export function saveDatabase() {
  if (!db) return;
  
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    
    // Ensure directory exists
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(dbPath, buffer);
    console.log('💾 Database saved to disk');
  } catch (err) {
    console.error('❌ Failed to save database:', err);
  }
}

/**
 * Get database instance (lazy loading)
 */
export function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initializeSqlJs() first.');
  }
  return db;
}

/**
 * Initialize database tables and seed data
 */
export async function initializeDatabase() {
  // Ensure database is initialized
  await initializeSqlJs();
  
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
    )
  `);

  // Create Notes table
  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT,
      is_favorite INTEGER DEFAULT 0,
      tags TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Create Projects table
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      programming_language TEXT,
      repository_url TEXT,
      demo_url TEXT,
      status TEXT DEFAULT 'planning',
      priority TEXT DEFAULT 'medium',
      start_date TEXT,
      end_date TEXT,
      completion_percentage INTEGER DEFAULT 0,
      tags TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Create Clients table
  db.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      company TEXT,
      address TEXT,
      project_name TEXT,
      project_value REAL DEFAULT 0,
      payment_status TEXT DEFAULT 'pending',
      deadline TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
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
    )
  `);

  // Seed default users
  seedDefaultUsers();
  
  // Save database to file
  saveDatabase();
  
  console.log('✅ Database tables created successfully');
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
      'Daffa Aditya Pratama',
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

// Auto-save on process exit
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down...');
  saveDatabase();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down...');
  saveDatabase();
  process.exit(0);
});

// Export for backward compatibility
export default {
  getDb,
  initializeDatabase,
  saveDatabase,
  initializeSqlJs
};
