// Cloudflare Workers deployment wrapper for the live demo.
// The canonical app is server/ (Express + SQLite). This wrapper exposes the
// exact same REST API and serves the built React UI, backed by Cloudflare D1
// (SQLite) instead of a local file, since Workers have no filesystem.
// __HTML_JSON__ is replaced at deploy time with the inlined dist/index.html
// (JS/CSS inlined) by deploy/inline.mjs — see deploy/README.md.
const HTML = __HTML_JSON__;

const COURSES = ['Computer Science', 'Data Science', 'Electronics', 'Mechanical', 'Civil', 'Business Administration'];
const STATUSES = ['active', 'inactive', 'graduated'];
const YEARS = [1, 2, 3, 4];
const SORTS = {
  name: 'last_name COLLATE NOCASE, first_name COLLATE NOCASE',
  newest: 'created_at DESC, id DESC',
  oldest: 'created_at ASC, id ASC',
  gpa: 'gpa DESC',
};
const SEED = [
  ['Aarav', 'Sharma', 'aarav.sharma@example.edu', '+91 90000 00001', 'Computer Science', 2, 'active', '2025-08-01', 3.6],
  ['Priya', 'Nair', 'priya.nair@example.edu', '+91 90000 00002', 'Data Science', 3, 'active', '2024-08-01', 3.8],
  ['Rohan', 'Patil', 'rohan.patil@example.edu', '+91 90000 00003', 'Electronics', 1, 'active', '2026-08-01', 3.2],
  ['Sneha', 'Kulkarni', 'sneha.kulkarni@example.edu', '+91 90000 00004', 'Computer Science', 4, 'active', '2023-08-01', 3.9],
  ['Arjun', 'Mehta', 'arjun.mehta@example.edu', '+91 90000 00005', 'Mechanical', 2, 'inactive', '2025-08-01', 2.9],
  ['Kavya', 'Reddy', 'kavya.reddy@example.edu', '+91 90000 00006', 'Data Science', 2, 'active', '2025-08-01', 3.7],
  ['Vikram', 'Singh', 'vikram.singh@example.edu', '+91 90000 00007', 'Civil', 3, 'active', '2024-08-01', 3.1],
  ['Ananya', 'Iyer', 'ananya.iyer@example.edu', '+91 90000 00008', 'Business Administration', 4, 'graduated', '2022-08-01', 3.5],
  ['Kiran', 'Desai', 'kiran.desai@example.edu', '+91 90000 00009', 'Computer Science', 1, 'active', '2026-08-01', 3.4],
  ['Meera', 'Joshi', 'meera.joshi@example.edu', '+91 90000 00010', 'Electronics', 3, 'active', '2024-08-01', 3.3],
  ['Aditya', 'Rao', 'aditya.rao@example.edu', '+91 90000 00011', 'Mechanical', 4, 'graduated', '2022-08-01', 3.0],
  ['Divya', 'Menon', 'divya.menon@example.edu', '+91 90000 00012', 'Data Science', 1, 'active', '2026-08-01', 3.85],
];

