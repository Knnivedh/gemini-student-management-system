import React, { useState } from 'react';

const EMPTY = {
  firstName: '', lastName: '', email: '', phone: '', course: '',
  year: 1, status: 'active', enrollmentDate: '', gpa: '', address: '',
};

/** Client-side mirror of the server rules (server remains the source of truth). */
function validate(form) {
  const errors = {};
  if (!form.firstName.trim()) errors.firstName = 'First name is required';
  if (!form.lastName.trim()) errors.lastName = 'Last name is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = 'Enter a valid email address';
  if (form.phone && !/^[+()\-.\s\d]{7,20}$/.test(form.phone.trim())) errors.phone = 'Enter a valid phone number';
  if (!form.course) errors.course = 'Select a course';
  if (form.gpa !== '' && (Number(form.gpa) < 0 || Number(form.gpa) > 4)) {
    errors.gpa = 'GPA must be between 0.0 and 4.0';
  }
  return errors;
}

export default function StudentForm({ initial, meta, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState(() => ({ ...EMPTY, ...(initial || {}), gpa: initial?.gpa ?? '' }));
  const [errors, setErrors] = useState({});

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const local = validate(form);
    if (Object.keys(local).length) { setErrors(local); return; }
    try {
      await onSubmit({ ...form, year: Number(form.year), gpa: form.gpa === '' ? null : Number(form.gpa) });
    } catch (err) {
      // Surface server-side field errors (e.g. duplicate email) in the form.
      setErrors(err.details && Object.keys(err.details).length
        ? err.details
        : { form: err.message });
    }
  }

  const field = (label, name, input) => (
    <label className="field">
      <span>{label}</span>
      {input}
      {errors[name] && <small className="error">{errors[name]}</small>}
    </label>
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      {errors.form && <p className="error banner">{errors.form}</p>}
      <div className="form-grid">
        {field('First name *', 'firstName',
          <input value={form.firstName} onChange={set('firstName')} autoFocus />)}
        {field('Last name *', 'lastName',
          <input value={form.lastName} onChange={set('lastName')} />)}
        {field('Email *', 'email',
          <input type="email" value={form.email} onChange={set('email')} placeholder="name@example.edu" />)}
        {field('Phone', 'phone',
          <input value={form.phone} onChange={set('phone')} placeholder="+91 90000 00000" />)}
        {field('Course *', 'course',
          <select value={form.course} onChange={set('course')}>
            <option value="">Select course…</option>
            {meta.courses.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>)}
        {field('Year *', 'year',
          <select value={form.year} onChange={set('year')}>
            {meta.years.map((y) => <option key={y} value={y}>Year {y}</option>)}
          </select>)}
        {field('Status', 'status',
          <select value={form.status} onChange={set('status')}>
            {meta.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>)}
        {field('Enrollment date', 'enrollmentDate',
          <input type="date" value={form.enrollmentDate || ''} onChange={set('enrollmentDate')} />)}
        {field('GPA (0–4)', 'gpa',
          <input type="number" min="0" max="4" step="0.01" value={form.gpa} onChange={set('gpa')} />)}
        {field('Address', 'address',
          <input value={form.address} onChange={set('address')} />)}
      </div>
      <div className="form-actions">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn primary" disabled={saving}>
          {saving ? 'Saving…' : initial ? 'Save changes' : 'Add student'}
        </button>
      </div>
    </form>
  );
}
