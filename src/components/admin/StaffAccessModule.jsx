import { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react';
import { FieldError, RequiredMark, SectionHeading, SummaryTile } from '../shared/AdminModulePrimitives';
import { confirmAction } from '../../services/confirmation';
import { currency } from '../../store/PosStore';
import api, { errorMessage } from '../../services/api';

const managerAccess = [
  { id: 'orders', label: 'Orders & KOT', detail: 'View and manage order flow' },
  { id: 'tables', label: 'Table management', detail: 'View table status and service' },
  { id: 'billing', label: 'Billing', detail: 'Prepare and review bills' },
  { id: 'kitchen', label: 'Kitchen queue', detail: 'View preparation tickets' },
  { id: 'inventory', label: 'Inventory', detail: 'View stock and raw materials' },
  { id: 'ledger', label: 'Due / credit ledger', detail: 'Review dues and credit records' },
  { id: 'expenses', label: 'Expenses & purchases', detail: 'Review purchases and costs' },
  { id: 'staff', label: 'Staff directory', detail: 'View team and assigned roles' },
  { id: 'reports', label: 'Reports', detail: 'Review business summaries' },
];

const roleOptions = ['Manager', 'Cashier', 'Waiter', 'Kitchen'];
const roleApiValue = (role) => role === 'Manager' ? 'manager' : role.toLowerCase();
const displayRole = (role) => ({
  manager: 'Manager',
  cashier: 'Cashier',
  waiter: 'Waiter',
  kitchen: 'Kitchen',
  'Manager · Sub Admin': 'Manager',
  Chef: 'Kitchen',
}[role] || role);
const normalizeStaff = (staff) => ({
  id: staff.id || staff._id,
  name: staff.fullName || staff.name,
  role: displayRole(staff.role),
  employeeId: staff.employeeId,
  phone: staff.phone || staff.loginId,
  email: staff.email || '',
  address: staff.homeAddress || staff.address || '',
  joiningDate: staff.joiningDate ? String(staff.joiningDate).slice(0, 10) : '',
  salary: staff.monthlySalary ?? staff.salary ?? '',
  shift: staff.shift || 'Morning',
  attendance: staff.attendance || 'Present',
  status: staff.status || 'Active',
  modulePermissions: Array.isArray(staff.modulePermissions) ? staff.modulePermissions : [],
  canApplyDiscount: staff.canApplyDiscount === true,
});
const emptyStaff = {
  name: '',
  role: 'Waiter',
  employeeId: '',
  phone: '',
  email: '',
  address: '',
  joiningDate: '',
  salary: '',
  shift: 'Morning',
  attendance: 'Present',
  status: 'Active',
};
const normalizedPhone = (value) => {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('977') && digits.length === 13) digits = digits.slice(3);
  return digits;
};
const todayInNepal = () => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const roleStyle = {
  'Manager · Sub Admin': 'bg-violet-50 text-violet-700',
  Manager: 'bg-violet-50 text-violet-700',
  Cashier: 'bg-blue-50 text-blue-700',
  Waiter: 'bg-amber-50 text-amber-700',
  Chef: 'bg-orange-50 text-orange-700',
  Kitchen: 'bg-orange-50 text-orange-700',
};

