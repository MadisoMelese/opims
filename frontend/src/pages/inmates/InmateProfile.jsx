import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Edit, Stethoscope, Lock, X, Calculator, ChevronDown } from 'lucide-react';
import api from '../../api/axios';
import useAuthStore from '../../store/authStore';
import {
  can,
  CAN_EDIT_INMATE,
  CAN_UPDATE_STATUS,
  CAN_VIEW_SENTENCE,
  CAN_VIEW_MEDICAL,
} from '../../config/permissions';

// ─── Sentence modal (add / edit) ─────────────────────────────────────────────

const SENTENCE_TYPES = [
  { value: 'imprisonment',      label: 'Imprisonment' },
  { value: 'life_imprisonment', label: 'Life Imprisonment' },
  { value: 'remand',            label: 'Remand (Pre-trial)' },
  { value: 'death_penalty',     label: 'Death Penalty' },
  { value: 'suspended',         label: 'Suspended Sentence' },
];

const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';
const labelCls = 'block text-xs font-medium text-gray-600 mb-1';

const SentenceModal = ({ inmateId, existing, onClose, onSaved }) => {
  const isEdit = !!existing;

  const [form, setForm] = useState({
    sentenceType:    existing?.sentenceType    ?? 'imprisonment',
    durationMonths:  existing?.durationMonths  ?? '',
    startDate:       existing?.startDate       ? existing.startDate.slice(0, 10) : '',
    remissionMonths: existing?.remissionMonths ?? 0,
    extensionMonths: existing?.extensionMonths ?? 0,
    extensionReason: existing?.extensionReason ?? '',
    warrantNumber:   existing?.warrantNumber   ?? '',
    issuingCourt:    existing?.issuingCourt    ?? '',
  });

  const [preview,  setPreview]  = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [calcLoad, setCalcLoad] = useState(false);
  const [error,    setError]    = useState('');

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const isLifeSentence = form.sentenceType === 'life_imprisonment' || form.sentenceType === 'death_penalty';

  // Auto-preview whenever key fields change
  useEffect(() => {
    if (!form.startDate || (!isLifeSentence && !form.durationMonths)) {
      setPreview(null);
      return;
    }
    const timer = setTimeout(async () => {
      setCalcLoad(true);
      try {
        const { data } = await api.post('/sentences/calculate', {
          startDate:       form.startDate,
          durationMonths:  Number(form.durationMonths) || 0,
          remissionMonths: Number(form.remissionMonths) || 0,
          extensionMonths: Number(form.extensionMonths) || 0,
        });
        setPreview(data.data);
      } catch {
        setPreview(null);
      } finally {
        setCalcLoad(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [form.startDate, form.durationMonths, form.remissionMonths, form.extensionMonths, isLifeSentence]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = {
        ...form,
        inmate:          inmateId,
        durationMonths:  isLifeSentence ? null : Number(form.durationMonths),
        remissionMonths: Number(form.remissionMonths) || 0,
        extensionMonths: Number(form.extensionMonths) || 0,
      };
      if (isEdit) {
        await api.put(`/sentences/${existing._id}`, payload);
      } else {
        await api.post('/sentences', payload);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save sentence.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h3 className="font-semibold text-gray-900 text-base">
              {isEdit ? 'Edit Sentence' : 'Add Sentence'}
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {isEdit ? 'Update the active sentence record' : 'Create a new sentence record for this inmate'}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          <div className="px-6 py-5 space-y-5">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
                {error}
              </div>
            )}

            {/* Sentence type + warrant */}
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 sm:col-span-1">
                <label className={labelCls}>Sentence Type *</label>
                <select required className={inputCls} value={form.sentenceType} onChange={(e) => set('sentenceType', e.target.value)}>
                  {SENTENCE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Start Date *</label>
                <input required type="date" className={inputCls} value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
              </div>
            </div>

            {/* Duration — hidden for life/death */}
            {!isLifeSentence && (
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Duration (months) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    className={inputCls}
                    placeholder="e.g. 24"
                    value={form.durationMonths}
                    onChange={(e) => set('durationMonths', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Remission (months)</label>
                  <input
                    type="number"
                    min="0"
                    className={inputCls}
                    placeholder="0"
                    value={form.remissionMonths}
                    onChange={(e) => set('remissionMonths', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Extension (months)</label>
                  <input
                    type="number"
                    min="0"
                    className={inputCls}
                    placeholder="0"
                    value={form.extensionMonths}
                    onChange={(e) => set('extensionMonths', e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Extension reason */}
            {Number(form.extensionMonths) > 0 && (
              <div>
                <label className={labelCls}>Extension Reason</label>
                <input type="text" className={inputCls} placeholder="Reason for sentence extension…" value={form.extensionReason} onChange={(e) => set('extensionReason', e.target.value)} />
              </div>
            )}

            {/* Warrant + court */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Warrant Number</label>
                <input type="text" className={inputCls} placeholder="e.g. WR-2024-001" value={form.warrantNumber} onChange={(e) => set('warrantNumber', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Issuing Court</label>
                <input type="text" className={inputCls} placeholder="e.g. Federal High Court" value={form.issuingCourt} onChange={(e) => set('issuingCourt', e.target.value)} />
              </div>
            </div>

            {/* Live preview */}
            {!isLifeSentence && (
              <div className={`rounded-xl border p-4 transition-all ${preview ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'}`}>
                <div className="flex items-center gap-2 mb-3">
                  <Calculator size={14} className={preview ? 'text-blue-600' : 'text-gray-400'} />
                  <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                    Calculated Preview
                  </span>
                  {calcLoad && <span className="ml-auto text-xs text-gray-400 animate-pulse">Calculating…</span>}
                </div>
                {preview ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Expected Release', value: new Date(preview.expectedReleaseDate).toLocaleDateString() },
                      { label: 'Parole Eligible',  value: new Date(preview.paroleEligibilityDate).toLocaleDateString() },
                      { label: 'Days Remaining',   value: preview.daysRemaining > 0 ? `${preview.daysRemaining}d` : `${Math.abs(preview.daysRemaining)}d overdue` },
                      { label: 'Parole Now',        value: preview.isParoleEligible ? '✅ Yes' : '❌ No' },
                    ].map(({ label, value }) => (
                      <div key={label} className="bg-white rounded-lg px-3 py-2 border border-blue-100">
                        <p className="text-xs text-gray-400">{label}</p>
                        <p className="text-sm font-bold text-gray-800 mt-0.5">{value}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">Fill in start date and duration to see calculated dates.</p>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3 shrink-0">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-sm bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60 transition font-medium"
            >
              {loading ? 'Saving…' : isEdit ? 'Update Sentence' : 'Create Sentence'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const Section = ({ title, children }) => (
  <div className="bg-white rounded-xl shadow-sm p-5">
    <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">{title}</h3>
    {children}
  </div>
);

const Field = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-400">{label}</p>
    <p className="text-sm font-medium text-gray-800 mt-0.5">{value || '—'}</p>
  </div>
);

const StatusBadge = ({ status }) => {
  const map = {
    active:      'bg-green-100 text-green-700',
    released:    'bg-gray-100 text-gray-600',
    transferred: 'bg-yellow-100 text-yellow-700',
    deceased:    'bg-red-100 text-red-700',
    on_parole:   'bg-purple-100 text-purple-700',
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${map[status] ?? 'bg-gray-100 text-gray-600'}`}>
      {status?.replace('_', ' ')}
    </span>
  );
};

const LegalBadge = ({ legalStatus }) => {
  const map = {
    remand:          'bg-orange-100 text-orange-700',
    convicted:       'bg-red-100 text-red-700',
    parole_eligible: 'bg-blue-100 text-blue-700',
    on_parole:       'bg-purple-100 text-purple-700',
    acquitted:       'bg-green-100 text-green-700',
  };
  return legalStatus ? (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${map[legalStatus] ?? 'bg-gray-100 text-gray-600'}`}>
      {legalStatus.replace('_', ' ')}
    </span>
  ) : null;
};

// ─── Status update panel (officer / admin only) ───────────────────────────────

const StatusUpdatePanel = ({ inmate, onUpdated }) => {
  const [status, setStatus] = useState(inmate.status);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.patch(`/inmates/${inmate._id}/status`, { status });
      onUpdated();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        className="border border-gray-300 rounded-lg px-2 py-1 text-xs focus:outline-none"
      >
        <option value="active">Active</option>
        <option value="released">Released</option>
        <option value="transferred">Transferred</option>
        <option value="on_parole">On Parole</option>
        <option value="deceased">Deceased</option>
      </select>
      <button
        onClick={handleSave}
        disabled={saving || status === inmate.status}
        className="text-xs bg-blue-600 text-white px-3 py-1 rounded-lg hover:bg-blue-700 disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Update'}
      </button>
    </div>
  );
};

// ─── Restricted section placeholder ──────────────────────────────────────────

const RestrictedSection = ({ message }) => (
  <div className="bg-white rounded-xl shadow-sm p-5">
    <div className="flex items-center gap-2 text-gray-400">
      <Lock size={16} />
      <p className="text-sm">{message}</p>
    </div>
  </div>
);

// ─── Main component ───────────────────────────────────────────────────────────

const InmateProfile = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const { user } = useAuthStore();
  const role = user?.role;

  const [inmate, setInmate]     = useState(null);
  const [sentence, setSentence] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [showSentenceModal, setShowSentenceModal] = useState(false);

  const fetchData = async () => {
    try {
      const requests = [api.get(`/inmates/${id}`)];
      // Only fetch sentence if this role is allowed to see it
      if (can(role, CAN_VIEW_SENTENCE)) {
        requests.push(api.get(`/sentences/inmate/${id}`));
      }
      const [inmateRes, sentenceRes] = await Promise.all(requests);
      setInmate(inmateRes.data.data);
      if (sentenceRes) {
        const active = sentenceRes.data.data.find((s) => s.isActive);
        setSentence(active ?? null);
      }
    } catch (err) {
      setError(err.response?.data?.message || t('error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id]);

  if (loading) return (
    <div className="p-6 flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-blue-600" />
    </div>
  );
  if (error)  return <p className="p-6 text-red-500">{error}</p>;
  if (!inmate) return null;

  const daysUntilRelease = sentence?.expectedReleaseDate
    ? Math.ceil((new Date(sentence.expectedReleaseDate) - new Date()) / 86400000)
    : null;

  return (
    <div className="p-6 space-y-5 max-w-4xl mx-auto">
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Prisoner photo */}
          <div className="w-20 h-24 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shrink-0 flex items-center justify-center">
            {inmate.photographUrl
              ? <img src={inmate.photographUrl} alt={inmate.fullName} className="w-full h-full object-cover" />
              : <span className="text-3xl text-gray-300">👤</span>}
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">{inmate.fullName}</h2>
            <p className="text-sm font-mono text-blue-700 mt-0.5">{inmate.prisonerPin}</p>
            <div className="flex items-center gap-2 mt-2">
              <StatusBadge status={inmate.status} />
              <LegalBadge legalStatus={inmate.legalStatus} />
            </div>
          </div>
        </div>

        {/* Action buttons — role-gated */}
        <div className="flex flex-wrap gap-2 shrink-0">
          {can(role, CAN_EDIT_INMATE) && (
            <Link
              to={`/inmates/${id}/edit`}
              className="flex items-center gap-1.5 text-sm px-3 py-1.5 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <Edit size={14} />
              Edit Profile
            </Link>
          )}
          {can(role, CAN_VIEW_MEDICAL) && (
            <Link
              to={`/medical/${id}`}
              className="flex items-center gap-1.5 text-sm px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <Stethoscope size={14} />
              Medical Record
            </Link>
          )}
        </div>
      </div>

      {/* ── Release alerts (visible to all except medical) ── */}
      {can(role, CAN_VIEW_SENTENCE) && daysUntilRelease !== null && (
        <>
          {daysUntilRelease < 0 && (
            <div className="bg-red-50 border border-red-300 text-red-800 rounded-lg px-4 py-3 text-sm">
              🚨 Release date passed <strong>{Math.abs(daysUntilRelease)} day(s)</strong> ago. Immediate review required.
            </div>
          )}
          {daysUntilRelease >= 0 && daysUntilRelease <= 30 && (
            <div className="bg-yellow-50 border border-yellow-300 text-yellow-800 rounded-lg px-4 py-3 text-sm">
              ⏰ Due for release in <strong>{daysUntilRelease} day(s)</strong>.
            </div>
          )}
        </>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* ── Personal Details — everyone ── */}
        <Section title="Personal Details">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Full Name"     value={inmate.fullName} />
            <Field label="Date of Birth" value={new Date(inmate.dateOfBirth).toLocaleDateString()} />
            <Field label="Gender"        value={inmate.gender} />
            <Field label="Nationality"   value={inmate.nationality} />
            <Field label="Region"        value={inmate.address?.region} />
            <Field label="Woreda"        value={inmate.address?.woreda} />
          </div>
        </Section>

        {/* ── Legal Details — everyone ── */}
        <Section title="Legal Details">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Offense Type"    value={inmate.offenseType} />
            <Field label="Court"           value={inmate.courtName} />
            <Field label="Warrant No."     value={inmate.courtWarrantNumber} />
            <Field label="Admission Date"  value={new Date(inmate.admissionDate).toLocaleDateString()} />
            <Field label="Security Level"  value={inmate.securityLevel} />
            <Field label="Registered By"   value={inmate.registeredBy?.fullName} />
          </div>
        </Section>

        {/* ── Sentence — admin, registrar, officer, medical (read-only) ── */}
        {can(role, CAN_VIEW_SENTENCE) ? (
          <Section title="Sentence">
            {sentence ? (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Type"             value={sentence.sentenceType} />
                <Field label="Duration"         value={sentence.durationMonths ? `${sentence.durationMonths} months` : 'N/A'} />
                <Field label="Start Date"       value={new Date(sentence.startDate).toLocaleDateString()} />
                <Field label="Expected Release" value={sentence.expectedReleaseDate ? new Date(sentence.expectedReleaseDate).toLocaleDateString() : 'N/A'} />
                <Field label="Parole Eligible"  value={sentence.isParoleEligible ? '✅ Yes' : 'No'} />
                <Field label="Remission"        value={sentence.remissionMonths ? `${sentence.remissionMonths} months` : '0'} />
              </div>
            ) : (
              <p className="text-sm text-gray-400">No active sentence on record.</p>
            )}
            {/* Registrar / admin can add/edit sentence */}
            {can(role, CAN_EDIT_INMATE) && (
              <div className="mt-3 pt-3 border-t border-gray-100">
                <button
                  onClick={() => setShowSentenceModal(true)}
                  className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 transition"
                >
                  <span className="text-base leading-none">+</span>
                  {sentence ? 'Edit Sentence' : 'Add Sentence'}
                </button>
              </div>
            )}
          </Section>
        ) : (
          <RestrictedSection message="Sentence data is not accessible for your role." />
        )}

        {/* ── Facility — everyone; status update for officer/admin ── */}
        <Section title="Facility Assignment">
          <div className="grid grid-cols-2 gap-3 mb-3">
            <Field label="Facility ID"   value={inmate.facilityId} />
            <Field label="Cell Block"    value={inmate.cellBlock} />
            <Field label="Cell Number"   value={inmate.cellNumber} />
            <Field label="Security Level" value={inmate.securityLevel} />
          </div>
          {can(role, CAN_UPDATE_STATUS) && (
            <div className="pt-3 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-2">Update inmate status</p>
              <StatusUpdatePanel inmate={inmate} onUpdated={fetchData} />
            </div>
          )}
        </Section>
      </div>

      {/* Sentence modal */}
      {showSentenceModal && (
        <SentenceModal
          inmateId={id}
          existing={sentence}
          onClose={() => setShowSentenceModal(false)}
          onSaved={() => {
            setShowSentenceModal(false);
            fetchData();
          }}
        />
      )}
    </div>
  );
};

export default InmateProfile;
