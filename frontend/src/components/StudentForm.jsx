import { useEffect, useState } from 'react';

const emptyMark = () => ({ subject: '', score: '' });

export default function StudentForm({ editingStudent, onSave, onCancelEdit }) {
  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [email, setEmail] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [marks, setMarks] = useState([emptyMark()]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingStudent) {
      setName(editingStudent.name || '');
      setRollNumber(editingStudent.rollNumber || '');
      setEmail(editingStudent.email || '');
      setIsActive(typeof editingStudent.isActive === 'boolean' ? editingStudent.isActive : true);
      setMarks(
        editingStudent.marks && editingStudent.marks.length > 0
          ? editingStudent.marks.map((m) => ({ subject: m.subject, score: String(m.score) }))
          : [emptyMark()]
      );
    } else {
      resetForm();
    }
  }, [editingStudent]);

  function resetForm() {
    setName('');
    setRollNumber('');
    setEmail('');
    setIsActive(true);
    setMarks([emptyMark()]);
  }

  const handleMarkChange = (index, field, value) => {
    setMarks((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const addMarkRow = () => setMarks((prev) => [...prev, emptyMark()]);

  const removeMarkRow = (index) => {
    setMarks((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : [emptyMark()]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const cleanedMarks = marks
      .filter((m) => m.subject.trim() !== '' && m.score !== '')
      .map((m) => ({ subject: m.subject.trim(), score: Number(m.score) }));

    const payload = {
      name: name.trim(),
      rollNumber: rollNumber.trim().toUpperCase(),
      email: email.trim(),
      marks: cleanedMarks,
      isActive,
    };

    try {
      const ok = await onSave(payload, editingStudent?._id);
      if (ok && !editingStudent) {
        resetForm();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <h2>{editingStudent ? 'Edit Student Record' : 'Student Registration Form'}</h2>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="student-name">Student Name</label>
          <input
            id="student-name"
            type="text"
            placeholder="e.g. Meera Sharma"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="student-roll">Roll Number</label>
          <input
            id="student-roll"
            type="text"
            placeholder="e.g. 1AT22IS042"
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="student-email">Email Address</label>
          <input
            id="student-email"
            type="email"
            placeholder="e.g. meera.sharma@ait.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label>Subject Marks (0–100)</label>
          {marks.map((mark, idx) => (
            <div className="marks-row" key={idx}>
              <input
                type="text"
                placeholder="Subject (e.g. DBMS)"
                value={mark.subject}
                onChange={(e) => handleMarkChange(idx, 'subject', e.target.value)}
              />
              <input
                type="number"
                placeholder="Score"
                min="0"
                max="100"
                value={mark.score}
                onChange={(e) => handleMarkChange(idx, 'score', e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => removeMarkRow(idx)}
                title="Remove subject"
              >
                ×
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-secondary btn-sm" onClick={addMarkRow}>
            + Add Subject
          </button>
        </div>

        <div className="checkbox-row">
          <input
            id="student-active"
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          <label htmlFor="student-active">Active Student</label>
        </div>

        <div className="btn-row">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : editingStudent ? 'Update Student' : 'Add Student'}
          </button>
          {editingStudent && (
            <button type="button" className="btn btn-secondary" onClick={onCancelEdit}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
