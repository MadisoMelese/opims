import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Stethoscope, Plus, ArrowLeft } from 'lucide-react';
import api from '../../api/axios';
import useAuthStore from '../../store/authStore';
import { can, CAN_EDIT_MEDICAL } from '../../config/permissions';

// ─── Sub-components ───────────────────────────────────────────────────────────

const Section = ({ title, children }) => (
  <div className="bg-white rounded-xl shadow-sm p-5">
    <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">{title}</h3>
    {children}
  </div>
);

const Tag = ({ label }) => (
  <span className="bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded-full">{label}</span>
);

const MENTAL_HEALTH_BADGE = {
  stable:             'bg-green-100 text-green-700',
  under_observation:  'bg-yellow-100 text-yellow-700',
  requires_treatment: 'bg-red-100 text-red-700',
  not_assessed:       'bg-gray-100 text-gray-500',
};

// ─── Add Treatment Modal ──────────────────────────────────────────────────────

const AddTreatmentModal = ({ inmateId, onClose, onSuccess }) => {
  const [form, setForm] = useState({ description: '', prescribedBy: '', medications: '', followUpDate: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post(`/medical/inmate/${inmateId}/treatments`, {
        ...form,
        medications: form.medications ? form.medications.split(',').map((m) => m.trim()) : [],
      });
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add treatment.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="font-semibold text-gray-800">Add Treatment Entry</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">×</button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Description *</label>
            <textarea required rows={2} className={inputCls} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Prescribed By</label>
            <input className={inputCls} value={form.prescribedBy} onChange={(e) => setForm((p) => ({ ...p, prescribedBy: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Medications (comma-separated)</label>
            <input className={inputCls} placeholder="e.g. Amoxicillin 500mg, Paracetamol" value={form.medications} onChange={(e) => setForm((p) => ({ ...p, medications: e.target.value }))} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Follow-up Date</label>
            <input type="date" className={inputCls} value={form.followUpDate} onChange={(e) => setForm((p) => ({ ...p, followUpDate: e.target.value }))} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={loading} className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-60">
              {loading ? 'Saving…' : 'Add Treatment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

const MedicalPage = () => {
  const { inmateId } = useParams();
  const { user } = useAuthStore();
  const role = user?.role;

  const [record, setRecord]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [showAddTreatment, setShowAddTreatment] = useState(false);

  // If no inmateId in URL, show a search/list view
  const [inmateSearch, setInmateSearch] = useState('');
  const [inmates, setInmates]           = useState([]);
  const [searching, setSearching]       = useState(false);

  const fetchRecord = async () => {
    if (!inmateId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/medical/inmate/${inmateId}`);
      setRecord(data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load medical record.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRecord(); }, [inmateId]);

  const searchInmates = async () => {
    if (!inmateSearch.trim()) return;
    setSearching(true);
    try {
      const { data } = await api.get('/inmates', { params: { search: inmateSearch, limit: 10 } });
      setInmates(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  // ── No inmateId — show search ──
  if (!inmateId) {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-5">
        <div className="flex items-center gap-2">
          <Stethoscope size={20} className="text-green-600" />
          <h2 className="text-xl font-semibold text-gray-800">Medical Records</h2>
        </div>
        <p className="text-sm text-gray-500">Search for an inmate to view or update their medical record.</p>

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Search by name or PIN…"
            value={inmateSearch}
            onChange={(e) => setInmateSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && searchInmates()}
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <button
            onClick={searchInmates}
            disabled={searching}
            className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-60"
          >
            {searching ? 'Searching…' : 'Search'}
          </button>
        </div>

        {inmates.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase border-b">
                <tr>
                  <th className="px-4 py-3 text-left">PIN</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Facility</th>
                  <th className="px-4 py-3 text-left"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {inmates.map((inmate) => (
                  <tr key={inmate._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-blue-700">{inmate.prisonerPin}</td>
                    <td className="px-4 py-3 font-medium">{inmate.fullName}</td>
                    <td className="px-4 py-3 text-gray-500">{inmate.facilityId}</td>
                    <td className="px-4 py-3">
                      <Link to={`/medical/${inmate._id}`} className="text-green-600 hover:underline text-xs font-medium">
                        Open Record →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // ── With inmateId — show record ──
  if (loading) return (
    <div className="p-6 flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-green-600" />
    </div>
  );
  if (error) return <p className="p-6 text-red-500">{error}</p>;
  if (!record) return null;

  const inmate = record.inmate;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/medical" className="text-gray-400 hover:text-gray-600">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h2 className="text-xl font-semibold text-gray-800">Medical Record</h2>
            <p className="text-sm text-gray-500">
              {inmate?.fullName} · <span className="font-mono text-blue-700">{inmate?.prisonerPin}</span>
            </p>
          </div>
        </div>
        <Link to={`/inmates/${inmateId}`} className="text-xs text-blue-600 hover:underline">
          View Inmate Profile →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Baseline health */}
        <Section title="Baseline Health">
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Blood Type</span>
              <span className="font-medium">{record.bloodType ?? '—'}</span>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Allergies</p>
              <div className="flex flex-wrap gap-1">
                {record.allergies?.length > 0
                  ? record.allergies.map((a) => <Tag key={a} label={a} />)
                  : <span className="text-xs text-gray-400">None recorded</span>}
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-1">Chronic Conditions</p>
              <div className="flex flex-wrap gap-1">
                {record.chronicConditions?.length > 0
                  ? record.chronicConditions.map((c) => <Tag key={c} label={c} />)
                  : <span className="text-xs text-gray-400">None recorded</span>}
              </div>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Mental Health</span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${MENTAL_HEALTH_BADGE[record.mentalHealthStatus] ?? 'bg-gray-100 text-gray-500'}`}>
                {record.mentalHealthStatus?.replace('_', ' ') ?? '—'}
              </span>
            </div>
            {record.lastExaminedAt && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Last Examined</span>
                <span className="text-gray-700">{new Date(record.lastExaminedAt).toLocaleDateString()}</span>
              </div>
            )}
          </div>
        </Section>

        {/* Rehabilitation programs */}
        <Section title="Rehabilitation Programs">
          {record.rehabilitationPrograms?.length > 0 ? (
            <ul className="space-y-2">
              {record.rehabilitationPrograms.map((p, i) => (
                <li key={i} className="flex justify-between text-sm">
                  <span className="text-gray-700">{p.programName}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    p.status === 'completed' ? 'bg-green-100 text-green-700' :
                    p.status === 'dropped'   ? 'bg-red-100 text-red-700' :
                    'bg-blue-100 text-blue-700'
                  }`}>{p.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-400">No programs recorded.</p>
          )}
        </Section>
      </div>

      {/* Treatments */}
      <Section title="Treatment History">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs text-gray-400">{record.treatments?.length ?? 0} entries</p>
          {can(role, CAN_EDIT_MEDICAL) && (
            <button
              onClick={() => setShowAddTreatment(true)}
              className="flex items-center gap-1.5 text-xs bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700"
            >
              <Plus size={13} />
              Add Treatment
            </button>
          )}
        </div>
        {record.treatments?.length > 0 ? (
          <div className="space-y-3">
            {[...record.treatments].reverse().map((t) => (
              <div key={t._id} className="border border-gray-100 rounded-lg p-3 text-sm">
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-gray-800">{t.description}</span>
                  <span className="text-xs text-gray-400">{new Date(t.date).toLocaleDateString()}</span>
                </div>
                {t.prescribedBy && <p className="text-xs text-gray-500">By: {t.prescribedBy}</p>}
                {t.medications?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {t.medications.map((m) => <Tag key={m} label={m} />)}
                  </div>
                )}
                {t.followUpDate && (
                  <p className="text-xs text-blue-600 mt-1">Follow-up: {new Date(t.followUpDate).toLocaleDateString()}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400">No treatments recorded.</p>
        )}
      </Section>

      {/* Hospital referrals */}
      <Section title="Hospital Referrals">
        {record.hospitalReferrals?.length > 0 ? (
          <div className="space-y-3">
            {record.hospitalReferrals.map((r) => (
              <div key={r._id} className="border border-gray-100 rounded-lg p-3 text-sm">
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-gray-800">{r.hospitalName}</span>
                  <span className="text-xs text-gray-400">{new Date(r.referralDate).toLocaleDateString()}</span>
                </div>
                {r.reason && <p className="text-xs text-gray-500">Reason: {r.reason}</p>}
                {r.returnDate && <p className="text-xs text-gray-500">Returned: {new Date(r.returnDate).toLocaleDateString()}</p>}
                {r.outcome && <p className="text-xs text-green-700 mt-1">Outcome: {r.outcome}</p>}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400">No referrals recorded.</p>
        )}
      </Section>

      {showAddTreatment && (
        <AddTreatmentModal
          inmateId={inmateId}
          onClose={() => setShowAddTreatment(false)}
          onSuccess={() => { setShowAddTreatment(false); fetchRecord(); }}
        />
      )}
    </div>
  );
};

export default MedicalPage;
