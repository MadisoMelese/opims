import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, ChevronLeft, Check, User, Scale, Fingerprint, Building2 } from 'lucide-react';
import api from '../../api/axios';
import ImageUpload from '../../components/common/ImageUpload';

const ETHIOPIAN_REGIONS = [
  'Addis Ababa','Afar','Amhara','Benishangul-Gumuz','Dire Dawa',
  'Gambela','Harari','Oromia','Sidama','Somali',
  'South Ethiopia','South West Ethiopia','Tigray',
];

const STEPS = [
  { id: 1, label: 'Personal',   icon: User },
  { id: 2, label: 'Offense',    icon: Scale },
  { id: 3, label: 'Biometrics', icon: Fingerprint },
  { id: 4, label: 'Cell',       icon: Building2 },
];

const BLANK = {
  fullName: '', dateOfBirth: '', gender: '', nationality: 'Ethiopian',
  address: { region: '', zone: '', woreda: '', kebele: '', detail: '' },
  offenseType: '', offenseDescription: '', courtName: '', courtWarrantNumber: '',
  legalStatus: 'remand',
  biometric: { fingerprintRef: '', isBiometricVerified: false },
  facilityId: '', cellBlock: '', cellNumber: '', securityLevel: 'medium',
};

// Map a raw inmate API response onto the form shape
const inmateToForm = (d) => ({
  fullName:           d.fullName           ?? '',
  dateOfBirth:        d.dateOfBirth        ? d.dateOfBirth.slice(0, 10) : '',
  gender:             d.gender             ?? '',
  nationality:        d.nationality        ?? 'Ethiopian',
  address: {
    region:  d.address?.region  ?? '',
    zone:    d.address?.zone    ?? '',
    woreda:  d.address?.woreda  ?? '',
    kebele:  d.address?.kebele  ?? '',
    detail:  d.address?.detail  ?? '',
  },
  offenseType:        d.offenseType        ?? '',
  offenseDescription: d.offenseDescription ?? '',
  courtName:          d.courtName          ?? '',
  courtWarrantNumber: d.courtWarrantNumber ?? '',
  legalStatus:        d.legalStatus        ?? 'remand',
  biometric: {
    fingerprintRef:      d.biometric?.fingerprintRef      ?? '',
    isBiometricVerified: d.biometric?.isBiometricVerified ?? false,
  },
  facilityId:    d.facilityId    ?? '',
  cellBlock:     d.cellBlock     ?? '',
  cellNumber:    d.cellNumber    ?? '',
  securityLevel: d.securityLevel ?? 'medium',
});

