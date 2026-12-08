import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function DoctorPanel() {
  const { role, token, user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDoctors() {
      try {
        const res = await apiRequest('/doctors');
        if (active) setDoctors(res.data || []);
      } catch {
        // Non-blocking preview list
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleToggleAvailability = async (doctorId) => {
    setMessage('');
    try {
      const res = await apiRequest(`/doctors/${doctorId}`, {
        method: 'PATCH',
        token,
      });
      const updated = res.data;
      setDoctors((prev) => prev.map((d) => (d._id === updated._id ? updated : d)));
      setMessage(`Updated availability for ${updated.name} (cache invalidated).`);
    } catch (err) {
      setMessage(err.message || 'Failed to update availability.');
    }
  };

  return (
    <section className="page-container">
      <div className="panel">
        <div className="panel-header">
          <h1>Doctor Consultation Panel</h1>
          <p className="muted">
            Signed in as {user?.name || 'Doctor'}. Manage clinic availability and patient visit progression.
          </p>
        </div>

        <div className="doctor-section">
          <h2>Appointment Status Updates</h2>
          <p className="muted">
            Status workflow placeholder: move checked-in patients sequentially from{' '}
            <code>booked → checked-in → in-consultation → completed</code> via{' '}
            <code>PATCH /api/v1/appointments/:id/status</code>.
          </p>
        </div>

        <div className="doctor-section">
          <h2>Doctor Availability Controls</h2>
          {message && <div className="alert alert-success">{message}</div>}
          {loading ? (
            <p className="loading-text">Loading doctor directory...</p>
          ) : (
            <div className="doctor-list">
              {doctors.map((doc) => (
                <div key={doc._id} className="doctor-row">
                  <div>
                    <strong>{doc.name}</strong> — {doc.specialization} (₹{doc.consultationFee})
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${doc.isAvailable ? 'btn-outline' : 'btn-primary'}`}
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    {doc.isAvailable ? 'Available (Toggle Off)' : 'Unavailable (Toggle On)'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
