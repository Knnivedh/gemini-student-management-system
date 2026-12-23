'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { SEED_STUDENTS } = require('./seedData');

/**
 * Open (or create) the SQLite database and ensure the schema exists.
 * @param {string} dbPath  file path, or ':memory:' for tests
 * @param {{seed?: boolean}} [opts]  seed dummy data when the table is empty
 */
function openDb(dbPath, opts = {}) {
  const { seed = true } = opts;
  if (dbPath !== ':memory:') fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS students (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      first_name      TEXT NOT NULL,
      last_name       TEXT NOT NULL,
      email           TEXT NOT NULL UNIQUE COLLATE NOCASE,
      phone           TEXT NOT NULL DEFAULT '',
      course          TEXT NOT NULL,
      year            INTEGER NOT NULL CHECK (year BETWEEN 1 AND 4),
      status          TEXT NOT NULL DEFAULT 'active'
                      CHECK (status IN ('active','inactive','graduated')),
      enrollment_date TEXT NOT NULL,
      gpa             REAL CHECK (gpa IS NULL OR (gpa >= 0 AND gpa <= 4)),
      address         TEXT NOT NULL DEFAULT '',
      created_at      TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_students_course ON students(course);
    CREATE INDEX IF NOT EXISTS idx_students_status ON students(status);
  `);

  if (seed) {
    const { n } = db.prepare('SELECT COUNT(*) AS n FROM students').get();
    if (n === 0) {
      const insert = db.prepare(`
        INSERT INTO students
          (first_name, last_name, email, phone, course, year, status, enrollment_date, gpa, address)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      for (const s of SEED_STUDENTS) {
        insert.run(s.firstName, s.lastName, s.email, s.phone, s.course,
          s.year, s.status, s.enrollmentDate, s.gpa, s.address);
      }
    }
  }
  return db;
}

function rowToStudent(row) {
  if (!row) return null;
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    course: row.course,
    year: row.year,
    status: row.status,
    enrollmentDate: row.enrollment_date,
    gpa: row.gpa,
    address: row.address,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

module.exports = { openDb, rowToStudent };
