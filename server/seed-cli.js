'use strict';

// `npm run seed` — creates the database and inserts dummy data if empty.
// Existing rows are never overwritten; delete data/students.db to start fresh.
const path = require('node:path');
const { openDb } = require('./db');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'students.db');
const db = openDb(DB_PATH);
const { n } = db.prepare('SELECT COUNT(*) AS n FROM students').get();
console.log(`Database ready at ${DB_PATH} with ${n} student(s).`);
db.close();
