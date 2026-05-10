import { useEffect, useState } from 'react';
import { BarChart3, Download, Users, Clock, CalendarCheck } from 'lucide-react';
import api from '../../api/axios';
import useAuthStore from '../../store/authStore';
import { can, CAN_VIEW_AUDIT_TRAIL, CAN_VIEW_OCCUPANCY, ROLES } from '../../config/permissions';

const Section = ({ title, icon: Icon, children }) => (
  <div className="bg-white rounded-xl shadow-sm p-5">
    <div className="flex items-center gap-2 mb-4">
      <Icon size={17} className="text-blue-500" />
      <h3 className="font-semibold text-gray-700 text-sm">{title}</h3>
    </div>
    {children}
  </div>
);

const ReportsPage = () => {
  const { user } = useAuthStore();
  const role = user?.role;

  const [upcoming, setUpcoming]   = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const requests = [api.get('/reports/upcoming-releases?withinDays=30')];
        if (can(role, CAN_VIEW_AUDIT_TRAIL)) {
          requests.push(api.get('/reports/audit-trail?limit=20'));
        }
        const [upcomingRes, auditRes] = await Promise.all(requests);
        setUpcoming(upcomingRes.data.data ?? []);
        if (auditRes) setAuditLogs(auditRes.data.data ?? []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [role]);

  if (loading) return (
    <div className="p-6 flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-blue-600" />
    </div>
  );

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center gap-2">
        <BarChart3 size={20} className="text-blue-600" />
        <h2 className="text-xl font-semibold text-gray-800">Reports</h2>
      </div>

      {/* Upcoming releases — all report-access roles */}
      <Section title="Upcoming Releases (Next 30 Days)" icon={Clock}>
        {upcoming.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-gray-500 uppercase border-b">
                <tr>
                  <th className="py-2 text-left">PIN</th>
                  <th className="py-2 text-left">Name</th>
                  <th className="py-2 text-left">Facility</th>
                  <th className="py-2 text-left">Release Date</th>
                  <th className="py-2 text-left">Sentence Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {upcoming.map((r, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="py-2 font-mono text-xs text-blue-700">{r.inmate?.prisonerPin}</td>
                    <td className="py-2 font-medium">{r.inmate?.fullName}</td>
                    <td className="py-2 text-gray-500">{r.inmate?.facilityId}</td>
                    <td className="py-2 text-gray-700">{new Date(r.expectedReleaseDate).toLocaleDateString()}</td>
                    <td className="py-2 capitalize text-gray-500">{r.sentenceType}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-gray-400">No upcoming releases in the next 30 days.</p>
        )}
      </Section>

      {/* Audit trail — admin only */}
      {can(role, CAN_VIEW_AUDIT_TRAIL) && (
        <Section title="Audit Trail (Last 20 Actions)" icon={CalendarCheck}>
          {auditLogs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-gray-500 uppercase border-b">
                  <tr>
                    <th className="py-2 text-left">Timestamp</th>
                    <th className="py-2 text-left">User</th>
                    <th className="py-2 text-left">Role</th>
                    <th className="py-2 text-left">Action</th>
                    <th className="py-2 text-left">Resource</th>
                    <th className="py-2 text-left">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {auditLogs.map((log) => (
                    <tr key={log._id} className="hover:bg-gray-50">
                      <td className="py-2 text-xs text-gray-500 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="py-2 font-medium">{log.performedBy?.fullName ?? '—'}</td>
                      <td className="py-2 text-xs text-gray-500 capitalize">{log.performedBy?.role?.replace('_', ' ')}</td>
                      <td className="py-2">
                        <span className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded font-mono">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2 text-gray-600">{log.resourceType}</td>
                      <td className="py-2 text-xs text-gray-400 font-mono">{log.ipAddress ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-400">No audit log entries found.</p>
          )}
        </Section>
      )}

      {/* Occupancy — admin + officer */}
      {can(role, CAN_VIEW_OCCUPANCY) && (
        <Section title="Facility Occupancy" icon={Users}>
          <p className="text-sm text-gray-500">
            Use the facility ID search to view real-time cell occupancy stats.
          </p>
          <OccupancyWidget />
        </Section>
      )}
    </div>
  );
};

// ─── Occupancy widget ─────────────────────────────────────────────────────────

const OccupancyWidget = () => {
  const [facilityId, setFacilityId] = useState('');
  const [data, setData]             = useState(null);
  const [loading, setLoading]       = useState(false);

  const fetch = async () => {
    if (!facilityId.trim()) return;
    setLoading(true);
    try {
      const { data: res } = await api.get(`/inmates/facility/${facilityId}/occupancy`);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-3 space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Facility ID (e.g. FAC-001)"
          value={facilityId}
          onChange={(e) => setFacilityId(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && fetch()}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={fetch}
          disabled={loading}
          className="px-4 py-2 text-sm bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
        >
          {loading ? 'Loading…' : 'Check'}
        </button>
      </div>
      {data && (
        <div className="text-sm space-y-2">
          <p className="font-medium text-gray-700">
            {data.facilityId} — <strong>{data.totalActive}</strong> active inmates
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {data.blocks?.map((b) => (
              <div key={b._id} className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <p className="font-medium text-gray-700">{b._id || 'Unassigned'}</p>
                <p className="text-2xl font-bold text-blue-700">{b.count}</p>
                <p className="text-xs text-gray-400">inmates</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
