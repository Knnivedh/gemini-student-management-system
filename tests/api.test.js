'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../server/db');
const { createApp } = require('../server/app');
const { validateStudent } = require('../server/validation');

let server;
let base;

before(async () => {
  const db = openDb(':memory:'); // seeded with 12 dummy students
  server = createApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

async function call(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

const VALID = {
  firstName: 'Test', lastName: 'Student', email: 'test.student@example.edu',
  phone: '+91 90000 99999', course: 'Computer Science', year: 2,
  status: 'active', enrollmentDate: '2025-08-01', gpa: 3.5, address: '',
};

test('health endpoint reports ok and seed count', async () => {
  const { status, body } = await call('GET', '/api/health');
  assert.equal(status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(body.students, 12);
});

test('list returns seeded students with pagination metadata', async () => {
  const { status, body } = await call('GET', '/api/students');
  assert.equal(status, 200);
  assert.equal(body.total, 12);
  assert.equal(body.data.length, 12);
  assert.ok(body.data[0].email.includes('@'));
});

test('search matches name and email, case-insensitively', async () => {
  const byName = await call('GET', '/api/students?q=priya');
  assert.equal(byName.body.total, 1);
  assert.equal(byName.body.data[0].firstName, 'Priya');

  const byEmail = await call('GET', '/api/students?q=KAVYA.REDDY@');
  assert.equal(byEmail.body.total, 1);
  assert.equal(byEmail.body.data[0].lastName, 'Reddy');

  const none = await call('GET', '/api/students?q=no-such-person');
  assert.equal(none.body.total, 0);
});

test('filters by course, year and status combine', async () => {
  const cs = await call('GET', '/api/students?course=Computer%20Science');
  assert.equal(cs.body.total, 3);
  assert.ok(cs.body.data.every((s) => s.course === 'Computer Science'));

  const combo = await call('GET', '/api/students?course=Data%20Science&year=1&status=active');
  assert.equal(combo.body.total, 1);
  assert.equal(combo.body.data[0].firstName, 'Divya');

  const bad = await call('GET', '/api/students?course=Alchemy');
  assert.equal(bad.status, 400);
});

test('create → get → update → delete full CRUD cycle', async () => {
  const created = await call('POST', '/api/students', VALID);
  assert.equal(created.status, 201);
  const id = created.body.data.id;
  assert.equal(created.body.data.email, VALID.email);

  const fetched = await call('GET', `/api/students/${id}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.data.firstName, 'Test');

  const updated = await call('PUT', `/api/students/${id}`,
    { ...VALID, year: 3, status: 'inactive', gpa: 3.75 });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.year, 3);
  assert.equal(updated.body.data.status, 'inactive');
  assert.equal(updated.body.data.gpa, 3.75);

  const deleted = await call('DELETE', `/api/students/${id}`);
  assert.equal(deleted.status, 204);

  const gone = await call('GET', `/api/students/${id}`);
  assert.equal(gone.status, 404);
});

test('duplicate email is rejected with 409', async () => {
  const dup = await call('POST', '/api/students',
    { ...VALID, email: 'aarav.sharma@example.edu' });
  assert.equal(dup.status, 409);
  assert.ok(dup.body.details.email);
});

test('invalid payloads are rejected with 422 and field details', async () => {
  const bad = await call('POST', '/api/students', {
    firstName: '', lastName: '', email: 'not-an-email',
    course: 'Alchemy', year: 9, status: 'enrolled', gpa: 9,
  });
  assert.equal(bad.status, 422);
  for (const field of ['firstName', 'lastName', 'email', 'course', 'year', 'status', 'gpa']) {
    assert.ok(bad.body.details[field], `expected error for ${field}`);
  }
});

test('unknown ids return 404 for get, update and delete', async () => {
  assert.equal((await call('GET', '/api/students/999999')).status, 404);
  assert.equal((await call('PUT', '/api/students/999999', VALID)).status, 404);
  assert.equal((await call('DELETE', '/api/students/999999')).status, 404);
});

test('validateStudent normalises email and defaults enrollment date', () => {
  const { value, errors } = validateStudent({ ...VALID, email: '  Mixed.Case@Example.EDU ', enrollmentDate: '' });
  assert.equal(errors, undefined);
  assert.equal(value.email, 'mixed.case@example.edu');
  assert.match(value.enrollmentDate, /^\d{4}-\d{2}-\d{2}$/);
});
