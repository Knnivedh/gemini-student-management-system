'use strict';

// `npm run dev` — runs the Express API (3001) and Vite dev server (5173) together.
const { spawn } = require('node:child_process');

const procs = [
  spawn('node', ['--watch', 'server/index.js'], { stdio: 'inherit' }),
  spawn('npx', ['vite'], { stdio: 'inherit', shell: process.platform === 'win32' }),
];

function shutdown() {
  procs.forEach((p) => p.kill('SIGTERM'));
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
procs.forEach((p) => p.on('exit', (code) => { if (code) shutdown(); }));

console.log('Dev servers starting — UI: http://localhost:5173  API: http://localhost:3001');