const StaffAccessModule = ({ isOwner, user }) => {
  const [teamMembers, setTeamMembers] = useState([]);
  const [form, setForm] = useState(emptyStaff);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [expandedId, setExpandedId] = useState(null);
  const [error, setError] = useState('');
  const [managers, setManagers] = useState([]);
  const [managerLoading, setManagerLoading] = useState(isOwner);
  const [savingManagerId, setSavingManagerId] = useState('');
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [credentials, setCredentials] = useState(null);
  const [moduleDrafts, setModuleDrafts] = useState({});
  const [attendanceDate, setAttendanceDate] = useState(todayInNepal);
  const [attendanceRows, setAttendanceRows] = useState([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceSaving, setAttendanceSaving] = useState({});
  const canViewTeam = isOwner || (user?.role === 'manager' && user?.modulePermissions?.includes('staff'));

  useEffect(() => {
    if (!canViewTeam) return undefined;
    let active = true;
    setLoadingStaff(true);
    api.get(isOwner ? '/staff' : '/staff/directory')
      .then(({ data }) => {
        if (!data.success || !Array.isArray(data.staff)) throw new Error(data.message || 'Staff could not be loaded.');
        if (active) {
          const staff = data.staff.map(normalizeStaff);
          setTeamMembers(staff);
          setModuleDrafts(Object.fromEntries(staff
            .filter((member) => member.role === 'Manager')
            .map((member) => [member.id, member.modulePermissions])));
        }
      })
      .catch((err) => { if (active) setError(errorMessage(err)); })
      .finally(() => { if (active) setLoadingStaff(false); });
    return () => { active = false; };
  }, [isOwner, canViewTeam]);

  useEffect(() => {
    if (!isOwner) return undefined;
    let active = true;
    setAttendanceLoading(true);
    api.get('/staff/attendance', { params: { date: attendanceDate } })
      .then(({ data }) => { if (active) setAttendanceRows(data.attendance || []); })
      .catch((err) => { if (active) setError(errorMessage(err)); })
      .finally(() => { if (active) setAttendanceLoading(false); });
    return () => { active = false; };
  }, [isOwner, attendanceDate]);

  const updateAttendance = async (staffId, status) => {
    setAttendanceSaving((current) => ({ ...current, [staffId]: true }));
    setError('');
    try {
      const { data } = await api.put('/staff/attendance', { staffId, date: attendanceDate, status });
      setAttendanceRows((current) => current.map((row) => row.staffId === staffId ? { ...row, status: data.attendance.status, markedAt: data.attendance.updatedAt } : row));
    } catch (err) { setError(errorMessage(err)); }
    finally { setAttendanceSaving((current) => ({ ...current, [staffId]: false })); }
  };

  useEffect(() => {
    if (!isOwner) return undefined;
    let active = true;
    api.get('/orders/discount-permissions')
      .then(({ data }) => {
        if (!data.success || !Array.isArray(data.managers)) {
          throw new Error(data.message || 'Manager permissions response was invalid.');
        }
        if (active) setManagers(data.managers);
      })
      .catch((err) => { if (active) setError(errorMessage(err)); })
      .finally(() => { if (active) setManagerLoading(false); });
    return () => { active = false; };
  }, [isOwner]);

  const setDiscountPermission = async (manager, enabled) => {
    setSavingManagerId(manager.id);
    setError('');
    try {
      const { data } = await api.patch(`/orders/discount-permissions/${manager.id}`, {
        accountType: manager.accountType || 'user',
        canApplyDiscount: enabled,
      });
      if (!data.success || !data.manager) {
        throw new Error(data.message || 'Manager discount permission could not be updated.');
      }
      setManagers((current) => current.map((entry) => (
        entry.id === manager.id ? data.manager : entry
      )));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSavingManagerId('');
    }
  };

  const submitModulePermissions = async (manager) => {
    const permissions = moduleDrafts[manager.id] || [];
    const confirmed = await confirmAction(`Assign ${permissions.length} selected module(s) to ${manager.name}?`, {
      title: 'Assign Manager access?',
      confirmLabel: 'Submit & assign',
    });
    if (!confirmed) return;
    setError('');
    try {
      const { data } = await api.patch(`/staff/${manager.id}/module-permissions`, { modulePermissions: permissions });
      if (!data.success) throw new Error(data.message || 'Module access could not be assigned.');
      setTeamMembers((current) => current.map((member) => (
        member.id === manager.id ? normalizeStaff(data.staff) : member
      )));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const save = async () => {
    if (
      !form.name.trim()
      || !form.employeeId.trim()
      || !form.phone.trim()
      || !form.email.trim()
      || !form.address.trim()
      || !form.joiningDate
      || !form.salary
      || !form.role
      || !form.shift
      || !form.status
    ) {
      setError('Please complete all required fields.');
      return;
    }
    if (!/^[\p{L}\p{M}][\p{L}\p{M}\s.'’\-]*$/u.test(form.name.trim())) {
      setError('Enter a valid name using letters only.');
      return;
    }
    if (!/^9[78]\d{8}$/.test(normalizedPhone(form.phone))) {
      setError('Enter a valid Nepal mobile starting with 97 or 98, with or without +977.');
      return;
    }
    const payload = {
      fullName: form.name.trim(),
      employeeId: form.employeeId.trim(),
      phone: form.phone,
      email: form.email,
      homeAddress: form.address,
      joiningDate: form.joiningDate,
      monthlySalary: Number(form.salary),
      role: roleApiValue(displayRole(form.role)),
      shift: form.shift,
      status: form.status,
    };
    setError('');
    try {
      if (editingId !== null) {
        const { data } = await api.put(`/staff/${editingId}`, payload);
        if (!data.success) throw new Error(data.message || 'Staff update failed.');
        setTeamMembers((current) => current.map((member) => (member.id === editingId ? normalizeStaff(data.staff) : member)));
      } else {
        const { data } = await api.post('/staff', payload);
        if (!data.success) throw new Error(data.message || 'Staff creation failed.');
        setTeamMembers((current) => [normalizeStaff(data.staff), ...current]);
        setCredentials({ loginId: data.staff.loginId || data.staff.phone, password: data.generatedPassword });
      }
      setForm(emptyStaff);
      setEditingId(null);
      setShowForm(false);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const edit = (member) => {
    setError('');
    setEditingId(member.id);
    setForm({
      name: member.name,
      role: member.role,
      employeeId: member.employeeId,
      phone: member.phone,
      email: member.email,
      address: member.address,
      joiningDate: member.joiningDate,
      salary: member.salary,
      shift: member.shift,
      attendance: member.attendance,
      status: member.status,
    });
    setShowForm(true);
    setExpandedId(member.id);
  };

  const remove = async (member) => {
    const confirmed = await confirmAction(`${member.name} ko staff list se delete karna hai?`, {
      title: 'Staff member delete karein?',
      confirmLabel: 'Delete',
    });
    if (!confirmed) return;
    try {
      await api.delete(`/staff/${member.id}`);
      setTeamMembers((current) => current.filter((entry) => entry.id !== member.id));
    } catch (err) { setError(errorMessage(err)); }
  };

  const filtered = useMemo(() => teamMembers.filter((member) => {
    const text = `${member.name} ${member.employeeId} ${member.phone} ${member.email} ${member.role}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (roleFilter === 'All' || member.role === roleFilter);
  }), [teamMembers, query, roleFilter]);

  const presentCount = attendanceRows.filter((row) => row.status === 'Present').length;
  const managerCount = teamMembers.filter((member) => member.role === 'Manager').length;

  return (
    <section>
      <SectionHeading
        title="Staff & access"
        description={isOwner ? 'Manage staff accounts, manager access and daily attendance.' : 'Read-only staff directory for the modules assigned to you.'}
      />
      {error && !showForm && (
        <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {isOwner && (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <SummaryTile label="Total staff" value={teamMembers.length} tone="blue" />
            <SummaryTile label="Sub-admins" value={managerCount} tone="orange" />
            <SummaryTile label={attendanceDate === todayInNepal() ? 'Present today' : `Present · ${attendanceDate}`} value={`${presentCount} / ${attendanceRows.length}`} tone="green" />
          </div>

          <div className="mb-6 rounded-2xl border border-orange-200 bg-white p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck size={22} className="shrink-0 text-orange-700" />
              <div>
                <h3 className="font-semibold text-stone-900">Manager bill-discount permission</h3>
                <p className="mt-1 text-sm text-stone-600">Choose which Manager accounts can apply a discount to an order. This applies to both staff Manager accounts and Manager user accounts.</p>
              </div>
            </div>
            {managerLoading ? (
              <p role="status" className="mt-4 text-sm text-stone-500">Loading restaurant managers...</p>
            ) : managers.length === 0 ? (
              <p className="mt-4 rounded-lg bg-stone-50 p-3 text-sm text-stone-600">No Manager accounts are registered for this restaurant.</p>
            ) : (
              <div className="mt-4 space-y-2">
                {managers.map((manager) => (
                  <label key={manager.id} className="flex items-center justify-between gap-4 rounded-xl border border-stone-100 p-3">
                    <span>
                      <span className="block text-sm font-semibold">{manager.name || manager.username}</span>
                      <span className="block text-xs text-stone-500">{manager.username}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={manager.canApplyDiscount}
                      disabled={savingManagerId === manager.id}
                      onChange={(event) => setDiscountPermission(manager, event.target.checked)}
                      aria-label={`Allow ${manager.username} to apply order discounts`}
                      className="h-5 w-5 accent-orange-600"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="mb-6 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-5">
            <div className="flex gap-3">
              <ShieldCheck size={22} className="shrink-0 text-blue-700" />
              <div>
                <h3 className="font-semibold text-stone-900">Sub-Admin module access</h3>
                <p className="mt-1 text-sm text-stone-600">Select modules for each Manager, submit, and confirm the assignment.</p>
              </div>
            </div>
            {teamMembers.filter((member) => member.role === 'Manager').length === 0 ? (
              <p className="mt-4 rounded-lg bg-white/80 p-3 text-sm text-stone-600">No Manager staff accounts found.</p>
            ) : (
              <div className="mt-4 space-y-4">
                {teamMembers.filter((member) => member.role === 'Manager').map((manager) => (
                  <div key={manager.id} className="rounded-xl border border-white/80 bg-white/80 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div><p className="font-semibold text-stone-900">{manager.name}</p><p className="text-xs text-stone-500">{manager.phone}</p></div>
                      <button type="button" onClick={() => submitModulePermissions(manager)} className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white">Submit</button>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {managerAccess.map((permission) => {
                        const selected = (moduleDrafts[manager.id] || []).includes(permission.id);
                        return (
                          <label key={permission.id} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-stone-100 bg-white p-3">
                            <span><span className="block text-sm font-semibold text-stone-900">{permission.label}</span><span className="mt-1 block text-xs text-stone-500">{permission.detail}</span></span>
                            <input type="checkbox" checked={selected} onChange={(event) => setModuleDrafts((current) => {
                              const existing = current[manager.id] || [];
                              return { ...current, [manager.id]: event.target.checked ? [...existing, permission.id] : existing.filter((id) => id !== permission.id) };
                            })} className="h-5 w-5 shrink-0 accent-orange-600" />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {isOwner && (
        <section className="mb-6 rounded-2xl border border-emerald-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-stone-900">Daily attendance</h3>
              <p className="mt-1 text-sm text-stone-500">Mark each active staff member once per Nepal calendar day. Past dates are read-only.</p>
            </div>
            <label className="text-xs font-semibold text-stone-600">Attendance date
              <input type="date" max={todayInNepal()} value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value)} className="ml-2 rounded-lg border px-3 py-2 text-sm font-normal" />
            </label>
          </div>
          {attendanceLoading ? <p role="status" className="mt-4 text-sm text-stone-500">Loading attendance...</p> : attendanceRows.length === 0 ? <p className="mt-4 rounded-lg bg-stone-50 p-4 text-sm text-stone-500">No active staff members for this date.</p> : (
            <div className="mt-4 divide-y rounded-xl border">
              {attendanceRows.map((row) => (
                <div key={row.staffId} className="flex flex-wrap items-center justify-between gap-3 px-3 py-3">
                  <div><p className="text-sm font-semibold text-stone-800">{row.fullName}</p><p className="text-xs text-stone-500">{row.employeeId} · {displayRole(row.role)} · {row.shift}</p></div>
                  <select aria-label={`Attendance for ${row.fullName}`} disabled={attendanceDate !== todayInNepal() || attendanceSaving[row.staffId]} value={row.status} onChange={(event) => updateAttendance(row.staffId, event.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm disabled:bg-stone-100">
                    <option value="">Not marked</option><option>Present</option><option>Absent</option><option>On leave</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-stone-900">Staff directory</h3>
            <p className="mt-1 text-sm text-stone-500">Manager, cashier, waiter and chef profiles.</p>
          </div>
          {isOwner && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyStaff);
                setError('');
                setShowForm(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Plus size={16} /> Add staff
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_180px]">
          <label className="relative">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, employee ID, phone or email..." className="w-full rounded-xl border border-stone-200 py-2.5 pl-10 pr-3 text-sm" />
          </label>
          <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="rounded-xl border border-stone-200 px-3 py-2.5 text-sm">
            <option>All</option>
            {roleOptions.map((role) => <option key={role}>{role}</option>)}
          </select>
        </div>

        {showForm && isOwner && (
          <div className="mt-5 rounded-2xl border border-orange-200 bg-orange-50 p-5">
            <h4 className="font-semibold text-stone-900">{editingId !== null ? 'Edit staff details' : 'Add new staff member'}</h4>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ['name', 'Full name', 'text', true],
                ['employeeId', 'Employee ID', 'text', true],
                ['phone', 'Phone number', 'tel', true],
                ['email', 'Email address', 'email', true],
                ['address', 'Home address', 'text', true],
                ['joiningDate', 'Joining date', 'date', true],
                ['salary', 'Monthly salary (Rs)', 'number', true],
              ].map(([key, label, type, required]) => (
                <label key={key} className="text-xs font-semibold text-stone-500">
                  {label}{required && <RequiredMark />}
                  <input
                    required={required}
                    type={type}
                    inputMode={key === 'phone' ? 'numeric' : undefined}
                    maxLength={key === 'phone' ? 16 : key === 'name' ? 100 : undefined}
                    placeholder={key === 'phone' ? '+977 98XXXXXXXX' : undefined}
                    value={form[key]}
                    onChange={(event) => setForm((current) => ({
                      ...current,
                      [key]: key === 'phone'
                        ? event.target.value.slice(0, 16)
                        : key === 'name'
                          ? event.target.value.replace(/[^\p{L}\p{M}\s.'’\-]/gu, '')
                          : event.target.value,
                    }))}
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-800"
                  />
                </label>
              ))}
              {[
                ['role', 'Role', roleOptions, true],
                ['shift', 'Shift', ['Morning', 'Evening', 'Night'], true],
                ['status', 'Staff status', ['Active', 'Inactive'], true],
              ].map(([key, label, options, required]) => (
                <label key={key} className="text-xs font-semibold text-stone-500">
                  {label}{required && <RequiredMark />}
                  <select required={required} value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-800">
                    {options.map((option) => <option key={option}>{option}</option>)}
                  </select>
                </label>
              ))}
            </div>
            {editingId !== null && (
              <p className="mt-3 text-xs text-stone-600">Changing the phone number will also change this staff member's login ID.</p>
            )}
            <FieldError message={error} />
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={save} className="rounded-xl bg-[#17110d] px-5 py-2.5 text-sm font-semibold text-white">{editingId !== null ? 'Update staff' : 'Add staff'}</button>
              <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm">Cancel</button>
            </div>
          </div>
        )}

        {loadingStaff && <p role="status" className="mt-5 text-sm text-stone-500">Loading staff...</p>}
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {filtered.map((member) => {
            const expanded = expandedId === member.id;
            return (
              <article key={member.id} className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#17110d] text-white"><UserRound size={20} /></span>
                    <div className="min-w-0">
                      <h4 className="truncate font-semibold text-stone-900">{member.name}</h4>
                      <p className="mt-1 text-xs text-stone-500">{member.employeeId} · {member.shift} shift</p>
                    </div>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${roleStyle[member.role]}`}>{member.role}</span>
                </div>

                <div className="mt-4 grid gap-2 text-xs text-stone-600 sm:grid-cols-2">
                  <p className="flex items-center gap-2"><Phone size={14} /> {member.phone}</p>
                  <p className="flex items-center gap-2"><Mail size={14} /> {member.email || 'No email'}</p>
                  {isOwner && <p className="flex items-center gap-2"><CalendarDays size={14} /> Joined {member.joiningDate || '—'}</p>}
                  {isOwner && <p className="flex items-center gap-2"><Briefcase size={14} /> {currency(Number(member.salary || 0))} / month</p>}
                </div>

                {expanded && (
                  <div className="mt-4 rounded-xl border border-stone-200 bg-white p-3 text-xs text-stone-600">
                    {isOwner && <p className="flex items-start gap-2"><MapPin size={14} className="mt-0.5 shrink-0" /> {member.address || 'Address not added'}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {isOwner && <span className="rounded-full bg-green-50 px-2.5 py-1 text-green-700">{attendanceRows.find((row) => row.staffId === member.id)?.status || 'Attendance not marked'}</span>}
                      <span className="rounded-full bg-stone-100 px-2.5 py-1">{member.status}</span>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-stone-200 pt-3">
                  <button type="button" onClick={() => setExpandedId(expanded ? null : member.id)} className="text-xs font-semibold text-orange-700">
                    {expanded ? 'Hide details' : 'View full details'}
                  </button>
                  {isOwner && (
                    <div className="flex gap-2">
                      <button type="button" aria-label={`Edit ${member.name}`} onClick={() => edit(member)} className="rounded-lg border border-stone-200 bg-white p-2 text-blue-700"><Pencil size={14} /></button>
                      <button type="button" onClick={async () => {
                        try {
                          const { data } = await api.post(`/staff/${member.id}/reset-password`);
                          setCredentials({ loginId: data.staff.loginId || data.staff.phone, password: data.generatedPassword });
                        } catch (err) { setError(errorMessage(err)); }
                      }} className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs font-semibold text-orange-700">Reset password</button>
                      <button type="button" onClick={async () => {
                        const status = member.status === 'Active' ? 'Inactive' : 'Active';
                        try {
                          const { data } = await api.patch(`/staff/${member.id}/status`, { status });
                          setTeamMembers((current) => current.map((entry) => (entry.id === member.id ? normalizeStaff(data.staff) : entry)));
                        } catch (err) { setError(errorMessage(err)); }
                      }} className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-xs font-semibold text-stone-700">{member.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                      <button type="button" aria-label={`Delete ${member.name}`} onClick={() => remove(member)} className="rounded-lg border border-red-200 bg-white p-2 text-red-600"><Trash2 size={14} /></button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="mt-5 rounded-xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">
            <CheckCircle2 size={24} className="mx-auto mb-2 text-stone-400" />
            No staff found for this search.
          </div>
        )}
      </div>
      {credentials && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-stone-950/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-xl font-semibold text-stone-900">Staff credentials</h3>
            <div className="mt-5 space-y-3 rounded-xl bg-stone-50 p-4 text-sm">
              <p><span className="font-semibold">Login ID:</span> {credentials.loginId}</p>
              <p><span className="font-semibold">Password:</span> {credentials.password}</p>
            </div>
            <p className="mt-4 text-sm text-red-700">This password is shown only once. Share it with the staff member.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => navigator.clipboard?.writeText(`Login ID: ${credentials.loginId}\nPassword: ${credentials.password}`)} className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold">Copy</button>
              <button type="button" onClick={() => setCredentials(null)} className="rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white">Close</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default StaffAccessModule;
