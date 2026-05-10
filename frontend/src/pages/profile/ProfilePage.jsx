import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import {
  User, Lock, Activity, Save, Eye, EyeOff,
  CheckCircle, XCircle,
} from 'lucide-react';
import api from '../../api/axios';
import useAuthStore from '../../store/authStore';
import ImageUpload from '../../components/common/ImageUpload';

// ─── Shared helpers ───────────────────────────────────────────────────────────

const inputCls =
  'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white disabled:bg-gray-50 disabled:text-gray-500';

const Label = ({ children, required }) => (
  <label className="block text-xs font-medium text-gray-600 mb-1">
    {children}{required && <span className="text-red-500 ml-0.5">*</span>}
  </label>
);

const Alert = ({ type, message }) => {
  if (!message) return null;
  const styles = {
    success: 'bg-green-50 border-green-200 text-green-800',
    error:   'bg-red-50 border-red-200 text-red-800',
  };
  const Icon = type === 'success' ? CheckCircle : XCircle;
  return (
    <div className={`flex items-center gap-2 border rounded-lg px-4 py-3 text-sm ${styles[type]}`}>
      <Icon size={16} className="shrink-0" />
      {message}
    </div>
  );
};

const ROLE_BADGE = {
  administrator:  { label: 'Administrator', cls: 'bg-red-100 text-red-700' },
  registrar:      { label: 'Registrar',     cls: 'bg-blue-100 text-blue-700' },
  prison_officer: { label: 'Prison Officer',cls: 'bg-yellow-100 text-yellow-700' },
  medical_staff:  { label: 'Medical Staff', cls: 'bg-green-100 text-green-700' },
};

// ─── Tab: Profile Info ────────────────────────────────────────────────────────

