export default function StudentList({
  students,
  loading,
  search,
  onSearchChange,
  sort,
  onSortChange,
  page,
  totalPages,
  total,
  onPageChange,
  onEdit,
  onDelete,
}) {
  return (
    <div className="card">
      <h2>Student Records ({total})</h2>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search by name, roll number, or email..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <select value={sort} onChange={(e) => onSortChange(e.target.value)}>
          <option value="-createdAt">Newest First</option>
          <option value="name">Name (A–Z)</option>
          <option value="-name">Name (Z–A)</option>
          <option value="marks">Marks (High–Low)</option>
          <option value="marks_asc">Marks (Low–High)</option>
        </select>
      </div>

      {loading ? (
        <p style={{ color: '#64748b', padding: '1rem 0' }}>Loading students...</p>
      ) : students.length === 0 ? (
        <p style={{ color: '#64748b', padding: '1rem 0' }}>
          No students found. Use the form on the left to add a student.
        </p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Roll No</th>
                <th>Student</th>
                <th>Marks</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student._id}>
                  <td>
                    <strong>{student.rollNumber}</strong>
                  </td>
                  <td>
                    <div>{student.name}</div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{student.email}</div>
                  </td>
                  <td>
                    {student.marks && student.marks.length > 0 ? (
                      student.marks.map((m, i) => (
                        <span className="mark-pill" key={i}>
                          {m.subject}: {m.score}
                        </span>
                      ))
                    ) : (
                      <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>No marks</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${student.isActive ? 'badge-active' : 'badge-inactive'}`}>
                      {student.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="btn-row">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onEdit(student)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onDelete(student)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="pagination">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
