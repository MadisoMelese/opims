
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, UserPlus, CalendarClock, AlertTriangle, TrendingUp,
  ShieldAlert, BarChart3, CalendarCheck, ArrowUpRight, Activity,
  UserCheck, Scale, Zap, Stethoscope, Clock,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import api from '../api/axios';
import useAuthStore from '../store/authStore';
import { ROLES } from '../config/permissions';

// ─── Design tokens ─────────────────────────────────────────────────────────────
const C = {
  blue:   '#3b82f6',
  indigo: '#6366f1',
  green:  '#22c55e',
  amber:  '#f59e0b',
  red:    '#ef4444',
  purple: '#a855f7',
  pink:   '#ec4899',
  cyan:   '#06b6d4',
};

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// ─── Custom tooltip ────────────────────────────────────────────────────────────
const ChartTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 shadow-2xl text-xs">
      {label && <p className="text-slate-400 mb-1.5 font-medium">{label}</p>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color || p.fill }} />
          <span className="text-slate-300">{p.name}:</span>
          <span className="text-white font-semibold">{p.value?.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
};

// ─── KPI Card ──────────────────────────────────────────────────────────────────
const KpiCard = ({ label, value, icon: Icon, gradient, sub, to }) => {
  const inner = (
    <div className={`relative overflow-hidden rounded-2xl p-5 text-white ${gradient} shadow-lg`}>
      <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
      <div className="absolute -right-2 -bottom-6 w-16 h-16 rounded-full bg-white/5" />
      <div className="relative">
        <div className="p-2 bg-white/20 rounded-xl w-fit mb-3">
          <Icon size={18} className="text-white" />
        </div>
        <p className="text-3xl font-black tracking-tight leading-none">
          {value ?? <span className="text-white/40">—</span>}
        </p>
        <p className="text-white/75 text-xs font-medium mt-2 uppercase tracking-wider">{label}</p>
        {sub && <p className="text-white/55 text-xs mt-0.5">{sub}</p>}
      </div>
    </div>
  );
  return to ? <Link to={to} className="block">{inner}</Link> : inner;
};

// ─── Section card ──────────────────────────────────────────────────────────────
const Card = ({ title, subtitle, icon: Icon, iconBg = 'bg-blue-50', iconColor = 'text-blue-600', children, action, noPad }) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
    <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-xl ${iconBg}`}>
          <Icon size={15} className={iconColor} />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
          {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
    <div className={noPad ? '' : 'p-5'}>{children}</div>
  </div>
);

// ─── Alert item ────────────────────────────────────────────────────────────────
const AlertItem = ({ severity, title, meta, to }) => {
  const cfg = {
    critical: { dot: 'bg-red-500',   badge: 'bg-red-100 text-red-700',    hover: 'hover:bg-red-50' },
    warning:  { dot: 'bg-amber-400', badge: 'bg-amber-100 text-amber-700', hover: 'hover:bg-amber-50' },
    info:     { dot: 'bg-blue-400',  badge: 'bg-blue-100 text-blue-700',   hover: 'hover:bg-blue-50' },
  }[severity] ?? { dot: 'bg-gray-400', badge: 'bg-gray-100 text-gray-600', hover: 'hover:bg-gray-50' };

  const inner = (
    <div className={`flex items-start gap-3 px-5 py-3 transition-colors ${cfg.hover}`}>
      <span className={`mt-1.5 shrink-0 block w-2 h-2 rounded-full ${cfg.dot}`} />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-800 font-medium leading-snug">{title}</p>
        {meta && <p className="text-xs text-gray-400 mt-0.5">{meta}</p>}
      </div>
      <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-semibold capitalize ${cfg.badge}`}>
        {severity}
      </span>
    </div>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
};

