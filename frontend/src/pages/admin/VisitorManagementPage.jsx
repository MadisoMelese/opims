import { useEffect, useState } from 'react';
import {
  Users, UserCheck, UserX, Eye, EyeOff, Search,
  CalendarCheck, Clock, CheckCircle, XCircle, RefreshCw,
  ShieldCheck, Phone, Mail, CreditCard,
} from 'lucide-react';
import api from '../../api/axios';

// ─── Status badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ active }) => (
  <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${
    active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
  }`}>
    {active ? <><UserCheck size={11} /> Active</> : <><UserX size={11} /> Inactive</>}
  </span>
);

const VISIT_STATUS_BADGE = {
  pending:   'bg-yellow-100 text-yellow-700',
  approved:  'bg-green-100 text-green-700',
  rejected:  'bg-red-100 text-red-700',
  completed: 'bg-gray-100 text-gray-600',
  cancelled: 'bg-gray-100 text-gray-400',
};

// ─── Stat card ────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, icon: Icon, colorClass, borderClass }) => (
  <div className={`bg-white rounded-xl shadow-sm p-5 border-l-4 ${borderClass} flex items-center gap-4`}>
    <div className={`p-3 rounded-lg ${colorClass}`}>
      <Icon size={20} className="text-white" />
    </div>
    <div>
      <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-gray-800 mt-0.5">{value ?? '—'}</p>
    </div>
  </div>
);

// ─── Visitor detail modal ─────────────────────────────────────────────────────
const VisitorDetailModal = ({ visitor, onClose, onToggle }) => {
  const [visits, setVisits] = useState([]);
  const [loadingVisits, setLoadingVisits] = useState(true);

  useEffect(() => {
    // Fetch visitations for this visitor by their ID number
    api.get('/visitations', { params: { limit: 50 } })
      .then(({ data }) => {
        const filtered = data.data.filter(
          (v) => v.visitorIdNumber === visitor.idNumber
        );
        setVisits(filtered);
      })
      .catch(console.error)
      .finally(() => setLoadingVisits(false));
  }, [visitor.idNumber]);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
              {visitor.fullName?.[0]}
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">{visitor.fullName}</h3>
              <p className="text-xs text-gray-400">{visitor.email}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 space-y-5">
          {/* Visitor info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1"><CreditCard size={11} /> ID Number</p>
              <p className="text-sm font-semibold text-gray-800 font-mono">{visitor.idNumber}</p>
              <p className="text-xs text-gray-500 capitalize">{visitor.idType?.replace('_', ' ')}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-400 mb-1 flex items-center gap-1"><Phone size={11} /> Phone</p>
              <p className="text-sm font-semibold text-gray-800">{visitor.phone || '—'}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-400 mb-1">Status</p>
              <StatusBadge active={visitor.isActive} />
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-400 mb-1">Last Login</p>
              <p className="text-sm font-semibold text-gray-800">
                {visitor.lastLogin ? new Date(visitor.lastLogin).toLocaleDateString() : 'Never'}
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 col-span-2">
              <p className="text-xs text-gray-400 mb-1">Registered</p>
              <p className="text-sm font-semibold text-gray-800">
                {new Date(visitor.createdAt).toLocaleString()}
              </p>
            </div>
          </div>

          {/* Visit history */}
          <div>
            <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <CalendarCheck size={15} className="text-blue-500" />
              Visit History ({visits.length})
            </h4>
            {loadingVisits ? (
              <div className="flex justify-center py-6">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600" />
              </div>
            ) : visits.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">No visit requests found.</p>
            ) : (
              <div className="space-y-2">
                {visits.map((v) => (
                  <div key={v._id} className="border border-gray-100 rounded-lg p-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{v.inmate?.fullName || '—'}</p>
                      <p className="text-xs text-blue-600 font-mono">{v.inmate?.prisonerPin}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {new Date(v.requestedDate).toLocaleDateString()} · {v.relationshipToInmate?.replace('_', ' ')}
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${VISIT_STATUS_BADGE[v.status] || ''}`}>
                      {v.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="border-t px-5 py-3 flex justify-between items-center shrink-0">
          <button
            onClick={() => onToggle(visitor)}
            className={`flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg transition ${
              visitor.isActive
                ? 'text-red-600 hover:bg-red-50 border border-red-200'
                : 'text-green-600 hover:bg-green-50 border border-green-200'
            }`}
          >
            {visitor.isActive ? <><UserX size={14} /> Deactivate Account</> : <><UserCheck size={14} /> Reactivate Account</>}
          </button>
          <button onClick={onClose} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const VisitorManagementPage = () => {
  const [visitors, setVisitors] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedVisitor, setSelectedVisitor] = useState(null);
  const [page, setPage] = useState(1);
  const LIMIT = 15;

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, visitorsRes] = await Promise.all([
        api.get('/reports/visitor-stats'),
        api.get('/visitor/auth/admin/list', {
          params: { page, limit: LIMIT, search: search || undefined, status: statusFilter !== 'all' ? statusFilter : undefined },
        }).catch(() => ({ data: { data: [], total: 0 } })),
      ]);
      setStats(statsRes.data.data);
      // Use recentVisitors from stats as fallback if admin list endpoint not available
      setVisitors(visitorsRes.data.data?.length ? visitorsRes.data.data : (statsRes.data.data?.recentVisitors || []));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [page, statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchData();
  };

  const toggleVisitorStatus = async (visitor) => {
    try {
      await api.patch(`/visitor/auth/admin/${visitor._id}/toggle-status`);
      setSelectedVisitor(null);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  // Client-side filter for search (since we may not have a dedicated admin list endpoint)
  const filtered = visitors.filter((v) => {
    const q = search.toLowerCase();
    const matchSearch = !q || v.fullName?.toLowerCase().includes(q) || v.email?.toLowerCase().includes(q) || v.idNumber?.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || (statusFilter === 'active' ? v.isActive : !v.isActive);
    return matchSearch && matchStatus;
  });

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck size={20} className="text-blue-600" />
          <div>
            <h2 className="text-xl font-semibold text-gray-800">Visitor Management</h2>
            <p className="text-sm text-gray-400 mt-0.5">Manage registered visitor accounts and visit requests</p>
          </div>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-2 text-sm text-gray-600 border border-gray-300 px-3 py-2 rounded-lg hover:bg-gray-50 transition"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Stat cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Visitors"      value={stats.visitors?.total}       icon={Users}         colorClass="bg-blue-600"   borderClass="border-blue-600" />
          <StatCard label="Active Visitors"     value={stats.visitors?.active}      icon={UserCheck}     colorClass="bg-green-500"  borderClass="border-green-500" />
          <StatCard label="Total Visit Requests" value={stats.visitations?.total}   icon={CalendarCheck} colorClass="bg-purple-500" borderClass="border-purple-500" />
          <StatCard label="Pending Reviews"     value={stats.visitations?.pending}  icon={Clock}         colorClass="bg-yellow-500" borderClass="border-yellow-500" />
        </div>
      )}

      {/* Visitation status breakdown */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Approved',  value: stats.visitations?.approved,  cls: 'bg-green-50 border-green-200 text-green-700',  icon: CheckCircle },
            { label: 'Rejected',  value: stats.visitations?.rejected,  cls: 'bg-red-50 border-red-200 text-red-700',        icon: XCircle },
            { label: 'Completed', value: stats.visitations?.completed, cls: 'bg-gray-50 border-gray-200 text-gray-600',     icon: CheckCircle },
            { label: 'Pending',   value: stats.visitations?.pending,   cls: 'bg-yellow-50 border-yellow-200 text-yellow-700', icon: Clock },
          ].map(({ label, value, cls, icon: Icon }) => (
            <div key={label} className={`border rounded-xl p-4 flex items-center gap-3 ${cls}`}>
              <Icon size={18} />
              <div>
                <p className="text-xs font-medium opacity-70">{label} Visits</p>
                <p className="text-xl font-bold">{value ?? 0}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Relationship breakdown */}
      {stats?.relationshipBreakdown?.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Visitor Relationship Breakdown</h3>
          <div className="flex flex-wrap gap-3">
            {stats.relationshipBreakdown.map(({ _id, count }) => (
              <div key={_id} className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                <span className="text-sm font-medium text-gray-700 capitalize">{_id?.replace('_', ' ')}</span>
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search + filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Search by name, email, or ID number…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="px-4 py-2 text-sm bg-blue-700 text-white rounded-lg hover:bg-blue-800">
            Search
          </button>
        </form>
        <div className="flex gap-2">
          {['all', 'active', 'inactive'].map((s) => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`text-xs px-3 py-2 rounded-lg border transition capitalize ${
                statusFilter === s ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-300 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Visitors table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 uppercase text-xs border-b">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Visitor</th>
              <th className="px-4 py-3 text-left font-medium">ID</th>
              <th className="px-4 py-3 text-left font-medium">Contact</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Last Login</th>
              <th className="px-4 py-3 text-left font-medium">Registered</th>
              <th className="px-4 py-3 text-left font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="text-center py-12">
                  <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-gray-400">No visitors found.</td>
              </tr>
            ) : (
              filtered.map((v) => (
                <tr key={v._id} className={`hover:bg-gray-50 transition ${!v.isActive ? 'opacity-60' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-bold shrink-0">
                        {v.fullName?.[0]}
                      </div>
                      <p className="font-medium text-gray-900">{v.fullName}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs text-gray-700">{v.idNumber}</p>
                    <p className="text-xs text-gray-400 capitalize">{v.idType?.replace('_', ' ')}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-xs text-gray-600 flex items-center gap-1"><Mail size={11} /> {v.email}</p>
                    {v.phone && <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5"><Phone size={11} /> {v.phone}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge active={v.isActive} />
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {v.lastLogin ? new Date(v.lastLogin).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {new Date(v.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setSelectedVisitor(v)}
                      className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
                    >
                      <Eye size={13} /> View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Detail modal */}
      {selectedVisitor && (
        <VisitorDetailModal
          visitor={selectedVisitor}
          onClose={() => setSelectedVisitor(null)}
          onToggle={toggleVisitorStatus}
        />
      )}
    </div>
  );
};

export default VisitorManagementPage;
