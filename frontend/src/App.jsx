import { useCallback, useEffect, useState } from 'react';
import {
  clearAuthSession,
  createStudent,
  deleteStudent,
  getAllStudents,
  getStoredUser,
  updateStudent,
} from './api/studentService';
import LoginForm from './components/LoginForm';
import StudentForm from './components/StudentForm';
import StudentList from './components/StudentList';

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('-createdAt');

  const [status, setStatus] = useState(null); // { type: 'success' | 'error', message: string }

  const fetchStudents = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await getAllStudents({ page, limit: 10, search, sort });
      setStudents(res.data || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Failed to load students' });
      if (err.message?.toLowerCase().includes('token') || err.message?.toLowerCase().includes('access denied')) {
        clearAuthSession();
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, [user, page, search, sort]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleSaveStudent = async (payload, studentId) => {
    setStatus(null);
    try {
      if (studentId) {
        await updateStudent(studentId, payload);
        setStatus({ type: 'success', message: `Updated ${payload.name} successfully.` });
        setEditingStudent(null);
      } else {
        await createStudent(payload);
        setStatus({ type: 'success', message: `Registered ${payload.name} successfully.` });
      }
      await fetchStudents();
      return true;
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Failed to save student' });
      return false;
    }
  };

  const handleDeleteStudent = async (student) => {
    if (!window.confirm(`Delete student ${student.name} (${student.rollNumber})?`)) {
      return;
    }
    setStatus(null);
    try {
      await deleteStudent(student._id);
      setStatus({ type: 'success', message: `Deleted ${student.name} successfully.` });
      if (editingStudent?._id === student._id) {
        setEditingStudent(null);
      }
      await fetchStudents();
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Failed to delete student' });
    }
  };

  const handleLogout = () => {
    clearAuthSession();
    setUser(null);
    setStudents([]);
    setEditingStudent(null);
    setStatus(null);
  };

  return (
    <div>
      <header className="app-header">
        <h1>Student Management REST API</h1>
        {user && (
          <div className="header-user">
            <span>
              Signed in as <strong>{user.name}</strong> ({user.email})
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </header>

      {!user ? (
        <LoginForm
          onAuthSuccess={(loggedInUser) => {
            setUser(loggedInUser);
            setStatus({ type: 'success', message: `Welcome back, ${loggedInUser.name}!` });
          }}
        />
      ) : (
        <main className="container">
          {status && (
            <div className={`alert ${status.type === 'success' ? 'alert-success' : 'alert-error'}`}>
              <span>{status.message}</span>
              <button
                type="button"
                className="btn btn-sm"
                style={{ background: 'transparent', color: 'inherit' }}
                onClick={() => setStatus(null)}
              >
                ×
              </button>
            </div>
          )}

          <div className="grid-layout">
            <StudentForm
              editingStudent={editingStudent}
              onSave={handleSaveStudent}
              onCancelEdit={() => setEditingStudent(null)}
            />

            <StudentList
              students={students}
              loading={loading}
              search={search}
              onSearchChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              sort={sort}
              onSortChange={(value) => {
                setSort(value);
                setPage(1);
              }}
              page={page}
              totalPages={totalPages}
              total={total}
              onPageChange={setPage}
              onEdit={(student) => setEditingStudent(student)}
              onDelete={handleDeleteStudent}
            />
          </div>
        </main>
      )}
    </div>
  );
}