const ProfileTab = ({ user, onSaved }) => {
  const { i18n } = useTranslation();
  const setUser = useAuthStore((s) => s.setUser);

  const [form, setForm] = useState({
    fullName:          user?.fullName ?? '',
    email:             user?.email ?? '',
    facilityId:        user?.facilityId ?? '',
    preferredLanguage: user?.preferredLanguage ?? 'en',
  });
  const [loading, setLoading] = useState(false);
  const [status, setStatus]   = useState({ type: '', message: '' });

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: '', message: '' });
    try {
      const { data } = await api.put('/auth/profile', form);
      setUser(data.data);
      // Sync language preference immediately
      if (form.preferredLanguage !== i18n.language) {
        i18n.changeLanguage(form.preferredLanguage);
        localStorage.setItem('opims_lang', form.preferredLanguage);
      }
      setStatus({ type: 'success', message: 'Profile updated successfully.' });
      onSaved?.();
    } catch (err) {
      setStatus({ type: 'error', message: err.response?.data?.message ?? 'Update failed.' });
    } finally {
      setLoading(false);
    }
  };

  const badge = ROLE_BADGE[user?.role];

  const handleAvatarUpload = async (file) => {
    const formData = new FormData();
    formData.append('avatar', file);
    const { data } = await api.put('/auth/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    // Sync the new avatar URL into the store
    setUser({ ...user, avatarUrl: data.data.avatarUrl });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Alert type={status.type} message={status.message} />

      {/* Avatar + identity block */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 flex flex-col sm:flex-row items-center gap-5">
        <ImageUpload
          currentUrl={user?.avatarUrl}
          onUpload={handleAvatarUpload}
          shape="circle"
          size="w-20 h-20"
          label="Change photo"
        />
        <div>
          <p className="font-semibold text-gray-800 text-lg">{user?.fullName}</p>
          <p className="text-sm text-gray-500 font-mono">{user?.username}</p>
          <div className="flex items-center gap-2 mt-1.5">
            {badge && (
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badge.cls}`}>
                {badge.label}
              </span>
            )}
            <span className="text-xs text-gray-400">
              Last login: {user?.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label required>Full Name</Label>
          <input
            required
            className={inputCls}
            value={form.fullName}
            onChange={(e) => set('fullName', e.target.value)}
          />
        </div>

        <div>
          <Label required>Email Address</Label>
          <input
            required
            type="email"
            className={inputCls}
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
          />
        </div>

        <div>
          <Label>Facility ID</Label>
          <input
            className={inputCls}
            value={form.facilityId}
            onChange={(e) => set('facilityId', e.target.value)}
            placeholder="e.g. FAC-001"
          />
        </div>

        <div>
          <Label>Preferred Language</Label>
          <select
            className={inputCls}
            value={form.preferredLanguage}
            onChange={(e) => set('preferredLanguage', e.target.value)}
          >
            <option value="en">English</option>
            <option value="am">አማርኛ (Amharic)</option>
          </select>
        </div>
      </div>

      {/* Read-only fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>Username</Label>
          <input disabled className={inputCls} value={user?.username ?? ''} />
          <p className="text-xs text-gray-400 mt-1">Username cannot be changed.</p>
        </div>
        <div>
          <Label>Role</Label>
          <input disabled className={inputCls} value={badge?.label ?? user?.role ?? ''} />
          <p className="text-xs text-gray-400 mt-1">Contact an administrator to change your role.</p>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 bg-blue-700 text-white px-5 py-2 rounded-lg text-sm hover:bg-blue-800 disabled:opacity-60 transition"
        >
          {loading
            ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
            : <Save size={15} />}
          {loading ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
};

// ─── Tab: Change Password ─────────────────────────────────────────────────────

const PasswordTab = () => {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [show, setShow]     = useState({ current: false, new: false, confirm: false });
  const [loading, setLoading] = useState(false);
  const [status, setStatus]   = useState({ type: '', message: '' });

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  const toggleShow = (k) => setShow((p) => ({ ...p, [k]: !p[k] }));

  // Live password strength
  const strength = (() => {
    const p = form.newPassword;
    if (!p) return null;
    let score = 0;
    if (p.length >= 8)  score++;
    if (p.length >= 12) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    if (score <= 1) return { label: 'Weak',   cls: 'bg-red-500',    width: 'w-1/5' };
    if (score <= 2) return { label: 'Fair',   cls: 'bg-orange-400', width: 'w-2/5' };
    if (score <= 3) return { label: 'Good',   cls: 'bg-yellow-400', width: 'w-3/5' };
    if (score <= 4) return { label: 'Strong', cls: 'bg-blue-500',   width: 'w-4/5' };
    return { label: 'Very Strong', cls: 'bg-green-500', width: 'w-full' };
  })();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });

    if (form.newPassword !== form.confirmPassword) {
      return setStatus({ type: 'error', message: 'New passwords do not match.' });
    }

    setLoading(true);
    try {
      await api.put('/auth/change-password', form);
      setStatus({ type: 'success', message: 'Password changed successfully. Use your new password next time you log in.' });
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setStatus({ type: 'error', message: err.response?.data?.message ?? 'Password change failed.' });
    } finally {
      setLoading(false);
    }
  };

  const PasswordInput = ({ label, fieldKey, showKey, required }) => (
    <div>
      <Label required={required}>{label}</Label>
      <div className="relative">
        <input
          required={required}
          type={show[showKey] ? 'text' : 'password'}
          className={`${inputCls} pr-10`}
          value={form[fieldKey]}
          onChange={(e) => set(fieldKey, e.target.value)}
          autoComplete={fieldKey === 'currentPassword' ? 'current-password' : 'new-password'}
        />
        <button
          type="button"
          onClick={() => toggleShow(showKey)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          tabIndex={-1}
        >
          {show[showKey] ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-md">
      <Alert type={status.type} message={status.message} />

      <PasswordInput label="Current Password"  fieldKey="currentPassword" showKey="current" required />
      <PasswordInput label="New Password"       fieldKey="newPassword"     showKey="new"     required />

      {/* Strength meter */}
      {form.newPassword && strength && (
        <div>
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div className={`${strength.cls} ${strength.width} h-1.5 rounded-full transition-all`} />
          </div>
          <p className={`text-xs mt-1 font-medium ${
            strength.label === 'Weak' ? 'text-red-500' :
            strength.label === 'Fair' ? 'text-orange-500' :
            strength.label === 'Good' ? 'text-yellow-600' :
            'text-green-600'
          }`}>{strength.label}</p>
        </div>
      )}

      <PasswordInput label="Confirm New Password" fieldKey="confirmPassword" showKey="confirm" required />

      {/* Match indicator */}
      {form.confirmPassword && (
        <p className={`text-xs flex items-center gap-1 ${
          form.newPassword === form.confirmPassword ? 'text-green-600' : 'text-red-500'
        }`}>
          {form.newPassword === form.confirmPassword
            ? <><CheckCircle size={13} /> Passwords match</>
            : <><XCircle size={13} /> Passwords do not match</>}
        </p>
      )}

      {/* Requirements */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs text-gray-500 space-y-1">
        <p className="font-medium text-gray-600 mb-1">Password requirements:</p>
        {[
          ['At least 8 characters',          form.newPassword.length >= 8],
          ['At least one uppercase letter',  /[A-Z]/.test(form.newPassword)],
          ['At least one number',            /[0-9]/.test(form.newPassword)],
          ['At least one special character', /[^A-Za-z0-9]/.test(form.newPassword)],
        ].map(([label, met]) => (
          <p key={label} className={`flex items-center gap-1.5 ${met ? 'text-green-600' : 'text-gray-400'}`}>
            {met ? <CheckCircle size={12} /> : <XCircle size={12} />}
            {label}
          </p>
        ))}
      </div>

      <button
        type="submit"
        disabled={loading || form.newPassword !== form.confirmPassword || form.newPassword.length < 8}
        className="flex items-center gap-2 bg-blue-700 text-white px-5 py-2 rounded-lg text-sm hover:bg-blue-800 disabled:opacity-60 transition"
      >
        {loading
          ? <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
          : <Lock size={15} />}
        {loading ? 'Updating…' : 'Change Password'}
      </button>
    </form>
  );
};

// ─── Tab: Activity Log ────────────────────────────────────────────────────────

const ACTION_ICON = {
  LOGIN:            { icon: '🔑', cls: 'bg-blue-50 text-blue-700' },
  LOGOUT:           { icon: '🚪', cls: 'bg-gray-50 text-gray-600' },
  UPDATE_PROFILE:   { icon: '✏️',  cls: 'bg-yellow-50 text-yellow-700' },
  CHANGE_PASSWORD:  { icon: '🔒', cls: 'bg-purple-50 text-purple-700' },
  CREATE_INMATE:    { icon: '➕', cls: 'bg-green-50 text-green-700' },
  UPDATE_INMATE:    { icon: '📝', cls: 'bg-blue-50 text-blue-700' },
  BOOK_VISIT:       { icon: '📅', cls: 'bg-orange-50 text-orange-700' },
  REVIEW_VISIT:     { icon: '✅', cls: 'bg-green-50 text-green-700' },
  ADD_TREATMENT:    { icon: '💊', cls: 'bg-red-50 text-red-700' },
  CREATE_SENTENCE:  { icon: '⚖️',  cls: 'bg-indigo-50 text-indigo-700' },
};

const ActivityTab = () => {
  const [logs, setLogs]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/auth/activity')
      .then(({ data }) => setLogs(data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-40">
      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
    </div>
  );

  return (
    <div className="space-y-2">
      <p className="text-xs text-gray-400 mb-3">Your last {logs.length} actions in the system.</p>
      {logs.length === 0 ? (
        <p className="text-sm text-gray-400 py-8 text-center">No activity recorded yet.</p>
      ) : (
        logs.map((log) => {
          const meta = ACTION_ICON[log.action] ?? { icon: '📋', cls: 'bg-gray-50 text-gray-600' };
          return (
            <div key={log._id} className="flex items-center gap-3 py-2.5 border-b border-gray-100 last:border-0">
              <span className={`text-base w-8 h-8 flex items-center justify-center rounded-lg shrink-0 ${meta.cls}`}>
                {meta.icon}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800">
                  {log.action.replace(/_/g, ' ')}
                </p>
                <p className="text-xs text-gray-400">
                  {log.resourceType}
                  {log.ipAddress ? ` · ${log.ipAddress}` : ''}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-gray-500">
                  {new Date(log.timestamp).toLocaleDateString()}
                </p>
                <p className="text-xs text-gray-400">
                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

// ─── Main ProfilePage ─────────────────────────────────────────────────────────

const TABS = [
  { id: 'profile',  label: 'Profile',         icon: User },
  { id: 'password', label: 'Change Password',  icon: Lock },
  { id: 'activity', label: 'Activity Log',     icon: Activity },
];

const ProfilePage = () => {
  const { user, refreshMe } = useAuthStore();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') ?? 'profile';
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'profile'
  );

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-5">
      <h2 className="text-xl font-semibold text-gray-800">My Profile</h2>

      {/* Tab bar */}
      <div className="flex border-b border-gray-200">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition ${
              activeTab === id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        {activeTab === 'profile'  && <ProfileTab  user={user} onSaved={refreshMe} />}
        {activeTab === 'password' && <PasswordTab />}
        {activeTab === 'activity' && <ActivityTab />}
      </div>
    </div>
  );
};

export default ProfilePage;
