const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '');
const API_BASE = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

function getToken() {
  return localStorage.getItem('token');
}

function getRefreshToken() {
  return localStorage.getItem('refreshToken');
}

export function saveAuthSession({ token, refreshToken, user }) {
  if (token) localStorage.setItem('token', token);
  if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
  if (user) localStorage.setItem('user', JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function parseResponse(response) {
  if (response.status === 204) {
    return { success: true };
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = data.errors?.map((e) => e.message).join(', ');
    throw new Error(detail || data.message || `Request failed (${response.status})`);
  }
  return data;
}

async function authFetch(url, options = {}, retry = true) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const response = await fetch(url, { ...options, headers });

  if (response.status === 401 && retry && getRefreshToken()) {
    try {
      const refreshed = await refreshAuthToken();
      if (refreshed?.token) {
        return authFetch(url, options, false);
      }
    } catch {
      clearAuthSession();
    }
  }

  return parseResponse(response);
}

export async function loginUser(credentials) {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  const data = await parseResponse(response);
  saveAuthSession(data);
  return data;
}

export async function registerUser(userData) {
  const response = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  });
  const data = await parseResponse(response);
  saveAuthSession(data);
  return data;
}

export async function refreshAuthToken() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) throw new Error('No refresh token available');

  const response = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  const data = await parseResponse(response);
  saveAuthSession(data);
  return data;
}

export async function getAllStudents({ page = 1, limit = 10, search = '', sort = '-createdAt' } = {}) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sort,
  });
  if (search.trim()) {
    params.set('search', search.trim());
  }
  return authFetch(`${API_BASE}/students?${params.toString()}`);
}

export async function getStudentById(id) {
  return authFetch(`${API_BASE}/students/${id}`);
}

export async function createStudent(data) {
  return authFetch(`${API_BASE}/students`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateStudent(id, data) {
  return authFetch(`${API_BASE}/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function patchStudent(id, data) {
  return authFetch(`${API_BASE}/students/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteStudent(id) {
  return authFetch(`${API_BASE}/students/${id}`, {
    method: 'DELETE',
  });
}
