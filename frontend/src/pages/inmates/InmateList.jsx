import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, UserPlus, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../../api/axios';
import useAuthStore from '../../store/authStore';
import { can, CAN_REGISTER_INMATE } from '../../config/permissions';

// ─── Badge configs ─────────────────────────────────────────────────────────────

const STATUS_BADGE = {
  active:      { label: 'Active',      cls: 'bg-green-100 text-green-700' },
  released:    { label: 'Released',    cls: 'bg-gray-100 text-gray-600' },
  transferred: { label: 'Transferred', cls: 'bg-yellow-100 text-yellow-700' },
  deceased:    { label: 'Deceased',    cls: 'bg-red-100 text-red-700' },
  on_parole:   { label: 'On Parole',   cls: 'bg-purple-100 text-purple-700' },
};

const LEGAL_BADGE = {
  remand:          { label: 'Remand',          cls: 'bg-orange-100 text-orange-700 border border-orange-200' },
  convicted:       { label: 'Convicted',       cls: 'bg-red-100 text-red-700 border border-red-200' },
  parole_eligible: { label: 'Parole Eligible', cls: 'bg-blue-100 text-blue-700 border border-blue-200' },
  on_parole:       { label: 'On Parole',       cls: 'bg-purple-100 text-purple-700 border border-purple-200' },
  acquitted:       { label: 'Acquitted',       cls: 'bg-green-100 text-green-700 border border-green-200' },
};

const Badge = ({ config }) =>
  config ? (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${config.cls}`}>
      {config.label}
    </span>
  ) : null;

// ─── Debounce hook ─────────────────────────────────────────────────────────────

const useDebounce = (value, delay = 400) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
};

// ─── Component ─────────────────────────────────────────────────────────────────

const LIMIT = 20;

const InmateList = () => {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const role = user?.role;

  const [inmates, setInmates] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [genderFilter, setGenderFilter] = useState('');
  const [securityFilter, setSecurityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const debouncedSearch = useDebounce(searchInput, 400);

  // Reset to page 1 whenever filters change
  useEffect(() => { setPage(1); }, [debouncedSearch, statusFilter, genderFilter, securityFilter]);

  useEffect(() => {
    const fetchInmates = async () => {
      setLoading(true);
      try {
        const params = { page, limit: LIMIT };
        if (statusFilter) params.status = statusFilter;
        if (genderFilter) params.gender = genderFilter;
        if (securityFilter) params.securityLevel = securityFilter;
        if (debouncedSearch) params.search = debouncedSearch;

        const { data } = await api.get('/inmates', { params });
        setInmates(data.data);
        setTotal(data.total);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchInmates();
  }, [page, debouncedSearch, statusFilter, genderFilter, securityFilter]);

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">{t('inmates')}</h2>
          <p className="text-sm text-gray-400 mt-0.5">{total} total records</p>
        </div>
        {can(role, CAN_REGISTER_INMATE) && (
          <Link
            to="/inmates/new"
            className="flex items-center gap-2 bg-blue-700 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-800 transition"
          >
            <UserPlus size={16} />
            {t('registerInmate')}
          </Link>
        )}
      </div>

      {/* Search + filter bar */}
      <div className="flex flex-wrap gap-3 items-center">
        {/* Debounced search */}
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder={`${t('search')} by name, PIN, or offense…`}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Status filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="released">Released</option>
          <option value="transferred">Transferred</option>
          <option value="on_parole">On Parole</option>
        </select>

        {/* Advanced filters toggle */}
        <button
          onClick={() => setShowFilters((v) => !v)}
          className={`flex items-center gap-1.5 text-sm px-3 py-2 border rounded-lg transition ${
            showFilters ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-300 text-gray-600'
          }`}
        >
          <Filter size={14} />
          Filters
        </button>
      </div>

      {/* Advanced filters */}
      {showFilters && (
        <div className="flex flex-wrap gap-3 bg-gray-50 border border-gray-200 rounded-lg p-3">
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none"
          >
            <option value="">All Genders</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
          <select
            value={securityFilter}
            onChange={(e) => setSecurityFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none"
          >
            <option value="">All Security Levels</option>
            <option value="minimum">Minimum</option>
            <option value="medium">Medium</option>
            <option value="maximum">Maximum</option>
            <option value="remand">Remand</option>
          </select>
          <button
            onClick={() => { setGenderFilter(''); setSecurityFilter(''); setStatusFilter(''); setSearchInput(''); }}
            className="text-sm text-red-500 hover:text-red-700 px-2"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 uppercase text-xs border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium">PIN</th>
                <th className="px-4 py-3 text-left font-medium">Name</th>
                <th className="px-4 py-3 text-left font-medium">Gender</th>
                <th className="px-4 py-3 text-left font-medium">Offense</th>
                <th className="px-4 py-3 text-left font-medium">Facility</th>
                <th className="px-4 py-3 text-left font-medium">Legal Status</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-left font-medium">Admitted</th>
                <th className="px-4 py-3 text-left font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
                  </td>
                </tr>
              ) : inmates.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-gray-400">
                    {t('noData')}
                  </td>
                </tr>
              ) : (
                inmates.map((inmate) => (
                  <tr key={inmate._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-blue-700 whitespace-nowrap">
                      {inmate.prisonerPin}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">{inmate.fullName}</td>
                    <td className="px-4 py-3 capitalize text-gray-600">{inmate.gender}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-[140px] truncate">{inmate.offenseType}</td>
                    <td className="px-4 py-3 text-gray-600">{inmate.facilityId}</td>
                    <td className="px-4 py-3">
                      <Badge config={LEGAL_BADGE[inmate.legalStatus]} />
                    </td>
                    <td className="px-4 py-3">
                      <Badge config={STATUS_BADGE[inmate.status]} />
                    </td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                      {new Date(inmate.admissionDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/inmates/${inmate._id}`}
                        className="text-blue-600 hover:text-blue-800 text-xs font-medium"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-gray-500">
            Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 border rounded-lg disabled:opacity-40 hover:bg-gray-50"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="px-3 py-1 border rounded-lg bg-white">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 border rounded-lg disabled:opacity-40 hover:bg-gray-50"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default InmateList;
