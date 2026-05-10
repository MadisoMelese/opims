import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarCheck, Check, X, Clock, Plus } from 'lucide-react';
import api from '../../api/axios';
import useAuthStore from '../../store/authStore';

const STATUS_BADGE = {
  pending:   { cls: 'bg-yellow-100 text-yellow-700', label: 'Pending' },
  approved:  { cls: 'bg-green-100 text-green-700',  label: 'Approved' },
  rejected:  { cls: 'bg-red-100 text-red-700',      label: 'Rejected' },
  completed: { cls: 'bg-gray-100 text-gray-600',    label: 'Completed' },
  cancelled: { cls: 'bg-gray-100 text-gray-400',    label: 'Cancelled' },
};

// ─── Book Visit Modal ──────────────────────────────────────────────────────────

const BookVisitModal = ({ onClose, onSuccess }) => {
  const [form, setForm] = useState({
    inmate: '', visitorName: '', visitorIdNumber: '', visitorIdType: 'national_id',
    visitorPhone: '', relationshipToInmate: 'family', requestedDate: '', duration: 30,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/visitations', form);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to book visit.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="font-semibold text-gray-800">Book a Visit</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">Inmate PIN or ID *</label>
              <input required className={inputCls} placeholder="ETH-PR-2026-000001 or MongoDB ID" value={form.inmate} onChange={(e) => set('inmate', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Visitor Name *</label>
              <input required className={inputCls} value={form.visitorName} onChange={(e) => set('visitorName', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Visitor ID Number *</label>
              <input required className={inputCls} value={form.visitorIdNumber} onChange={(e) => set('visitorIdNumber', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">ID Type</label>
              <select className={inputCls} value={form.visitorIdType} onChange={(e) => set('visitorIdType', e.target.value)}>
                <option value="national_id">National ID</option>
                <option value="passport">Passport</option>
                <option value="drivers_license">Driver's License</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
              <input className={inputCls} value={form.visitorPhone} onChange={(e) => set('visitorPhone', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Relationship *</label>
              <select required className={inputCls} value={form.relationshipToInmate} onChange={(e) => set('relationshipToInmate', e.target.value)}>
                <option value="family">Family</option>
                <option value="legal_counsel">Legal Counsel</option>
                <option value="friend">Friend</option>
                <option value="ngo_representative">NGO Representative</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Requested Date *</label>
              <input required type="datetime-local" className={inputCls} value={form.requestedDate} onChange={(e) => set('requestedDate', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Duration (minutes)</label>
              <select className={inputCls} value={form.duration} onChange={(e) => set('duration', Number(e.target.value))}>
                <option value={30}>30 min</option>
                <option value={60}>60 min</option>
                <option value={90}>90 min</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={loading} className="px-4 py-2 text-sm bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60">
              {loading ? 'Submitting…' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Review Modal ──────────────────────────────────────────────────────────────

const ReviewModal = ({ visit, onClose, onSuccess }) => {
  const [decision, setDecision] = useState('approved');
  const [scheduledDate, setScheduledDate] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const body = { status: decision };
      if (decision === 'approved' && scheduledDate) body.scheduledDate = scheduledDate;
      if (decision === 'rejected' && rejectionReason) body.rejectionReason = rejectionReason;
      await api.patch(`/visitations/${visit._id}/review`, body);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Review failed.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="font-semibold text-gray-800">Review Visit Request</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

          <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1">
            <p><span className="text-gray-500">Visitor:</span> <strong>{visit.visitorName}</strong></p>
            <p><span className="text-gray-500">Inmate:</span> <strong>{visit.inmate?.fullName}</strong></p>
            <p><span className="text-gray-500">Requested:</span> {new Date(visit.requestedDate).toLocaleString()}</p>
            <p><span className="text-gray-500">Relationship:</span> {visit.relationshipToInmate}</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">Decision</label>
            <div className="flex gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" value="approved" checked={decision === 'approved'} onChange={() => setDecision('approved')} />
                <span className="text-sm text-green-700 font-medium">Approve</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" value="rejected" checked={decision === 'rejected'} onChange={() => setDecision('rejected')} />
                <span className="text-sm text-red-700 font-medium">Reject</span>
              </label>
            </div>
          </div>

          {decision === 'approved' && (
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Scheduled Date & Time</label>
              <input type="datetime-local" className={inputCls} value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} />
            </div>
          )}

          {decision === 'rejected' && (
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Rejection Reason *</label>
              <textarea required rows={3} className={inputCls} value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="Explain why the visit is being rejected…" />
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
            <button
              type="submit"
              disabled={loading}
              className={`px-4 py-2 text-sm text-white rounded-lg disabled:opacity-60 ${decision === 'approved' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
            >
              {loading ? 'Saving…' : decision === 'approved' ? 'Approve Visit' : 'Reject Visit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Main Page ─────────────────────────────────────────────────────────────────

const VisitationPage = () => {
  const { t } = useTranslation();
  const hasRole = useAuthStore((s) => s.hasRole);

  const [visits, setVisits] = useState([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showBookModal, setShowBookModal] = useState(false);
  const [reviewTarget, setReviewTarget] = useState(null);

  const LIMIT = 20;

  const fetchVisits = async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/visitations', { params });
      setVisits(data.data);
      setTotal(data.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchVisits(); }, [page, statusFilter]);

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">{t('visitation')}</h2>
          <p className="text-sm text-gray-400 mt-0.5">{total} requests</p>
        </div>
        <button
          onClick={() => setShowBookModal(true)}
          className="flex items-center gap-2 bg-blue-700 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-800 transition"
        >
          <Plus size={16} />
          {t('bookVisit')}
        </button>
      </div>

      {/* Status tabs */}
      <div className="flex gap-2 border-b border-gray-200">
        {['pending', 'approved', 'completed', 'rejected', ''].map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition -mb-px ${
              statusFilter === s ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase text-xs border-b">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Visitor</th>
              <th className="px-4 py-3 text-left font-medium">Inmate</th>
              <th className="px-4 py-3 text-left font-medium">Relationship</th>
              <th className="px-4 py-3 text-left font-medium">Requested</th>
              <th className="px-4 py-3 text-left font-medium">Scheduled</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              {hasRole('administrator', 'prison_officer') && (
                <th className="px-4 py-3 text-left font-medium">Actions</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={7} className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
              </td></tr>
            ) : visits.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-12 text-gray-400">{t('noData')}</td></tr>
            ) : (
              visits.map((v) => {
                const badge = STATUS_BADGE[v.status] || STATUS_BADGE.pending;
                return (
                  <tr key={v._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{v.visitorName}</p>
                      <p className="text-xs text-gray-400">{v.visitorIdNumber}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{v.inmate?.fullName || '—'}</p>
                      <p className="text-xs text-blue-600 font-mono">{v.inmate?.prisonerPin}</p>
                    </td>
                    <td className="px-4 py-3 capitalize text-gray-600">{v.relationshipToInmate?.replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {new Date(v.requestedDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {v.scheduledDate ? new Date(v.scheduledDate).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${badge.cls}`}>
                        {badge.label}
                      </span>
                      {v.rejectionReason && (
                        <p className="text-xs text-red-500 mt-0.5 max-w-[160px] truncate" title={v.rejectionReason}>
                          {v.rejectionReason}
                        </p>
                      )}
                    </td>
                    {hasRole('administrator', 'prison_officer') && (
                      <td className="px-4 py-3">
                        {v.status === 'pending' && (
                          <button
                            onClick={() => setReviewTarget(v)}
                            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
                          >
                            <CalendarCheck size={13} />
                            Review
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-end gap-2 text-sm">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 border rounded-lg disabled:opacity-40">Prev</button>
          <span className="px-3 py-1 border rounded-lg bg-white">{page} / {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 border rounded-lg disabled:opacity-40">Next</button>
        </div>
      )}

      {/* Modals */}
      {showBookModal && (
        <BookVisitModal
          onClose={() => setShowBookModal(false)}
          onSuccess={() => { setShowBookModal(false); fetchVisits(); }}
        />
      )}
      {reviewTarget && (
        <ReviewModal
          visit={reviewTarget}
          onClose={() => setReviewTarget(null)}
          onSuccess={() => { setReviewTarget(null); fetchVisits(); }}
        />
      )}
    </div>
  );
};

export default VisitationPage;
