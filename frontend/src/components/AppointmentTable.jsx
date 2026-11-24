export default function AppointmentTable({ items, onEdit, onDelete }) {
  if (!items.length) return <p className="muted">No appointments yet. Book one using the form.</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Patient</th>
            <th>Doctor</th>
            <th>Department</th>
            <th>Date &amp; time</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a._id}>
              <td>
                {a.patientName}
                {a.reason && <div className="muted small-text">{a.reason}</div>}
              </td>
              <td>{a.doctorName}</td>
              <td>{a.department}</td>
              <td>
                {new Date(a.appointmentDate).toLocaleDateString()} {a.timeSlot}
              </td>
              <td>
                <span className={`badge ${a.status.toLowerCase()}`}>{a.status}</span>
              </td>
              <td className="actions">
                <button className="secondary" onClick={() => onEdit(a)}>
                  Edit
                </button>
                <button className="danger" onClick={() => onDelete(a._id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
