async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = body.details || {};
    throw err;
  }
  return body;
}

export const api = {
  listStudents(params) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v != null),
    );
    return request(`/api/students?${qs}`);
  },
  createStudent(data) {
    return request('/api/students', { method: 'POST', body: JSON.stringify(data) });
  },
  updateStudent(id, data) {
    return request(`/api/students/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },
  deleteStudent(id) {
    return request(`/api/students/${id}`, { method: 'DELETE' });
  },
  meta() {
    return request('/api/meta');
  },
};