let ready = null;
function init(db) {
  if (!ready) {
    ready = (async () => {
      await db.prepare(`CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT, first_name TEXT NOT NULL, last_name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE, phone TEXT NOT NULL DEFAULT '',
        course TEXT NOT NULL, year INTEGER NOT NULL CHECK (year BETWEEN 1 AND 4),
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','graduated')),
        enrollment_date TEXT NOT NULL, gpa REAL CHECK (gpa IS NULL OR (gpa >= 0 AND gpa <= 4)),
        address TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')))`).run();
      const { n } = await db.prepare('SELECT COUNT(*) AS n FROM students').first();
      if (n === 0) {
        await db.batch(SEED.map((s) => db.prepare(
          `INSERT INTO students (first_name,last_name,email,phone,course,year,status,enrollment_date,gpa,address)
           VALUES (?,?,?,?,?,?,?,?,?,'')`).bind(...s)));
      }
    })();
  }
  return ready;
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const toStudent = (r) => r && ({
  id: r.id, firstName: r.first_name, lastName: r.last_name, email: r.email, phone: r.phone,
  course: r.course, year: r.year, status: r.status, enrollmentDate: r.enrollment_date,
  gpa: r.gpa, address: r.address, createdAt: r.created_at, updatedAt: r.updated_at,
});

// Same validation rules as server/validation.js.
function validateStudent(input) {
  const body = input && typeof input === 'object' ? input : {};
  const errors = {};
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const value = {
    firstName: str(body.firstName), lastName: str(body.lastName),
    email: str(body.email).toLowerCase(), phone: str(body.phone), course: str(body.course),
    year: Number(body.year), status: str(body.status) || 'active',
    enrollmentDate: str(body.enrollmentDate),
    gpa: body.gpa === '' || body.gpa === null || body.gpa === undefined ? null : Number(body.gpa),
    address: str(body.address),
  };
  if (!value.firstName) errors.firstName = 'First name is required';
  else if (value.firstName.length > 60) errors.firstName = 'First name must be 60 characters or fewer';
  if (!value.lastName) errors.lastName = 'Last name is required';
  else if (value.lastName.length > 60) errors.lastName = 'Last name must be 60 characters or fewer';
  if (!value.email) errors.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) errors.email = 'Enter a valid email address';
  if (value.phone && !/^[+()\-. \d]{7,20}$/.test(value.phone)) errors.phone = 'Enter a valid phone number';
  if (!COURSES.includes(value.course)) errors.course = `Course must be one of: ${COURSES.join(', ')}`;
  if (!YEARS.includes(value.year)) errors.year = 'Year must be 1, 2, 3 or 4';
  if (!STATUSES.includes(value.status)) errors.status = `Status must be one of: ${STATUSES.join(', ')}`;
  if (value.enrollmentDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value.enrollmentDate) || Number.isNaN(Date.parse(value.enrollmentDate)))
      errors.enrollmentDate = 'Enrollment date must be YYYY-MM-DD';
  } else value.enrollmentDate = new Date().toISOString().slice(0, 10);
  if (value.gpa !== null && (Number.isNaN(value.gpa) || value.gpa < 0 || value.gpa > 4))
    errors.gpa = 'GPA must be between 0.0 and 4.0';
  if (value.address.length > 200) errors.address = 'Address must be 200 characters or fewer';
  return Object.keys(errors).length ? { errors } : { value };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (!path.startsWith('/api/')) {
      return new Response(HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
    const db = env.DB;
    try {
      await init(db);
      const body = ['POST', 'PUT'].includes(request.method)
        ? await request.json().catch(() => null) : null;
      if (body === null && ['POST', 'PUT'].includes(request.method))
        return json({ error: 'Request body is not valid JSON' }, 400);

      if (path === '/api/health' && request.method === 'GET') {
        const { n } = await db.prepare('SELECT COUNT(*) AS n FROM students').first();
        return json({ status: 'ok', students: n });
      }
      if (path === '/api/meta' && request.method === 'GET')
        return json({ courses: COURSES, statuses: STATUSES, years: YEARS });

      if (path === '/api/students' && request.method === 'GET') {
        const q = (url.searchParams.get('q') || '').trim();
        const course = url.searchParams.get('course');
        const status = url.searchParams.get('status');
        const year = url.searchParams.get('year') ? Number(url.searchParams.get('year')) : null;
        const sort = SORTS[url.searchParams.get('sort')] ? url.searchParams.get('sort') : 'name';
        const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
        const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize')) || 50));
        if (course && !COURSES.includes(course)) return json({ error: `Unknown course: ${course}` }, 400);
        if (status && !STATUSES.includes(status)) return json({ error: `Unknown status: ${status}` }, 400);
        if (year !== null && !YEARS.includes(year)) return json({ error: 'Year must be 1, 2, 3 or 4' }, 400);
        const where = [], params = [];
        if (q) { where.push("(first_name || ' ' || last_name LIKE ? COLLATE NOCASE OR email LIKE ? COLLATE NOCASE)"); params.push(`%${q}%`, `%${q}%`); }
        if (course) { where.push('course = ?'); params.push(course); }
        if (status) { where.push('status = ?'); params.push(status); }
        if (year !== null) { where.push('year = ?'); params.push(year); }
        const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
        const { total } = await db.prepare(`SELECT COUNT(*) AS total FROM students ${whereSql}`).bind(...params).first();
        const { results } = await db.prepare(
          `SELECT * FROM students ${whereSql} ORDER BY ${SORTS[sort]} LIMIT ? OFFSET ?`)
          .bind(...params, pageSize, (page - 1) * pageSize).all();
        return json({ data: results.map(toStudent), total, page, pageSize });
      }

      const m = path.match(/^\/api\/students\/(\d+)$/);
      if (path === '/api/students' && request.method === 'POST') {
        const { value, errors } = validateStudent(body);
        if (errors) return json({ error: 'Validation failed', details: errors }, 422);
        try {
          const info = await db.prepare(
            `INSERT INTO students (first_name,last_name,email,phone,course,year,status,enrollment_date,gpa,address)
             VALUES (?,?,?,?,?,?,?,?,?,?)`).bind(value.firstName, value.lastName, value.email, value.phone,
            value.course, value.year, value.status, value.enrollmentDate, value.gpa, value.address).run();
          const row = await db.prepare('SELECT * FROM students WHERE id = ?').bind(info.meta.last_row_id).first();
          return json({ data: toStudent(row) }, 201);
        } catch (e) {
          if (/UNIQUE constraint failed/i.test(String(e.message)))
            return json({ error: 'A student with this email already exists', details: { email: 'Email already in use' } }, 409);
          throw e;
        }
      }
      if (m && request.method === 'GET') {
        const row = await db.prepare('SELECT * FROM students WHERE id = ?').bind(Number(m[1])).first();
        return row ? json({ data: toStudent(row) }) : json({ error: 'Student not found' }, 404);
      }
      if (m && request.method === 'PUT') {
        const id = Number(m[1]);
        const existing = await db.prepare('SELECT * FROM students WHERE id = ?').bind(id).first();
        if (!existing) return json({ error: 'Student not found' }, 404);
        const { value, errors } = validateStudent(body);
        if (errors) return json({ error: 'Validation failed', details: errors }, 422);
        try {
          await db.prepare(
            `UPDATE students SET first_name=?,last_name=?,email=?,phone=?,course=?,year=?,status=?,
             enrollment_date=?,gpa=?,address=?,updated_at=datetime('now') WHERE id=?`)
            .bind(value.firstName, value.lastName, value.email, value.phone, value.course, value.year,
              value.status, value.enrollmentDate, value.gpa, value.address, id).run();
          const row = await db.prepare('SELECT * FROM students WHERE id = ?').bind(id).first();
          return json({ data: toStudent(row) });
        } catch (e) {
          if (/UNIQUE constraint failed/i.test(String(e.message)))
            return json({ error: 'A student with this email already exists', details: { email: 'Email already in use' } }, 409);
          throw e;
        }
      }
      if (m && request.method === 'DELETE') {
        const info = await db.prepare('DELETE FROM students WHERE id = ?').bind(Number(m[1])).run();
        return info.meta.changes === 0 ? json({ error: 'Student not found' }, 404) : new Response(null, { status: 204 });
      }
      return json({ error: 'Not found' }, 404);
    } catch (e) {
      console.error(e);
      return json({ error: 'Internal server error' }, 500);
    }
  },
};
