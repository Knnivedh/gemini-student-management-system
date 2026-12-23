'use strict';

// Dummy / seed data only — all people below are fictional examples.
const SEED_STUDENTS = [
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
].map(([firstName, lastName, email, phone, course, year, status, enrollmentDate, gpa]) => ({
  firstName, lastName, email, phone, course, year, status, enrollmentDate, gpa, address: '',
}));

module.exports = { SEED_STUDENTS };
