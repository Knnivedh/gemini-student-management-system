'use strict';

const { COURSES, STATUSES, YEARS } = require('./constants');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+()\-.\s\d]{7,20}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validate + normalise a student payload.
 * Returns { value } on success or { errors: { field: message } }.
 */
function validateStudent(input) {
  const body = input && typeof input === 'object' ? input : {};
  const errors = {};
  const str = (v) => (typeof v === 'string' ? v.trim() : '');

  const value = {
    firstName: str(body.firstName),
    lastName: str(body.lastName),
    email: str(body.email).toLowerCase(),
    phone: str(body.phone),
    course: str(body.course),
    year: Number(body.year),
    status: str(body.status) || 'active',
    enrollmentDate: str(body.enrollmentDate),
    gpa: body.gpa === '' || body.gpa === null || body.gpa === undefined ? null : Number(body.gpa),
    address: str(body.address),
  };

  if (!value.firstName) errors.firstName = 'First name is required';
  else if (value.firstName.length > 60) errors.firstName = 'First name must be 60 characters or fewer';

  if (!value.lastName) errors.lastName = 'Last name is required';
  else if (value.lastName.length > 60) errors.lastName = 'Last name must be 60 characters or fewer';

  if (!value.email) errors.email = 'Email is required';
  else if (!EMAIL_RE.test(value.email)) errors.email = 'Enter a valid email address';

  if (value.phone && !PHONE_RE.test(value.phone)) errors.phone = 'Enter a valid phone number';

  if (!COURSES.includes(value.course)) errors.course = `Course must be one of: ${COURSES.join(', ')}`;

  if (!YEARS.includes(value.year)) errors.year = 'Year must be 1, 2, 3 or 4';

  if (!STATUSES.includes(value.status)) errors.status = `Status must be one of: ${STATUSES.join(', ')}`;

  if (value.enrollmentDate) {
    if (!DATE_RE.test(value.enrollmentDate) || Number.isNaN(Date.parse(value.enrollmentDate))) {
      errors.enrollmentDate = 'Enrollment date must be YYYY-MM-DD';
    }
  } else {
    value.enrollmentDate = new Date().toISOString().slice(0, 10);
  }

  if (value.gpa !== null && (Number.isNaN(value.gpa) || value.gpa < 0 || value.gpa > 4)) {
    errors.gpa = 'GPA must be between 0.0 and 4.0';
  }

  if (value.address.length > 200) errors.address = 'Address must be 200 characters or fewer';

  return Object.keys(errors).length ? { errors } : { value };
}

module.exports = { validateStudent };
