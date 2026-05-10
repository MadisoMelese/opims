import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShieldCheck, CalendarCheck, Search, CheckCircle, XCircle,
  Clock, AlertCircle, User, Lock, Eye, EyeOff, LogOut,
  History, Plus,
} from 'lucide-react';
import visitorApi from '../../api/visitorApi';
import useVisitorStore from '../../store/visitorStore';

const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

const Label = ({ children, required }) => (
  <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">
    {children}{required && <span className="text-red-500 ml-0.5">*</span>}
  </label>
);

const Err = ({ msg }) => msg ? (
  <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
    <XCircle size={16} className="shrink-0 mt-0.5" />{msg}
  </div>
) : null;

const StatusBadge = ({ status }) => {
  const map = {
    pending:   { cls: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Clock,        label: 'Pending Review' },
    approved:  { cls: 'bg-green-100 text-green-800 border-green-200',   icon: CheckCircle,  label: 'Approved' },
    rejected:  { cls: 'bg-red-100 text-red-800 border-red-200',         icon: XCircle,      label: 'Rejected' },
    completed: { cls: 'bg-gray-100 text-gray-700 border-gray-200',      icon: CheckCircle,  label: 'Completed' },
    cancelled: { cls: 'bg-gray-100 text-gray-500 border-gray-200',      icon: AlertCircle,  label: 'Cancelled' },
  };
  const cfg = map[status] ?? map.pending;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold border ${cfg.cls}`}>
      <Icon size={14} />{cfg.label}
    </span>
  );
};

// ── Register ──────────────────────────────────────────────────────────────────
const RegisterForm = ({ onSuccess }) => {
  const { register } = useVisitorStore();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '', idNumber: '', idType: 'national_id' });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try { await register(form); onSuccess(); }
    catch (err) { setError(err.response?.data?.message || 'Registration failed.'); }
    finally { setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Err msg={error} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <Label required>Full Name</Label>
          <input required className={inputCls} value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />
        </div>
        <div>
          <Label required>Email</Label>
          <input required type="email" className={inputCls} value={form.email} onChange={(e) => set('email', e.target.value)} />
        </div>
        <div>
          <Label>Phone</Label>
          <input type="tel" className={inputCls} placeholder="+251 9XX XXX XXX" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
        </div>
        <div>
          <Label required>ID Number</Label>
          <input required className={inputCls} value={form.idNumber} onChange={(e) => set('idNumber', e.target.value)} />
        </div>
        <div>
          <Label>ID Type</Label>
          <select className={inputCls} value={form.idType} onChange={(e) => set('idType', e.target.value)}>
            <option value="national_id">National ID</option>
            <option value="passport">Passport</option>
            <option value="drivers_license">Driver License</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <Label required>Password</Label>
          <div className="relative">
            <input required type={show ? 'text' : 'password'} minLength={8} className={`${inputCls} pr-10`} value={form.password} onChange={(e) => set('password', e.target.value)} />
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
              {show ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>
      </div>
      <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 bg-blue-700 text-white py-3 rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition">
        {loading ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <User size={16} />}
        {loading ? 'Creating account...' : 'Create Account'}
      </button>
    </form>
  );
};

// ── Login ─────────────────────────────────────────────────────────────────────
const LoginForm = ({ onSuccess, onForgot }) => {
  const { login } = useVisitorStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try { await login(email, password); onSuccess(); }
    catch (err) { setError(err.response?.data?.message || 'Invalid email or password.'); }
    finally { setLoading(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Err msg={error} />
      <div>
        <Label required>Email</Label>
        <input required type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <Label required>Password</Label>
        <div className="relative">
          <input required type={show ? 'text' : 'password'} className={`${inputCls} pr-10`} value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            {show ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
      </div>
      <button type="button" onClick={onForgot} className="text-xs text-blue-600 hover:underline">Forgot password?</button>
      <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 bg-blue-700 text-white py-3 rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition">
        {loading ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <Lock size={16} />}
        {loading ? 'Signing in...' : 'Sign In'}
      </button>
    </form>
  );
};

// ── Forgot Password (OTP flow) ────────────────────────────────────────────────
const ForgotPassword = ({ onBack }) => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const sendOtp = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try { await visitorApi.post('/visitor/auth/forgot-password', { email }); setStep(2); }
    catch (err) { setError(err.response?.data?.message || 'Failed to send OTP.'); }
    finally { setLoading(false); }
  };

  const verifyOtp = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const { data } = await visitorApi.post('/visitor/auth/verify-otp', { email, otp });
      setResetToken(data.resetToken); setStep(3);
    }
    catch (err) { setError(err.response?.data?.message || 'Invalid or expired OTP.'); }
    finally { setLoading(false); }
  };

  const resetPassword = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      await visitorApi.post('/visitor/auth/reset-password', { resetToken, newPassword });
      setSuccess('Password reset successfully! You can now sign in.'); setStep(4);
    }
    catch (err) { setError(err.response?.data?.message || 'Reset failed.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-xs text-blue-600 hover:underline">← Back to login</button>
      <h4 className="font-semibold text-gray-700">Reset Password</h4>
      <Err msg={error} />
      {step === 1 && (
        <form onSubmit={sendOtp} className="space-y-3">
          <p className="text-sm text-gray-500">Enter your email and we will send a 6-digit OTP.</p>
          <div><Label required>Email</Label><input required type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <button type="submit" disabled={loading} className="w-full bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-60">
            {loading ? 'Sending...' : 'Send OTP'}
          </button>
        </form>
      )}
      {step === 2 && (
        <form onSubmit={verifyOtp} className="space-y-3">
          <p className="text-sm text-gray-500">Enter the 6-digit OTP sent to <strong>{email}</strong>. Valid for 10 minutes.</p>
          <div>
            <Label required>OTP Code</Label>
            <input required maxLength={6} className={`${inputCls} text-center text-2xl font-bold tracking-widest`} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="000000" />
          </div>
          <button type="submit" disabled={loading || otp.length !== 6} className="w-full bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-60">
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>
        </form>
      )}
      {step === 3 && (
        <form onSubmit={resetPassword} className="space-y-3">
          <p className="text-sm text-gray-500">Enter your new password.</p>
          <div>
            <Label required>New Password</Label>
            <div className="relative">
              <input required type={show ? 'text' : 'password'} minLength={8} className={`${inputCls} pr-10`} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                {show ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading || newPassword.length < 8} className="w-full bg-green-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-green-700 disabled:opacity-60">
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
      )}
      {step === 4 && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center space-y-2">
          <CheckCircle size={32} className="text-green-500 mx-auto" />
          <p className="text-sm text-green-800 font-medium">{success}</p>
          <button onClick={onBack} className="text-sm text-blue-600 hover:underline">Go to login</button>
        </div>
      )}
    </div>
  );
};

// ── Inmate search helper ──────────────────────────────────────────────────────
const InmateSearch = ({ onSelect }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState(null);
  const timerRef = useRef(null);

  // Debounced search — fires 400ms after the user stops typing
  const handleChange = (e) => {
    const q = e.target.value;
    setQuery(q);
    setSelected(null);
    onSelect(null);
    setResults([]);

    if (timerRef.current) clearTimeout(timerRef.current);
    if (q.length < 2) return;

    timerRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        // Use plain axios (no auth header) — inmates endpoint is public for search
        const axios = (await import('axios')).default;
        const { data } = await axios.get('/api/inmates/public/search', {
          params: { search: q },
        });
        setResults(data.data || []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 400);
  };

  const pick = (inmate) => {
    setSelected(inmate);
    setQuery(inmate.fullName);
    setResults([]);
    onSelect(inmate);
  };

  const clear = () => {
    setSelected(null);
    setQuery('');
    setResults([]);
    onSelect(null);
  };

  return (
    <div className="relative">
      <div className="relative">
        <input
          className={inputCls}
          placeholder="Type prisoner name (min. 2 characters)..."
          value={query}
          onChange={handleChange}
          autoComplete="off"
        />
        {searching && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2">
            <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500 inline-block" />
          </span>
        )}
      </div>

      {/* Dropdown results */}
      {results.length > 0 && !selected && (
        <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
          {results.map((inmate) => (
            <button
              key={inmate._id}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); pick(inmate); }}
              className="w-full text-left px-4 py-3 hover:bg-blue-50 transition border-b border-gray-100 last:border-0"
            >
              <p className="font-semibold text-gray-800 text-sm">{inmate.fullName}</p>
              <p className="text-xs text-blue-600 font-mono">{inmate.prisonerPin} · {inmate.facilityId}</p>
            </button>
          ))}
        </div>
      )}

      {/* No results hint */}
      {!searching && query.length >= 2 && results.length === 0 && !selected && (
        <p className="text-xs text-gray-400 mt-1">No active inmates found. Check the spelling.</p>
      )}

      {/* Selected confirmation */}
      {selected && (
        <div className="mt-2 flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
          <CheckCircle size={14} className="text-green-600 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-green-800">{selected.fullName}</p>
            <p className="text-xs text-green-600 font-mono">{selected.prisonerPin} · {selected.facilityId}</p>
          </div>
          <button type="button" onClick={clear} className="text-gray-400 hover:text-red-500 text-xs px-1">✕</button>
        </div>
      )}
    </div>
  );
};

// ── Authenticated Request Form

// ── Authenticated Request Form ────────────────────────────────────────────────
const AuthRequestForm = ({ visitor, onSuccess }) => {
  const [inmateName, setInmateName] = useState('');
  const [selectedInmate, setSelectedInmate] = useState(null);
  const [form, setForm] = useState({ relationshipToInmate: 'family', requestedDate: '', duration: 30, purposeOfVisit: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    if (!selectedInmate) { setError('Please select a prisoner from the search results.'); return; }
    if (!form.requestedDate) { setError('Please select a preferred visit date.'); return; }
    setLoading(true); setError('');
    try {
      const { data } = await visitorApi.post('/visitations/visitor-request', {
        ...form,
        prisonerPin: selectedInmate.prisonerPin,
        inmateName: selectedInmate.fullName,
        visitorName: visitor.fullName,
        visitorIdNumber: visitor.idNumber,
        visitorIdType: visitor.idType,
        visitorPhone: visitor.phone,
        visitorEmail: visitor.email,
      });
      setResult(data);
    }
    catch (err) {
      console.error('[VISIT REQUEST]', err.response?.data || err.message);
      setError(err.response?.data?.message || 'Submission failed. Please try again.');
    }
    finally { setLoading(false); }
  };

  if (result) return (
    <div className="space-y-4">
      <div className="bg-green-50 border border-green-200 rounded-xl p-5 text-center space-y-2">
        <CheckCircle size={36} className="text-green-500 mx-auto" />
        <h3 className="font-bold text-green-800">Request Submitted!</h3>
        <p className="text-sm text-green-700">{result.message}</p>
        <div className="bg-white border border-green-200 rounded-lg px-4 py-3 text-left space-y-1 mt-2">
          <p className="text-xs text-gray-500">Prisoner</p>
          <p className="font-semibold text-gray-800">{result.data?.inmateName}</p>
          <p className="text-xs text-gray-500 mt-1">Reference ID (save this!)</p>
          <p className="font-mono text-sm font-bold text-blue-700 break-all">{result.data?.referenceId}</p>
        </div>
      </div>
      <button onClick={() => { setResult(null); setInmateName(''); setSelectedInmate(null); setForm({ relationshipToInmate: 'family', requestedDate: '', duration: 30, purposeOfVisit: '' }); onSuccess(); }}
        className="w-full py-2.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">
        Submit Another Request
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      <Err msg={error} />
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
        Submitting as <strong>{visitor.fullName}</strong> · {visitor.email}
      </div>
      <div>
        <Label required>Prisoner Name</Label>
        <InmateSearch onSelect={setSelectedInmate} />
        <p className="text-xs text-gray-400 mt-1">Type at least 2 characters to search</p>
      </div>
      <div>
        <Label required>Relationship</Label>
        <select required className={inputCls} value={form.relationshipToInmate} onChange={(e) => set('relationshipToInmate', e.target.value)}>
          <option value="family">Family Member</option>
          <option value="legal_counsel">Legal Counsel</option>
          <option value="friend">Friend</option>
          <option value="ngo_representative">NGO Representative</option>
          <option value="other">Other</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label required>Preferred Date & Time</Label>
          <input required type="datetime-local" className={inputCls} min={new Date(Date.now() + 86400000).toISOString().slice(0, 16)} value={form.requestedDate} onChange={(e) => set('requestedDate', e.target.value)} />
        </div>
        <div>
          <Label>Duration</Label>
          <select className={inputCls} value={form.duration} onChange={(e) => set('duration', Number(e.target.value))}>
            <option value={30}>30 min</option>
            <option value={60}>1 hour</option>
            <option value={90}>1.5 hours</option>
          </select>
        </div>
      </div>
      <div>
        <Label>Purpose of Visit</Label>
        <textarea rows={2} className={inputCls} value={form.purposeOfVisit} onChange={(e) => set('purposeOfVisit', e.target.value)} />
      </div>
      <button type="button" onClick={handleSubmit} disabled={loading || !selectedInmate} className="w-full flex items-center justify-center gap-2 bg-blue-700 text-white py-3 rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition">
        {loading ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <CalendarCheck size={16} />}
        {loading ? 'Submitting...' : 'Submit Visit Request'}
      </button>
    </div>
  );
};

// ── My Visits ─────────────────────────────────────────────────────────────────
const MyVisits = () => {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    visitorApi.get('/visitations/visitor-history')
      .then(({ data }) => setVisits(data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" /></div>;
  if (visits.length === 0) return <p className="text-sm text-gray-400 text-center py-8">No visit requests yet.</p>;

  return (
    <div className="space-y-3">
      {visits.map((v) => (
        <div key={v._id} className="border border-gray-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-gray-800">{v.inmate?.fullName}</p>
              <p className="text-xs font-mono text-blue-700">{v.inmate?.prisonerPin} · {v.inmate?.facilityId}</p>
            </div>
            <StatusBadge status={v.status} />
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
            <span>Requested: {new Date(v.requestedDate).toLocaleDateString()}</span>
            {v.scheduledDate && <span className="text-green-700 font-medium">Scheduled: {new Date(v.scheduledDate).toLocaleString()}</span>}
            {v.rejectionReason && <span className="text-red-600 col-span-2">Reason: {v.rejectionReason}</span>}
          </div>
        </div>
      ))}
    </div>
  );
};

// ── Check Status (public) ─────────────────────────────────────────────────────
const CheckStatus = () => {
  const [referenceId, setReferenceId] = useState('');
  const [visitorIdNumber, setVisitorIdNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleCheck = async (e) => {
    e.preventDefault(); setLoading(true); setError(''); setResult(null);
    try {
      const { data } = await visitorApi.get('/visitations/public/status', { params: { referenceId, visitorIdNumber } });
      setResult(data.data);
    }
    catch (err) { setError(err.response?.data?.message || 'No request found.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleCheck} className="space-y-3">
        <Err msg={error} />
        <div>
          <Label required>Reference ID</Label>
          <input required className={inputCls} placeholder="e.g. 6849abc..." value={referenceId} onChange={(e) => setReferenceId(e.target.value.trim())} />
          <p className="text-xs text-gray-400 mt-1">The reference ID was shown after you submitted your request.</p>
        </div>
        <div>
          <Label required>Your ID Number</Label>
          <input required className={inputCls} placeholder="National ID / Passport number" value={visitorIdNumber} onChange={(e) => setVisitorIdNumber(e.target.value.trim())} />
        </div>
        <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 bg-blue-700 text-white py-3 rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition">
          {loading ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <Search size={16} />}
          {loading ? 'Checking...' : 'Check Status'}
        </button>
      </form>
      {result && (
        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-gray-700">Request Status</h4>
            <StatusBadge status={result.status} />
          </div>
          {/* Prisoner name prominently */}
          <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3">
            <p className="text-xs text-blue-500 font-medium uppercase tracking-wide">Prisoner</p>
            <p className="font-bold text-blue-900 text-base mt-0.5">{result.inmateName}</p>
            <p className="text-xs text-blue-600 font-mono">{result.inmatePin} · {result.facilityId}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-xs text-gray-400">Requested Date</p><p className="font-medium">{new Date(result.requestedDate).toLocaleDateString()}</p></div>
            <div><p className="text-xs text-gray-400">Submitted</p><p className="font-medium">{new Date(result.submittedAt).toLocaleDateString()}</p></div>
            {result.scheduledDate && (
              <div className="col-span-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                <p className="text-xs text-green-600 font-medium">Scheduled Visit</p>
                <p className="font-bold text-green-800">{new Date(result.scheduledDate).toLocaleString()}</p>
              </div>
            )}
            {result.rejectionReason && (
              <div className="col-span-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                <p className="text-xs text-red-600 font-medium">Rejection Reason</p>
                <p className="text-red-800">{result.rejectionReason}</p>
              </div>
            )}
          </div>
          {result.status === 'approved' && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-xs text-green-800">
              ✅ Your visit is approved. Please arrive on time with your original ID document.
            </div>
          )}
          {result.status === 'pending' && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-xs text-yellow-800">
              ⏳ Your request is under review. You will receive an email once a decision is made.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ── Staff OTP Password Reset ──────────────────────────────────────────────────
export const StaffForgotPassword = ({ onBack }) => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const sendOtp = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const { default: api } = await import('../../api/axios');
      await api.post('/auth/forgot-password', { email }); setStep(2);
    }
    catch (err) { setError(err.response?.data?.message || 'Failed.'); }
    finally { setLoading(false); }
  };

  const verifyOtp = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const { default: api } = await import('../../api/axios');
      const { data } = await api.post('/auth/verify-otp', { email, otp });
      setResetToken(data.resetToken); setStep(3);
    }
    catch (err) { setError(err.response?.data?.message || 'Invalid OTP.'); }
    finally { setLoading(false); }
  };

  const resetPassword = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const { default: api } = await import('../../api/axios');
      await api.post('/auth/reset-password-otp', { resetToken, newPassword });
      setSuccess('Password reset! You can now log in.'); setStep(4);
    }
    catch (err) { setError(err.response?.data?.message || 'Reset failed.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-4">
      {onBack && <button onClick={onBack} className="text-xs text-blue-600 hover:underline">← Back to login</button>}
      <h4 className="font-semibold text-gray-700">Reset Staff Password</h4>
      <Err msg={error} />
      {step === 1 && (
        <form onSubmit={sendOtp} className="space-y-3">
          <div><Label required>Work Email</Label><input required type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <button type="submit" disabled={loading} className="w-full bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-60">{loading ? 'Sending...' : 'Send OTP'}</button>
        </form>
      )}
      {step === 2 && (
        <form onSubmit={verifyOtp} className="space-y-3">
          <p className="text-sm text-gray-500">OTP sent to <strong>{email}</strong>. Valid 10 minutes.</p>
          <div><Label required>OTP Code</Label><input required maxLength={6} className={`${inputCls} text-center text-2xl font-bold tracking-widest`} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="000000" /></div>
          <button type="submit" disabled={loading || otp.length !== 6} className="w-full bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800 disabled:opacity-60">{loading ? 'Verifying...' : 'Verify OTP'}</button>
        </form>
      )}
      {step === 3 && (
        <form onSubmit={resetPassword} className="space-y-3">
          <div><Label required>New Password</Label>
            <div className="relative">
              <input required type={show ? 'text' : 'password'} minLength={8} className={`${inputCls} pr-10`} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">{show ? <EyeOff size={15} /> : <Eye size={15} />}</button>
            </div>
          </div>
          <button type="submit" disabled={loading || newPassword.length < 8} className="w-full bg-green-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-green-700 disabled:opacity-60">{loading ? 'Resetting...' : 'Reset Password'}</button>
        </form>
      )}
      {step === 4 && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center space-y-2">
          <CheckCircle size={32} className="text-green-500 mx-auto" />
          <p className="text-sm text-green-800 font-medium">{success}</p>
          {onBack && <button onClick={onBack} className="text-sm text-blue-600 hover:underline">Go to login</button>}
        </div>
      )}
    </div>
  );
};

// ── Main Portal ───────────────────────────────────────────────────────────────
const VisitorPortal = () => {
  const [searchParams] = useSearchParams();
  const { visitor, isAuthenticated, logout } = useVisitorStore();
  const [authMode, setAuthMode] = useState(searchParams.get('tab') === 'login' ? 'login' : 'register');
  const [activeTab, setActiveTab] = useState('request');
  const [showForgot, setShowForgot] = useState(false);

  const TABS = isAuthenticated
    ? [
        { id: 'request', icon: Plus,    label: 'New Request' },
        { id: 'history', icon: History, label: 'My Visits' },
        { id: 'status',  icon: Search,  label: 'Check Status' },
      ]
    : [{ id: 'status', icon: Search, label: 'Check Status' }];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-blue-900 flex items-start justify-center py-10 px-4">
      <div className="w-full max-w-lg space-y-4">
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <ShieldCheck size={30} className="text-blue-400" />
            <span className="text-white font-bold text-xl tracking-wide">OPIMS</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Visitor Portal</h1>
          <p className="text-blue-200 text-sm mt-1">Ethiopian Federal Prison Commission</p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {!isAuthenticated ? (
            <div className="p-6 space-y-4">
              {showForgot ? (
                <ForgotPassword onBack={() => setShowForgot(false)} />
              ) : (
                <>
                  <div className="flex border-b border-gray-200 mb-4">
                    {['register', 'login'].map((m) => (
                      <button key={m} onClick={() => setAuthMode(m)}
                        className={`flex-1 py-3 text-sm font-semibold transition border-b-2 -mb-px ${authMode === m ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                        {m === 'register' ? 'Create Account' : 'Sign In'}
                      </button>
                    ))}
                  </div>
                  {authMode === 'register'
                    ? <RegisterForm onSuccess={() => setAuthMode('login')} />
                    : <LoginForm onSuccess={() => setActiveTab('request')} onForgot={() => setShowForgot(true)} />}
                </>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between px-5 py-3 bg-blue-50 border-b border-blue-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold">
                    {visitor?.fullName?.[0]}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{visitor?.fullName}</p>
                    <p className="text-xs text-gray-500">{visitor?.email}</p>
                  </div>
                </div>
                <button onClick={logout} className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700">
                  <LogOut size={13} />Sign out
                </button>
              </div>
              <div className="flex border-b border-gray-200">
                {TABS.map(({ id, icon: Icon, label }) => (
                  <button key={id} onClick={() => setActiveTab(id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-semibold transition border-b-2 -mb-px ${activeTab === id ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                    <Icon size={14} />{label}
                  </button>
                ))}
              </div>
              <div className="p-5">
                {activeTab === 'request' && <AuthRequestForm visitor={visitor} onSuccess={() => setActiveTab('history')} />}
                {activeTab === 'history' && <MyVisits />}
                {activeTab === 'status'  && <CheckStatus />}
              </div>
            </>
          )}

          {!isAuthenticated && (
            <div className="border-t border-gray-100 p-5">
              <p className="text-xs text-gray-400 mb-3 text-center">Already submitted a request? Check its status below.</p>
              <CheckStatus />
            </div>
          )}
        </div>

        <p className="text-center text-blue-300 text-xs">
          For assistance, contact the prison facility directly. All visits are subject to security screening.
        </p>
      </div>
    </div>
  );
};

export default VisitorPortal;






