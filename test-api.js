/**
 * Automated API verification script for Student Management REST API.
 * Starts the real Express app (Helmet, CORS, express.json, authRoutes, studentRoutes,
 * authMiddleware, express-validator, bcryptjs, jsonwebtoken, error middleware).
 *
 * If TEST_USE_REAL_DB=true, connects to MONGODB_URI from .env.
 * Otherwise, stubs Mongoose connection & model queries in-memory so all HTTP endpoints
 * can be verified without requiring a local mongod binary or Atlas credentials.
 */
require('dotenv').config();
const assert = require('assert');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { app } = require('./server');
const Student = require('./models/Student');
const User = require('./models/User');
const { sampleStudents } = require('./seed');

const PORT = 3099;
const BASE_URL = `http://localhost:${PORT}`;

function setupInMemoryModelStubs() {
  const users = [];
  const students = [];
  const newId = () => new mongoose.Types.ObjectId().toString();

  User.findOne = (query) => {
    const found = users.find((u) => u.email === query.email?.toLowerCase()) || null;
    return {
      select: async () => found,
      then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
    };
  };

  User.findById = async (id) => users.find((u) => u._id === String(id)) || null;

  User.create = async ({ name, email, password, role = 'user' }) => {
    const existing = users.find((u) => u.email === email.toLowerCase());
    if (existing) {
      const err = new Error('Duplicate key');
      err.code = 11000;
      err.keyPattern = { email: 1 };
      throw err;
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const doc = {
      _id: newId(),
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      comparePassword: (candidate) => bcrypt.compare(candidate, hashedPassword),
    };
    users.push(doc);
    return doc;
  };

  const matchesFilter = (doc, filter) => {
    if (!filter || !filter.$or) return true;
    return filter.$or.some((cond) => {
      const [key, regex] = Object.entries(cond)[0];
      return regex.test(doc[key] || '');
    });
  };

  Student.countDocuments = async (filter = {}) =>
    students.filter((s) => matchesFilter(s, filter)).length;

  Student.aggregate = async (pipeline) => {
    const matchStage = pipeline.find((s) => s.$match)?.$match || {};
    const sortDir = pipeline.find((s) => s.$sort)?.$sort?.averageScore ?? -1;
    const skip = pipeline.find((s) => s.$skip)?.$skip || 0;
    const limit = pipeline.find((s) => s.$limit)?.$limit || 10;

    const avg = (s) =>
      s.marks && s.marks.length
        ? s.marks.reduce((acc, m) => acc + Number(m.score), 0) / s.marks.length
        : 0;

    return students
      .filter((s) => matchesFilter(s, matchStage))
      .sort((a, b) => (avg(a) - avg(b)) * sortDir)
      .slice(skip, skip + limit);
  };

  Student.find = (filter = {}) => {
    let items = students.filter((s) => matchesFilter(s, filter));
    const chain = {
      sort: (sortBy) => {
        const desc = sortBy.startsWith('-');
        const field = desc ? sortBy.slice(1) : sortBy;
        items = [...items].sort((a, b) => {
          if (a[field] < b[field]) return desc ? 1 : -1;
          if (a[field] > b[field]) return desc ? -1 : 1;
          return 0;
        });
        return chain;
      },
      skip: (n) => {
        items = items.slice(n);
        return chain;
      },
      limit: (n) => {
        items = items.slice(0, n);
        return chain;
      },
      then: (resolve, reject) => Promise.resolve(items).then(resolve, reject),
    };
    return chain;
  };

  Student.findById = async (id) => students.find((s) => s._id === String(id)) || null;

  Student.create = async (data) => {
    const doc = {
      _id: newId(),
      name: data.name,
      rollNumber: data.rollNumber.toUpperCase(),
      email: data.email.toLowerCase(),
      marks: data.marks || [],
      enrolledAt: data.enrolledAt || new Date(),
      isActive: typeof data.isActive === 'boolean' ? data.isActive : true,
      createdAt: new Date(),
    };
    students.push(doc);
    return doc;
  };

  Student.insertMany = async (docs) => Promise.all(docs.map((d) => Student.create(d)));

  Student.findByIdAndUpdate = async (id, update) => {
    const idx = students.findIndex((s) => s._id === String(id));
    if (idx === -1) return null;
    const patch = update.$set ? update.$set : update;
    students[idx] = { ...students[idx], ...patch };
    return students[idx];
  };

  Student.findByIdAndDelete = async (id) => {
    const idx = students.findIndex((s) => s._id === String(id));
    if (idx === -1) return null;
    return students.splice(idx, 1)[0];
  };
}

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

async function runTests() {
  const useRealDb = process.env.TEST_USE_REAL_DB === 'true';
  if (useRealDb) {
    await mongoose.connect(process.env.MONGODB_URI);
  } else {
    setupInMemoryModelStubs();
  }

  const server = await new Promise((resolve) => {
    const s = app.listen(PORT, () => resolve(s));
  });

  const results = [];

  try {
    // 1. Health Check
    const health = await request('/health');
    assert.strictEqual(health.status, 200);
    assert.deepStrictEqual(health.body, {
      status: 'ok',
      message: 'Student Management API is running',
    });
    results.push('GET /health -> 200 OK {"status":"ok","message":"Student Management API is running"}');

    // 2. Protected route without token -> 401
    const unauth = await request('/api/students');
    assert.strictEqual(unauth.status, 401);
    assert.strictEqual(unauth.body.success, false);
    results.push('GET /api/students (no token) -> 401 Unauthorized');

    // 3. Register User
    const reg = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Meera Sharma',
        email: 'meera@ait.edu',
        password: 'Password123!',
      }),
    });
    assert.strictEqual(reg.status, 201);
    assert.strictEqual(reg.body.success, true);
    assert.ok(reg.body.token);
    assert.ok(reg.body.refreshToken);
    assert.strictEqual(reg.body.user.password, undefined);
    results.push('POST /api/auth/register -> 201 Created (JWT issued, password hidden)');

    // 4. Login User
    const login = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: 'meera@ait.edu',
        password: 'Password123!',
      }),
    });
    assert.strictEqual(login.status, 200);
    assert.strictEqual(login.body.success, true);
    const { token, refreshToken } = login.body;
    results.push('POST /api/auth/login -> 200 OK (JWT 7d token + refreshToken)');

    // 5. Refresh Token
    const refresh = await request('/api/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    assert.strictEqual(refresh.status, 200);
    assert.ok(refresh.body.token);
    results.push('POST /api/auth/refresh -> 200 OK (new access token issued)');

    const authHeaders = { Authorization: `Bearer ${token}` };

    // Seed sample students for pagination/search/sort testing
    await Student.insertMany(sampleStudents);

    // 6. Create Student (POST)
    const created = await request('/api/students', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Kiran Kumar',
        rollNumber: '1AT22IS099',
        email: 'kiran.kumar@ait.edu',
        marks: [
          { subject: 'DBMS', score: 88 },
          { subject: 'AI Lab', score: 92 },
        ],
        isActive: true,
      }),
    });
    assert.strictEqual(created.status, 201);
    assert.strictEqual(created.body.success, true);
    assert.ok(created.body.id);
    const createdId = created.body.id;
    results.push(`POST /api/students -> 201 Created (id: ${createdId})`);

    // 7. Fetch all with pagination & sort
    const listAll = await request('/api/students?page=1&limit=5&sort=marks', {
      headers: authHeaders,
    });
    assert.strictEqual(listAll.status, 200);
    assert.strictEqual(listAll.body.success, true);
    assert.strictEqual(listAll.body.data.length, 5);
    assert.strictEqual(listAll.body.total, 13);
    assert.strictEqual(listAll.body.page, 1);
    assert.strictEqual(listAll.body.limit, 5);
    assert.strictEqual(listAll.body.totalPages, 3);
    results.push('GET /api/students?page=1&limit=5&sort=marks -> 200 OK (total: 13, totalPages: 3)');

    // 8. Search filter
    const searchRes = await request('/api/students?search=Meera', {
      headers: authHeaders,
    });
    assert.strictEqual(searchRes.status, 200);
    assert.ok(searchRes.body.data.some((s) => s.name.includes('Meera')));
    results.push('GET /api/students?search=Meera -> 200 OK (filtered results)');

    // 9. Fetch one student (GET /:id)
    const fetchOne = await request(`/api/students/${createdId}`, {
      headers: authHeaders,
    });
    assert.strictEqual(fetchOne.status, 200);
    assert.strictEqual(fetchOne.body.data.rollNumber, '1AT22IS099');
    results.push('GET /api/students/:id -> 200 OK');

    // 10. Full update (PUT /:id)
    const putRes = await request(`/api/students/${createdId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Kiran Kumar V',
        rollNumber: '1AT22IS099',
        email: 'kiran.v@ait.edu',
        marks: [{ subject: 'DBMS', score: 95 }],
        isActive: true,
      }),
    });
    assert.strictEqual(putRes.status, 200);
    assert.strictEqual(putRes.body.data.name, 'Kiran Kumar V');
    results.push('PUT /api/students/:id -> 200 OK (full update)');

    // 11. Partial update (PATCH /:id)
    const patchRes = await request(`/api/students/${createdId}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ isActive: false }),
    });
    assert.strictEqual(patchRes.status, 200);
    assert.strictEqual(patchRes.body.data.isActive, false);
    results.push('PATCH /api/students/:id -> 200 OK (partial update)');

    // 12. Delete student (DELETE /:id)
    const delRes = await request(`/api/students/${createdId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.strictEqual(delRes.status, 204);
    results.push('DELETE /api/students/:id -> 204 No Content');

    // 13. Confirm deleted returns 404
    const afterDel = await request(`/api/students/${createdId}`, {
      headers: authHeaders,
    });
    assert.strictEqual(afterDel.status, 404);
    results.push('GET /api/students/:id (after delete) -> 404 Not Found');

    console.log('\n=== ALL 13 API TESTS PASSED ===');
    results.forEach((line) => console.log(`  [PASS] ${line}`));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (useRealDb) {
      await mongoose.disconnect();
    }
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
