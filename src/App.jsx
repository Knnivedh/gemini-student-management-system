import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import StudentForm from './components/StudentForm.jsx';

const FALLBACK_META = {
  courses: ['Computer Science', 'Data Science', 'Electronics', 'Mechanical', 'Civil', 'Business Administration'],
  statuses: ['active', 'inactive', 'graduated'],
  years: [1, 2, 3, 4],
};

export default function App() {
  const [meta, setMeta] = useState(FALLBACK_META);
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [course, setCourse] = useState('');
  const [year, setYear] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('name');
  const [editing, setEditing] = useState(null); // null | 'new' | student object
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.listStudents({ q: query, course, year, status, sort, pageSize: 100 });
      setStudents(res.data);
      setTotal(res.total);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [query, course, year, status, sort]);

  useEffect(() => { api.meta().then(setMeta).catch(() => {}); }, []);

  // Debounce search/filter changes slightly so typing does not spam the API.
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const stats = useMemo(() => ({
    shown: students.length,
    active: students.filter((s) => s.status === 'active').length,
    graduated: students.filter((s) => s.status === 'graduated').length,
    avgGpa: students.filter((s) => s.gpa != null).length
      ? (students.reduce((a, s) => a + (s.gpa || 0), 0)
        / students.filter((s) => s.gpa != null).length).toFixed(2)
      : '—',
  }), [students]);

  async function handleSave(data) {
    setSaving(true);
    try {
      if (editing === 'new') {
        await api.createStudent(data);
        setToast('Student added.');
      } else {
        await api.updateStudent(editing.id, data);
        setToast('Student updated.');
      }
      setEditing(null);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(student) {
    const name = `${student.firstName} ${student.lastName}`;
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    try {
      await api.deleteStudent(student.id);
      setToast(`${name} deleted.`);
      await load();
    } catch (err) {
      setToast(`Could not delete: ${err.message}`);
    }
  }

  const hasFilters = query || course || year || status;
  const clearFilters = () => { setQuery(''); setCourse(''); setYear(''); setStatus(''); };

  return (
    <div className="page">
      <header className="hero">
        <div>
          <h1>Student Management System</h1>
          <p>React + Node/Express + SQLite · dummy seed data · local only</p>
        </div>
        <button className="btn primary" onClick={() => setEditing('new')}>+ Add student</button>
      </header>

      <section className="stats" aria-label="Summary">
        <div className="stat"><strong>{total}</strong><span>matching students</span></div>
        <div className="stat"><strong>{stats.active}</strong><span>active (shown)</span></div>
        <div className="stat"><strong>{stats.graduated}</strong><span>graduated (shown)</span></div>
        <div className="stat"><strong>{stats.avgGpa}</strong><span>average GPA (shown)</span></div>
      </section>

      <section className="toolbar" aria-label="Search and filters">
        <input
          className="search" type="search" placeholder="Search by name or email…"
          value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search by name or email"
        />
        <select value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Filter by course">
          <option value="">All courses</option>
          {meta.courses.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={year} onChange={(e) => setYear(e.target.value)} aria-label="Filter by year">
          <option value="">All years</option>
          {meta.years.map((y) => <option key={y} value={y}>Year {y}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {meta.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="name">Sort: name</option>
          <option value="newest">Sort: newest</option>
          <option value="oldest">Sort: oldest</option>
          <option value="gpa">Sort: GPA</option>
        </select>
        {hasFilters && <button className="btn ghost" onClick={clearFilters}>Clear</button>}
      </section>

      <main className="card">
        {loading ? (
          <p className="empty">Loading students…</p>
        ) : loadError ? (
          <p className="empty error">Could not load students: {loadError}. Is the API running?</p>
        ) : students.length === 0 ? (
          <p className="empty">No students match. {hasFilters
            ? <button className="link" onClick={clearFilters}>Clear filters</button>
            : 'Add the first student to get started.'}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th><th>Course</th><th>Year</th><th>Status</th>
                  <th>GPA</th><th>Enrolled</th><th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <td data-label="Student">
                      <strong>{s.firstName} {s.lastName}</strong>
                      <span className="sub">{s.email}{s.phone ? ` · ${s.phone}` : ''}</span>
                    </td>
                    <td data-label="Course">{s.course}</td>
                    <td data-label="Year">{s.year}</td>
                    <td data-label="Status"><span className={`badge ${s.status}`}>{s.status}</span></td>
                    <td data-label="GPA">{s.gpa ?? '—'}</td>
                    <td data-label="Enrolled">{s.enrollmentDate}</td>
                    <td className="actions">
                      <button className="btn small" onClick={() => setEditing(s)}>Edit</button>
                      <button className="btn small danger" onClick={() => handleDelete(s)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {editing && (
        <div className="overlay" role="dialog" aria-modal="true"
          aria-label={editing === 'new' ? 'Add student' : 'Edit student'}>
          <div className="modal">
            <h2>{editing === 'new' ? 'Add student' : `Edit ${editing.firstName} ${editing.lastName}`}</h2>
            <StudentForm
              initial={editing === 'new' ? null : editing}
              meta={meta}
              saving={saving}
              onSubmit={handleSave}
              onCancel={() => setEditing(null)}
            />
          </div>
        </div>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