// ─── Admin Dashboard ───────────────────────────────────────────────────────────
const AdminDashboard = ({ stats, alerts, popData, visitorStats }) => {
  const monthlyChart = (() => {
    if (!popData?.length) return [];
    const map = {};
    popData.forEach(({ _id, count }) => {
      const key = MONTHS[(_id.month ?? 1) - 1];
      if (!map[key]) map[key] = { month: key, Active: 0, Released: 0, Transferred: 0 };
      if (_id.status === 'active')      map[key].Active      += count;
      if (_id.status === 'released')    map[key].Released    += count;
      if (_id.status === 'transferred') map[key].Transferred += count;
    });
    return Object.values(map);
  })();

  const genderData = [
    { name: 'Male',   value: stats?.genderBreakdown?.male   ?? 0, fill: C.blue },
    { name: 'Female', value: stats?.genderBreakdown?.female ?? 0, fill: C.pink },
  ];

  const statusData = [
    { name: 'Active',      value: stats?.totalActive      ?? 0, fill: C.blue },
    { name: 'Released',    value: stats?.totalReleased    ?? 0, fill: C.green },
    { name: 'Transferred', value: stats?.totalTransferred ?? 0, fill: C.amber },
  ].filter((d) => d.value > 0);

  const visitData = visitorStats ? [
    { name: 'Pending',   value: visitorStats.visitations?.pending   ?? 0, fill: C.amber },
    { name: 'Approved',  value: visitorStats.visitations?.approved  ?? 0, fill: C.green },
    { name: 'Rejected',  value: visitorStats.visitations?.rejected  ?? 0, fill: C.red },
    { name: 'Completed', value: visitorStats.visitations?.completed ?? 0, fill: C.cyan },
  ].filter((d) => d.value > 0) : [];

  const visitorTrend = (() => {
    if (!visitorStats?.monthlyTrend?.length) return [];
    const map = {};
    visitorStats.monthlyTrend.forEach(({ _id, count }) => {
      const key = MONTHS[(_id.month ?? 1) - 1];
      if (!map[key]) map[key] = { month: key, Pending: 0, Approved: 0, Completed: 0 };
      if (_id.status === 'pending')   map[key].Pending   += count;
      if (_id.status === 'approved')  map[key].Approved  += count;
      if (_id.status === 'completed') map[key].Completed += count;
    });
    return Object.values(map);
  })();

  const totalAlerts =
    (alerts?.overdueReleases?.length ?? 0) +
    (alerts?.upcomingReleases?.length ?? 0) +
    (alerts?.upcomingCourtDates?.length ?? 0);

  const totalInmates = (stats?.totalActive ?? 0) + (stats?.totalReleased ?? 0) + (stats?.totalTransferred ?? 0);

  return (
    <div className="space-y-6">
      {/* Primary KPI row */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Active Inmates"     value={stats?.totalActive?.toLocaleString()}     icon={Users}         gradient="bg-gradient-to-br from-blue-600 to-blue-700"      sub={`${stats?.genderBreakdown?.male ?? 0}M · ${stats?.genderBreakdown?.female ?? 0}F`} to="/inmates" />
        <KpiCard label="Today's Admissions" value={stats?.todayAdmissions?.toLocaleString()} icon={UserPlus}      gradient="bg-gradient-to-br from-emerald-500 to-emerald-600" sub="New intakes today" to="/inmates" />
        <KpiCard label="Pending Visits"     value={stats?.pendingVisits?.toLocaleString()}   icon={CalendarClock} gradient="bg-gradient-to-br from-amber-500 to-orange-500"    sub="Awaiting review" to="/visitations" />
        <KpiCard label="Active Alerts"      value={totalAlerts}                              icon={AlertTriangle} gradient="bg-gradient-to-br from-red-500 to-rose-600"        sub={`${alerts?.overdueReleases?.length ?? 0} overdue releases`} />
      </div>

      {/* Secondary metric strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Records',       value: totalInmates,                          color: 'text-slate-700',  bg: 'bg-slate-50',  border: 'border-slate-200' },
          { label: 'Released',            value: stats?.totalReleased ?? 0,             color: 'text-green-700',  bg: 'bg-green-50',  border: 'border-green-200' },
          { label: 'Transferred',         value: stats?.totalTransferred ?? 0,          color: 'text-amber-700',  bg: 'bg-amber-50',  border: 'border-amber-200' },
          { label: 'Registered Visitors', value: visitorStats?.visitors?.total ?? '—',  color: 'text-purple-700', bg: 'bg-purple-50', border: 'border-purple-200' },
        ].map(({ label, value, color, bg, border }) => (
          <div key={label} className={`${bg} border ${border} rounded-2xl px-5 py-4`}>
            <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">{label}</p>
            <p className={`text-2xl font-black mt-1 ${color}`}>{typeof value === 'number' ? value.toLocaleString() : value}</p>
          </div>
        ))}
      </div>

      {/* Charts row 1 — bar + two pies */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card
          title="Monthly Admissions"
          subtitle={`${new Date().getFullYear()} — by status`}
          icon={BarChart3} iconBg="bg-blue-50" iconColor="text-blue-600"
          action={<Link to="/reports" className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium">Full report <ArrowUpRight size={12} /></Link>}
        >
          {monthlyChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={monthlyChart} margin={{ top: 4, right: 4, left: -22, bottom: 0 }} barSize={8}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTip />} cursor={{ fill: '#f8fafc' }} />
                <Legend wrapperStyle={{ fontSize: 10, paddingTop: 8 }} />
                <Bar dataKey="Active"      fill={C.blue}  radius={[3,3,0,0]} />
                <Bar dataKey="Released"    fill={C.green} radius={[3,3,0,0]} />
                <Bar dataKey="Transferred" fill={C.amber} radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[230px] flex flex-col items-center justify-center text-gray-300 gap-2">
              <BarChart3 size={32} /><p className="text-xs">No population data yet</p>
            </div>
          )}
        </Card>

        <div className="space-y-5">
          {/* Gender Breakdown — fixed-size PieChart, no ResponsiveContainer */}
          <Card title="Gender Breakdown" icon={Users} iconBg="bg-pink-50" iconColor="text-pink-500">
            <div className="flex items-center justify-center gap-6">
              <PieChart width={110} height={110}>
                <Pie data={genderData} cx={55} cy={55} innerRadius={30} outerRadius={48} paddingAngle={3} dataKey="value">
                  {genderData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                </Pie>
                <Tooltip content={<ChartTip />} />
              </PieChart>
              <div className="space-y-3 flex-1">
                {genderData.map((d) => (
                  <div key={d.name}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.fill }} />
                        <span className="text-xs text-gray-600 font-medium">{d.name}</span>
                      </div>
                      <span className="text-sm font-bold text-gray-800">
                        {d.value}
                        <span className="text-xs text-gray-400 font-normal ml-1">
                          ({stats?.totalActive ? ((d.value / stats.totalActive) * 100).toFixed(0) : 0}%)
                        </span>
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full transition-all" style={{ width: `${stats?.totalActive ? ((d.value / stats.totalActive) * 100).toFixed(0) : 0}%`, background: d.fill }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Inmate Status — fixed-size PieChart, no ResponsiveContainer */}
          <Card title="Inmate Status" icon={Activity} iconBg="bg-indigo-50" iconColor="text-indigo-600">
            <div className="flex items-center justify-center gap-6">
              <PieChart width={110} height={110}>
                <Pie data={statusData} cx={55} cy={55} innerRadius={30} outerRadius={48} paddingAngle={3} dataKey="value">
                  {statusData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                </Pie>
                <Tooltip content={<ChartTip />} />
              </PieChart>
              <div className="space-y-2.5 flex-1">
                {statusData.map((d) => {
                  const total = statusData.reduce((s, x) => s + x.value, 0);
                  return (
                    <div key={d.name}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.fill }} />
                          <span className="text-xs text-gray-600 font-medium">{d.name}</span>
                        </div>
                        <span className="text-sm font-bold text-gray-800">{d.value}</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-1.5">
                        <div className="h-1.5 rounded-full transition-all" style={{ width: `${total ? ((d.value / total) * 100).toFixed(0) : 0}%`, background: d.fill }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Charts row 2 — area + donut + parole list */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card
          title="Visitation Trend"
          subtitle="Last 6 months"
          icon={CalendarCheck} iconBg="bg-amber-50" iconColor="text-amber-600"
          action={<Link to="/visitations" className="flex items-center gap-1 text-xs text-amber-600 hover:text-amber-800 font-medium">Manage <ArrowUpRight size={12} /></Link>}
        >
          {/* Summary numbers always visible above the chart */}
          {visitorStats && (
            <div className="flex gap-3 mb-4">
              {[
                { label: 'Pending',   value: visitorStats.visitations?.pending   ?? 0, color: 'text-amber-600', bg: 'bg-amber-50' },
                { label: 'Approved',  value: visitorStats.visitations?.approved  ?? 0, color: 'text-green-600', bg: 'bg-green-50' },
                { label: 'Completed', value: visitorStats.visitations?.completed ?? 0, color: 'text-cyan-600',  bg: 'bg-cyan-50' },
              ].map(({ label, value, color, bg }) => (
                <div key={label} className={`flex-1 ${bg} rounded-xl px-3 py-2 text-center`}>
                  <p className={`text-lg font-black ${color}`}>{value}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          )}
          {visitorTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={visitorTrend} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="gPending"   x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.amber} stopOpacity={0.25} /><stop offset="95%" stopColor={C.amber} stopOpacity={0} /></linearGradient>
                  <linearGradient id="gApproved"  x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.green} stopOpacity={0.25} /><stop offset="95%" stopColor={C.green} stopOpacity={0} /></linearGradient>
                  <linearGradient id="gCompleted" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.cyan}  stopOpacity={0.25} /><stop offset="95%" stopColor={C.cyan}  stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTip />} />
                <Legend wrapperStyle={{ fontSize: 10, paddingTop: 8 }} />
                <Area type="monotone" dataKey="Pending"   stroke={C.amber} fill="url(#gPending)"   strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="Approved"  stroke={C.green} fill="url(#gApproved)"  strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="Completed" stroke={C.cyan}  fill="url(#gCompleted)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[160px] flex flex-col items-center justify-center text-gray-300 gap-2">
              <CalendarCheck size={28} /><p className="text-xs">No trend data yet</p>
            </div>
          )}
        </Card>

        <Card title="Visit Status Breakdown" icon={TrendingUp} iconBg="bg-green-50" iconColor="text-green-600">
          {visitData.length > 0 ? (
            <div className="flex flex-col items-center gap-5">
              <PieChart width={160} height={160}>
                <Pie data={visitData} cx={80} cy={80} innerRadius={44} outerRadius={68} paddingAngle={3} dataKey="value">
                  {visitData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                </Pie>
                <Tooltip content={<ChartTip />} />
              </PieChart>
              <div className="w-full space-y-2">
                {visitData.map((d) => {
                  const total = visitData.reduce((s, x) => s + x.value, 0);
                  return (
                    <div key={d.name}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.fill }} />
                          <span className="text-xs text-gray-600 font-medium">{d.name}</span>
                        </div>
                        <span className="text-xs font-bold text-gray-800">
                          {d.value}
                          <span className="text-gray-400 font-normal ml-1">({total ? ((d.value / total) * 100).toFixed(0) : 0}%)</span>
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-1.5">
                        <div className="h-1.5 rounded-full" style={{ width: `${total ? ((d.value / total) * 100).toFixed(0) : 0}%`, background: d.fill }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="h-[200px] flex flex-col items-center justify-center text-gray-300 gap-2">
              <TrendingUp size={28} /><p className="text-xs">No visit data yet</p>
            </div>
          )}
        </Card>

        <Card
          title="Parole Eligible"
          subtitle="Currently eligible inmates"
          icon={Scale} iconBg="bg-emerald-50" iconColor="text-emerald-600"
          action={<Link to="/inmates" className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-800 font-medium">View all <ArrowUpRight size={12} /></Link>}
          noPad
        >
          {alerts?.paroleEligible?.length > 0 ? (
            <ul className="divide-y divide-gray-50">
              {alerts.paroleEligible.slice(0, 6).map((a, i) => (
                <li key={i}>
                  <Link to={`/inmates/${a.inmate?._id}`} className="flex items-center justify-between px-5 py-3 hover:bg-emerald-50 transition-colors group">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 text-xs font-bold shrink-0">
                        {a.inmate?.fullName?.[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate group-hover:text-emerald-700">{a.inmate?.fullName}</p>
                        <p className="text-xs text-gray-400 font-mono">{a.inmate?.prisonerPin}</p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold ml-2">Eligible</span>
                  </Link>
                </li>
              ))}
              {alerts.paroleEligible.length > 6 && (
                <li className="px-5 py-2.5 text-xs text-gray-400 text-center">+{alerts.paroleEligible.length - 6} more eligible</li>
              )}
            </ul>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-gray-300 gap-2">
              <UserCheck size={28} /><p className="text-xs">None currently eligible</p>
            </div>
          )}
        </Card>
      </div>

      {/* Bottom row — alerts + quick actions + recent visitors */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card
          title="Active Alerts"
          subtitle={`${totalAlerts} alert${totalAlerts !== 1 ? 's' : ''} require attention`}
          icon={ShieldAlert} iconBg="bg-red-50" iconColor="text-red-500"
          noPad
        >
          <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
            {alerts?.overdueReleases?.map((a, i) => (
              <AlertItem key={`od-${i}`} severity="critical"
                title={`${a.inmate?.fullName} — ${a.daysOverdue}d overdue for release`}
                meta={`PIN: ${a.inmate?.prisonerPin}`}
                to={`/inmates/${a.inmate?._id}`}
              />
            ))}
            {alerts?.upcomingReleases?.map((a, i) => (
              <AlertItem key={`ur-${i}`} severity="warning"
                title={`${a.inmate?.fullName} — releasing in ${a.daysRemaining} day(s)`}
                meta={`PIN: ${a.inmate?.prisonerPin}`}
                to={`/inmates/${a.inmate?._id}`}
              />
            ))}
            {alerts?.upcomingCourtDates?.map((a, i) => (
              <AlertItem key={`cd-${i}`} severity="info"
                title={`${a.inmate?.fullName} — court on ${new Date(a.courtDate).toLocaleDateString()}`}
                meta={a.courtName ? `Court: ${a.courtName}` : undefined}
                to={`/inmates/${a.inmate?._id}`}
              />
            ))}
            {totalAlerts === 0 && (
              <div className="flex flex-col items-center justify-center py-10 text-gray-300 gap-2">
                <ShieldAlert size={28} /><p className="text-xs">No active alerts</p>
              </div>
            )}
          </div>
        </Card>

        <Card title="Quick Actions" icon={Zap} iconBg="bg-yellow-50" iconColor="text-yellow-600">
          <div className="space-y-2.5">
            {[
              { to: '/visitations',    label: 'Review Visit Requests', count: stats?.pendingVisits,          countCls: 'bg-amber-100 text-amber-700',  icon: CalendarClock, iconCls: 'bg-amber-50 text-amber-600' },
              { to: '/users',          label: 'Manage Staff Users',    count: null,                          countCls: '',                              icon: Users,         iconCls: 'bg-blue-50 text-blue-600' },
              { to: '/admin/visitors', label: 'Visitor Management',    count: visitorStats?.visitors?.total, countCls: 'bg-purple-100 text-purple-700', icon: UserCheck,     iconCls: 'bg-purple-50 text-purple-600' },
              { to: '/reports',        label: 'Population Reports',    count: null,                          countCls: '',                              icon: BarChart3,     iconCls: 'bg-green-50 text-green-600' },
              { to: '/inmates/new',    label: 'Register New Inmate',   count: null,                          countCls: '',                              icon: UserPlus,      iconCls: 'bg-indigo-50 text-indigo-600' },
            ].map(({ to, label, count, countCls, icon: Icon, iconCls }) => (
              <Link key={to} to={to} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-gray-200 hover:bg-gray-50 transition-all group">
                <div className={`p-2 rounded-lg ${iconCls}`}><Icon size={14} /></div>
                <span className="flex-1 text-sm font-medium text-gray-700 group-hover:text-gray-900">{label}</span>
                {count != null && <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${countCls}`}>{count}</span>}
                <ArrowUpRight size={13} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
              </Link>
            ))}
          </div>
        </Card>

        <Card
          title="Recent Visitor Registrations"
          subtitle="Last 10 registered"
          icon={UserCheck} iconBg="bg-purple-50" iconColor="text-purple-600"
          action={<Link to="/admin/visitors" className="flex items-center gap-1 text-xs text-purple-600 hover:text-purple-800 font-medium">All visitors <ArrowUpRight size={12} /></Link>}
          noPad
        >
          {visitorStats?.recentVisitors?.length > 0 ? (
            <ul className="divide-y divide-gray-50">
              {visitorStats.recentVisitors.slice(0, 6).map((v) => (
                <li key={v._id} className="flex items-center gap-3 px-5 py-3">
                  <div className="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 text-xs font-bold shrink-0">
                    {v.fullName?.[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{v.fullName}</p>
                    <p className="text-xs text-gray-400 truncate">{v.email}</p>
                  </div>
                  <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${v.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {v.isActive ? 'Active' : 'Inactive'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-gray-300 gap-2">
              <UserCheck size={28} /><p className="text-xs">No visitors registered yet</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

// ─── Registrar Dashboard ───────────────────────────────────────────────────────
const RegistrarDashboard = ({ stats, alerts, popData }) => {
  const monthlyChart = (() => {
    if (!popData?.length) return [];
    const map = {};
    popData.forEach(({ _id, count }) => {
      const key = MONTHS[(_id.month ?? 1) - 1];
      if (!map[key]) map[key] = { month: key, Admissions: 0 };
      if (_id.status === 'active') map[key].Admissions += count;
    });
    return Object.values(map);
  })();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Total Active Inmates" value={stats?.totalActive?.toLocaleString()}     icon={Users}         gradient="bg-gradient-to-br from-blue-600 to-blue-700"      to="/inmates" />
        <KpiCard label="Today's Admissions"   value={stats?.todayAdmissions?.toLocaleString()} icon={UserPlus}      gradient="bg-gradient-to-br from-emerald-500 to-emerald-600" to="/inmates" />
        <KpiCard label="Upcoming Releases"    value={alerts?.upcomingReleases?.length ?? 0}    icon={Clock}         gradient="bg-gradient-to-br from-amber-500 to-orange-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title="Monthly Admissions Trend" subtitle={`${new Date().getFullYear()}`} icon={TrendingUp} iconBg="bg-blue-50" iconColor="text-blue-600">
          {monthlyChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={monthlyChart} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="regGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={C.blue} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={C.blue} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTip />} />
                <Area type="monotone" dataKey="Admissions" stroke={C.blue} fill="url(#regGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex flex-col items-center justify-center text-gray-300 gap-2">
              <BarChart3 size={28} /><p className="text-xs">No data available</p>
            </div>
          )}
        </Card>

        <Card title="Release & Court Alerts" icon={ShieldAlert} iconBg="bg-red-50" iconColor="text-red-500" noPad>
          <div className="divide-y divide-gray-50 max-h-[260px] overflow-y-auto">
            {alerts?.overdueReleases?.map((a, i) => (
              <AlertItem key={`od-${i}`} severity="critical" title={`${a.inmate?.fullName} — ${a.daysOverdue}d overdue`} meta={`PIN: ${a.inmate?.prisonerPin}`} to={`/inmates/${a.inmate?._id}`} />
            ))}
            {alerts?.upcomingReleases?.map((a, i) => (
              <AlertItem key={`ur-${i}`} severity="warning" title={`${a.inmate?.fullName} — releasing in ${a.daysRemaining} day(s)`} meta={`PIN: ${a.inmate?.prisonerPin}`} to={`/inmates/${a.inmate?._id}`} />
            ))}
            {alerts?.upcomingCourtDates?.map((a, i) => (
              <AlertItem key={`cd-${i}`} severity="info" title={`${a.inmate?.fullName} — court on ${new Date(a.courtDate).toLocaleDateString()}`} meta={a.courtName ? `Court: ${a.courtName}` : undefined} to={`/inmates/${a.inmate?._id}`} />
            ))}
            {!alerts?.overdueReleases?.length && !alerts?.upcomingReleases?.length && !alerts?.upcomingCourtDates?.length && (
              <div className="flex flex-col items-center justify-center py-10 text-gray-300 gap-2">
                <ShieldAlert size={28} /><p className="text-xs">No active alerts</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

// ─── Officer Dashboard ─────────────────────────────────────────────────────────
const OfficerDashboard = ({ stats, alerts }) => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <KpiCard label="Active Inmates"    value={stats?.totalActive?.toLocaleString()}   icon={Users}         gradient="bg-gradient-to-br from-blue-600 to-blue-700"   to="/inmates" />
      <KpiCard label="Pending Visits"    value={stats?.pendingVisits?.toLocaleString()} icon={CalendarCheck} gradient="bg-gradient-to-br from-amber-500 to-orange-500" to="/visitations" />
      <KpiCard label="Overdue Releases"  value={alerts?.overdueReleases?.length ?? 0}   icon={AlertTriangle} gradient="bg-gradient-to-br from-red-500 to-rose-600" />
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Card title="Release Alerts" icon={ShieldAlert} iconBg="bg-red-50" iconColor="text-red-500" noPad>
        <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
          {alerts?.overdueReleases?.map((a, i) => (
            <AlertItem key={`od-${i}`} severity="critical" title={`${a.inmate?.fullName} — ${a.daysOverdue}d overdue`} meta={`PIN: ${a.inmate?.prisonerPin}`} to={`/inmates/${a.inmate?._id}`} />
          ))}
          {alerts?.upcomingReleases?.slice(0, 8).map((a, i) => (
            <AlertItem key={`ur-${i}`} severity="warning" title={`${a.inmate?.fullName} — releasing in ${a.daysRemaining} day(s)`} meta={`PIN: ${a.inmate?.prisonerPin}`} to={`/inmates/${a.inmate?._id}`} />
          ))}
          {!alerts?.overdueReleases?.length && !alerts?.upcomingReleases?.length && (
            <div className="flex flex-col items-center justify-center py-10 text-gray-300 gap-2">
              <ShieldAlert size={28} /><p className="text-xs">No release alerts</p>
            </div>
          )}
        </div>
      </Card>

      <Card title="Pending Visit Requests" icon={CalendarClock} iconBg="bg-amber-50" iconColor="text-amber-600">
        <div className="flex flex-col items-center justify-center gap-4 py-6">
          <div className="relative">
            <div className="w-28 h-28 rounded-full bg-amber-50 border-4 border-amber-200 flex items-center justify-center">
              <span className="text-4xl font-black text-amber-600">{stats?.pendingVisits ?? 0}</span>
            </div>
            {(stats?.pendingVisits ?? 0) > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full animate-pulse" />
            )}
          </div>
          <p className="text-sm text-gray-500">requests awaiting your review</p>
          <Link to="/visitations" className="flex items-center gap-2 bg-blue-700 text-white text-sm px-5 py-2.5 rounded-xl hover:bg-blue-800 transition font-medium">
            <CalendarCheck size={15} /> Go to Visitation Portal
          </Link>
        </div>
      </Card>
    </div>
  </div>
);

// ─── Medical Dashboard ─────────────────────────────────────────────────────────
const MedicalDashboard = ({ stats }) => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <KpiCard label="Active Inmates"     value={stats?.totalActive?.toLocaleString()}     icon={Users}    gradient="bg-gradient-to-br from-blue-600 to-blue-700"      to="/inmates" />
      <KpiCard label="Today's Admissions" value={stats?.todayAdmissions?.toLocaleString()} icon={UserPlus} gradient="bg-gradient-to-br from-emerald-500 to-emerald-600" to="/inmates" />
    </div>

    <Card title="Your Access" icon={Stethoscope} iconBg="bg-green-50" iconColor="text-green-600">
      <div className="space-y-4">
        <p className="text-sm text-gray-600">As <strong>Medical Staff</strong>, you have access to:</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { label: 'View inmate profiles',           sub: 'Read-only access',                  color: 'bg-blue-50 border-blue-100 text-blue-700' },
            { label: 'Medical records',                sub: 'Full create & edit access',          color: 'bg-green-50 border-green-100 text-green-700' },
            { label: 'Treatments & diagnoses',         sub: 'Log medications and diagnoses',      color: 'bg-emerald-50 border-emerald-100 text-emerald-700' },
            { label: 'Hospital referrals',             sub: 'Track external referrals',           color: 'bg-teal-50 border-teal-100 text-teal-700' },
            { label: 'Rehabilitation programs',        sub: 'Manage enrollment',                  color: 'bg-cyan-50 border-cyan-100 text-cyan-700' },
            { label: 'Health status reports',          sub: 'Generate health summaries',          color: 'bg-sky-50 border-sky-100 text-sky-700' },
          ].map(({ label, sub, color }) => (
            <div key={label} className={`border rounded-xl px-4 py-3 ${color}`}>
              <p className="text-sm font-semibold">{label}</p>
              <p className="text-xs opacity-70 mt-0.5">{sub}</p>
            </div>
          ))}
        </div>
        <Link to="/medical" className="inline-flex items-center gap-2 text-sm bg-green-600 text-white px-5 py-2.5 rounded-xl hover:bg-green-700 transition font-medium mt-2">
          <Stethoscope size={15} /> Open Medical Records
        </Link>
      </div>
    </Card>
  </div>
);

// ─── Main Dashboard ────────────────────────────────────────────────────────────
const Dashboard = () => {
  const { user } = useAuthStore();
  const role = user?.role;

  const [stats,        setStats]        = useState(null);
  const [alerts,       setAlerts]       = useState(null);
  const [popData,      setPopData]      = useState([]);
  const [visitorStats, setVisitorStats] = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const reqs = [api.get('/reports/dashboard')];

        if (role !== ROLES.MEDICAL) {
          reqs.push(api.get('/sentences/alerts?withinDays=30'));
        }
        if (role === ROLES.ADMIN || role === ROLES.REG) {
          reqs.push(api.get('/reports/population'));
        }
        if (role === ROLES.ADMIN) {
          reqs.push(api.get('/reports/visitor-stats'));
        }

        const results = await Promise.all(reqs);
        let idx = 0;

        setStats(results[idx++].data.data);

        if (role !== ROLES.MEDICAL) setAlerts(results[idx++].data.data);
        if (role === ROLES.ADMIN || role === ROLES.REG) setPopData(results[idx++].data.data ?? []);
        if (role === ROLES.ADMIN) setVisitorStats(results[idx++].data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [role]);

  if (loading) {
    return (
      <div className="p-8 flex flex-col items-center justify-center h-64 gap-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        <p className="text-sm text-gray-400">Loading dashboard…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 flex items-center justify-center h-64">
        <div className="text-center">
          <ShieldAlert size={32} className="text-red-400 mx-auto mb-2" />
          <p className="text-sm text-red-600 font-medium">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-1">
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Dashboard</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Welcome back, <span className="font-semibold text-gray-600">{user?.fullName}</span>
          </p>
        </div>
        <div className="hidden sm:flex flex-col items-end">
          <p className="text-sm font-semibold text-gray-700">
            {new Date().toLocaleDateString('en-ET', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <p className="text-xs text-gray-400">{new Date().getFullYear()}</p>
        </div>
      </div>

      {role === ROLES.ADMIN   && <AdminDashboard    stats={stats} alerts={alerts} popData={popData} visitorStats={visitorStats} />}
      {role === ROLES.REG     && <RegistrarDashboard stats={stats} alerts={alerts} popData={popData} />}
      {role === ROLES.OFFICER && <OfficerDashboard   stats={stats} alerts={alerts} />}
      {role === ROLES.MEDICAL && <MedicalDashboard   stats={stats} />}
    </div>
  );
};

export default Dashboard;
