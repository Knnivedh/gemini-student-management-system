'use strict';

const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const { rowToStudent } = require('./db');
const { validateStudent } = require('./validation');
const { COURSES, STATUSES, YEARS } = require('./constants');

const SORTS = {
  name: 'last_name COLLATE NOCASE, first_name COLLATE NOCASE',
  newest: 'created_at DESC, id DESC',
  oldest: 'created_at ASC, id ASC',
  gpa: 'gpa DESC',
};

function isUniqueEmailError(err) {
  return err && /UNIQUE constraint failed: students\.email/i.test(String(err.message));
}

/** Build the Express app around an already-open database handle. */
function createApp(db) {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => {
    const { n } = db.prepare('SELECT COUNT(*) AS n FROM students').get();
    res.json({ status: 'ok', students: n });
  });

  app.get('/api/meta', (req, res) => {
    res.json({ courses: COURSES, statuses: STATUSES, years: YEARS });
  });

  // List + search (name/email) + filter (course/year/status) + sort + pagination
  app.get('/api/students', (req, res) => {
    const q = String(req.query.q || '').trim();
    const { course, status } = req.query;
    const year = req.query.year ? Number(req.query.year) : null;
    const sort = SORTS[req.query.sort] ? req.query.sort : 'name';
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 50));

    if (course && !COURSES.includes(course)) {
      return res.status(400).json({ error: `Unknown course: ${course}` });
    }
    if (status && !STATUSES.includes(status)) {
      return res.status(400).json({ error: `Unknown status: ${status}` });
    }
    if (year !== null && !YEARS.includes(year)) {
      return res.status(400).json({ error: 'Year must be 1, 2, 3 or 4' });
    }

    const where = [];
    const params = [];
    if (q) {
      where.push("(first_name || ' ' || last_name LIKE ? COLLATE NOCASE OR email LIKE ? COLLATE NOCASE)");
      params.push(`%${q}%`, `%${q}%`);
    }
    if (course) { where.push('course = ?'); params.push(course); }
    if (status) { where.push('status = ?'); params.push(status); }
    if (year !== null) { where.push('year = ?'); params.push(year); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const { total } = db.prepare(`SELECT COUNT(*) AS total FROM students ${whereSql}`).get(...params);
    const rows = db.prepare(
      `SELECT * FROM students ${whereSql} ORDER BY ${SORTS[sort]} LIMIT ? OFFSET ?`,
    ).all(...params, pageSize, (page - 1) * pageSize);

    res.json({ data: rows.map(rowToStudent), total, page, pageSize });
  });

  app.get('/api/students/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM students WHERE id = ?').get(Number(req.params.id));
    if (!row) return res.status(404).json({ error: 'Student not found' });
    res.json({ data: rowToStudent(row) });
  });

  app.post('/api/students', (req, res) => {
    const { value, errors } = validateStudent(req.body);
    if (errors) return res.status(422).json({ error: 'Validation failed', details: errors });
    try {
      const info = db.prepare(`
        INSERT INTO students
          (first_name, last_name, email, phone, course, year, status, enrollment_date, gpa, address)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
        value.firstName, value.lastName, value.email, value.phone, value.course,
        value.year, value.status, value.enrollmentDate, value.gpa, value.address);
      const row = db.prepare('SELECT * FROM students WHERE id = ?').get(info.lastInsertRowid);
      res.status(201).json({ data: rowToStudent(row) });
    } catch (err) {
      if (isUniqueEmailError(err)) {
        return res.status(409).json({ error: 'A student with this email already exists', details: { email: 'Email already in use' } });
      }
      throw err;
    }
  });

  app.put('/api/students/:id', (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Student not found' });
    const { value, errors } = validateStudent(req.body);
    if (errors) return res.status(422).json({ error: 'Validation failed', details: errors });
    try {
      db.prepare(`
        UPDATE students SET first_name = ?, last_name = ?, email = ?, phone = ?,
          course = ?, year = ?, status = ?, enrollment_date = ?, gpa = ?, address = ?,
          updated_at = datetime('now')
        WHERE id = ?`).run(
        value.firstName, value.lastName, value.email, value.phone, value.course,
        value.year, value.status, value.enrollmentDate, value.gpa, value.address, id);
      const row = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
      res.json({ data: rowToStudent(row) });
    } catch (err) {
      if (isUniqueEmailError(err)) {
        return res.status(409).json({ error: 'A student with this email already exists', details: { email: 'Email already in use' } });
      }
      throw err;
    }
  });

  app.delete('/api/students/:id', (req, res) => {
    const info = db.prepare('DELETE FROM students WHERE id = ?').run(Number(req.params.id));
    if (info.changes === 0) return res.status(404).json({ error: 'Student not found' });
    res.status(204).send();
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  // Serve the built React app in production (`npm run build && npm start`).
  const dist = path.join(__dirname, '..', 'dist');
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist));
    app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body is not valid JSON' });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