const InputField = ({ label, required, children }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-1">
      {label}{required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
    {children}
  </div>
);

const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

const InmateForm = () => {
  const { t }      = useTranslation();
  const navigate   = useNavigate();
  const { id }     = useParams();          // present on /inmates/:id/edit
  const isEdit     = Boolean(id);

  const [step,         setStep]         = useState(1);
  const [form,         setForm]         = useState(BLANK);
  const [photoFile,    setPhotoFile]    = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [error,        setError]        = useState('');
  const [loading,      setLoading]      = useState(false);
  const [fetching,     setFetching]     = useState(isEdit);   // true while loading existing data

  // ── Fetch existing inmate when editing ──────────────────────────────────────
  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const { data } = await api.get(`/inmates/${id}`);
        setForm(inmateToForm(data.data));
        if (data.data.photographUrl) setPhotoPreview(data.data.photographUrl);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load inmate data.');
      } finally {
        setFetching(false);
      }
    })();
  }, [id, isEdit]);

  const set     = (field, value) => setForm((p) => ({ ...p, [field]: value }));
  const setAddr = (field, value) => setForm((p) => ({ ...p, address:  { ...p.address,  [field]: value } }));
  const setBio  = (field, value) => setForm((p) => ({ ...p, biometric: { ...p.biometric, [field]: value } }));

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      let inmateId = id;

      if (isEdit) {
        await api.put(`/inmates/${id}`, form);
      } else {
        const { data } = await api.post('/inmates', form);
        inmateId = data.data._id;
      }

      // Upload photo if a new one was selected
      if (photoFile) {
        const fd = new FormData();
        fd.append('photo', photoFile);
        await api.put(`/inmates/${inmateId}/photo`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      navigate(`/inmates/${inmateId}`);
    } catch (err) {
      setError(err.response?.data?.message || t('error'));
      setStep(1);
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    if (step === 1) return form.fullName && form.dateOfBirth && form.gender;
    if (step === 2) return form.offenseType;
    if (step === 4) return form.facilityId;
    return true;
  };

  // ── Loading skeleton while fetching existing data ───────────────────────────
  if (fetching) {
    return (
      <div className="p-6 max-w-2xl mx-auto flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-blue-600" />
          <p className="text-sm text-gray-400">Loading inmate data…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-800">
          {isEdit ? 'Edit Inmate Profile' : t('registerInmate')}
        </h2>
        {isEdit && (
          <p className="text-sm text-gray-400 mt-0.5">
            Updating record — all changes are audit-logged.
          </p>
        )}
      </div>

      {/* Step indicator */}
      <div className="flex items-center mb-8">
        {STEPS.map((s, i) => {
          const Icon   = s.icon;
          const done   = step > s.id;
          const active = step === s.id;
          return (
            <div key={s.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                    done ? 'bg-green-500 text-white' : active ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {done ? <Check size={16} /> : <Icon size={16} />}
                </div>
                <span className={`text-xs mt-1 ${active ? 'text-blue-600 font-medium' : 'text-gray-400'}`}>
                  {s.label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 mb-4 ${done ? 'bg-green-400' : 'bg-gray-200'}`} />
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-4 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm p-6 space-y-5">

        {/* ── Step 1: Personal ── */}
        {step === 1 && (
          <>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Personal Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField label="Full Name" required>
                <input className={inputCls} value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />
              </InputField>
              <InputField label="Date of Birth" required>
                <input type="date" className={inputCls} value={form.dateOfBirth} onChange={(e) => set('dateOfBirth', e.target.value)} />
              </InputField>
              <InputField label="Gender" required>
                <select className={inputCls} value={form.gender} onChange={(e) => set('gender', e.target.value)}>
                  <option value="">Select…</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </InputField>
              <InputField label="Nationality">
                <input className={inputCls} value={form.nationality} onChange={(e) => set('nationality', e.target.value)} />
              </InputField>
              <InputField label="Region">
                <select className={inputCls} value={form.address.region} onChange={(e) => setAddr('region', e.target.value)}>
                  <option value="">Select region…</option>
                  {ETHIOPIAN_REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </InputField>
              <InputField label="Zone">
                <input className={inputCls} value={form.address.zone} onChange={(e) => setAddr('zone', e.target.value)} />
              </InputField>
              <InputField label="Woreda">
                <input className={inputCls} value={form.address.woreda} onChange={(e) => setAddr('woreda', e.target.value)} />
              </InputField>
              <InputField label="Kebele">
                <input className={inputCls} value={form.address.kebele} onChange={(e) => setAddr('kebele', e.target.value)} />
              </InputField>
            </div>
          </>
        )}

        {/* ── Step 2: Offense ── */}
        {step === 2 && (
          <>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Offense & Legal Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField label="Offense Type" required>
                <input className={inputCls} value={form.offenseType} onChange={(e) => set('offenseType', e.target.value)} />
              </InputField>
              <InputField label="Legal Status">
                <select className={inputCls} value={form.legalStatus} onChange={(e) => set('legalStatus', e.target.value)}>
                  <option value="remand">Remand (Pre-trial)</option>
                  <option value="convicted">Convicted</option>
                  <option value="parole_eligible">Parole Eligible</option>
                  <option value="acquitted">Acquitted</option>
                </select>
              </InputField>
              <InputField label="Court Name">
                <input className={inputCls} value={form.courtName} onChange={(e) => set('courtName', e.target.value)} />
              </InputField>
              <InputField label="Warrant Number">
                <input className={inputCls} value={form.courtWarrantNumber} onChange={(e) => set('courtWarrantNumber', e.target.value)} />
              </InputField>
              <div className="sm:col-span-2">
                <InputField label="Offense Description">
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={form.offenseDescription}
                    onChange={(e) => set('offenseDescription', e.target.value)}
                  />
                </InputField>
              </div>
            </div>
          </>
        )}

        {/* ── Step 3: Biometrics + Photo ── */}
        {step === 3 && (
          <>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Photo & Biometric Data</h3>

            <div className="flex flex-col items-center gap-2 py-2">
              <p className="text-xs font-medium text-gray-600 self-start">Prisoner Photograph</p>
              <ImageUpload
                currentUrl={photoPreview}
                onUpload={(file) => {
                  setPhotoFile(file);
                  const reader = new FileReader();
                  reader.onload = (e) => setPhotoPreview(e.target.result);
                  reader.readAsDataURL(file);
                  return Promise.resolve();
                }}
                shape="square"
                size="w-32 h-40"
                label={photoPreview ? 'Change photo' : 'Select photo'}
              />
              <p className="text-xs text-gray-400">JPEG, PNG or WebP · max 2 MB</p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-700">
              <p className="font-medium mb-1">Fingerprint Capture</p>
              <p>In production, connect a biometric scanner to capture fingerprint data. The hash is stored encrypted to prevent duplicate "ghost" records.</p>
            </div>
            <div className="grid grid-cols-1 gap-4">
              <InputField label="Fingerprint Reference / Hash">
                <input
                  className={inputCls}
                  placeholder="e.g. FP-HASH-ABC123 (from scanner)"
                  value={form.biometric.fingerprintRef}
                  onChange={(e) => setBio('fingerprintRef', e.target.value)}
                />
              </InputField>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.biometric.isBiometricVerified}
                  onChange={(e) => setBio('isBiometricVerified', e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600"
                />
                <span className="text-sm text-gray-700">Biometric identity verified — no duplicate found</span>
              </label>
            </div>
          </>
        )}

        {/* ── Step 4: Cell Assignment ── */}
        {step === 4 && (
          <>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Facility & Cell Assignment</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField label="Facility ID" required>
                <input className={inputCls} value={form.facilityId} onChange={(e) => set('facilityId', e.target.value)} />
              </InputField>
              <InputField label="Security Level">
                <select className={inputCls} value={form.securityLevel} onChange={(e) => set('securityLevel', e.target.value)}>
                  <option value="minimum">Minimum</option>
                  <option value="medium">Medium</option>
                  <option value="maximum">Maximum</option>
                  <option value="remand">Remand</option>
                </select>
              </InputField>
              <InputField label="Cell Block">
                <input className={inputCls} value={form.cellBlock} onChange={(e) => set('cellBlock', e.target.value)} />
              </InputField>
              <InputField label="Cell Number">
                <input className={inputCls} value={form.cellNumber} onChange={(e) => set('cellNumber', e.target.value)} />
              </InputField>
            </div>
          </>
        )}

        {/* Navigation */}
        <div className="flex justify-between pt-4 border-t border-gray-100">
          <button
            type="button"
            onClick={() => step > 1 ? setStep((s) => s - 1) : navigate(-1)}
            className="flex items-center gap-1.5 px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <ChevronLeft size={16} />
            {step === 1 ? t('cancel') : 'Back'}
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              disabled={!canProceed()}
              className="flex items-center gap-1.5 px-4 py-2 text-sm bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50"
            >
              Next
              <ChevronRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading || !canProceed()}
              className="flex items-center gap-1.5 px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {loading
                ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                : <Check size={16} />}
              {loading ? 'Saving…' : isEdit ? 'Save Changes' : 'Register Inmate'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default InmateForm;
