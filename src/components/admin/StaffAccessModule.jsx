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
import { DemoNotice, FieldError, RequiredMark, SectionHeading, SummaryTile } from '../shared/AdminModulePrimitives';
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

const roleOptions = ['Manager · Sub Admin', 'Cashier', 'Waiter', 'Chef'];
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

const initialTeam = [
  {
    id: 1,
    name: 'Aarav Sharma',
    role: 'Manager · Sub Admin',
    employeeId: 'KOP-001',
    phone: '+91 98111 00001',
    email: 'aarav@koppee.com',
    address: 'Rajouri Garden, New Delhi',
    joiningDate: '2024-01-15',
    salary: '42000',
    shift: 'Morning',
    attendance: 'Present',
    status: 'Active',
  },
  {
    id: 2,
    name: 'Priya Verma',
    role: 'Cashier',
    employeeId: 'KOP-002',
    phone: '+91 98111 00002',
    email: 'priya@koppee.com',
    address: 'Janakpuri, New Delhi',
    joiningDate: '2024-03-10',
    salary: '26000',
    shift: 'Morning',
    attendance: 'Present',
    status: 'Active',
  },
  {
    id: 3,
    name: 'Kabir Singh',
    role: 'Waiter',
    employeeId: 'KOP-003',
    phone: '+91 98111 00003',
    email: 'kabir@koppee.com',
    address: 'Dwarka, New Delhi',
    joiningDate: '2024-05-22',
    salary: '22000',
    shift: 'Evening',
    attendance: 'Present',
    status: 'Active',
  },
  {
    id: 4,
    name: 'Neha Kapoor',
    role: 'Chef',
    employeeId: 'KOP-004',
    phone: '+91 98111 00004',
    email: 'neha@koppee.com',
    address: 'Karol Bagh, New Delhi',
    joiningDate: '2023-11-08',
    salary: '34000',
    shift: 'Morning',
    attendance: 'On leave',
    status: 'Active',
  },
];

const roleStyle = {
  'Manager · Sub Admin': 'bg-violet-50 text-violet-700',
  Cashier: 'bg-blue-50 text-blue-700',
  Waiter: 'bg-amber-50 text-amber-700',
  Chef: 'bg-orange-50 text-orange-700',
};

const StaffAccessModule = ({ isOwner, managerPermissions, onManagerPermissionsChange }) => {
  const [teamMembers, setTeamMembers] = useState(initialTeam);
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

  const updatePermission = (permissionId, enabled) => {
    onManagerPermissionsChange((current) => ({ ...current, [permissionId]: enabled }));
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

  const save = () => {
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
      || !form.attendance
      || !form.status
    ) {
      setError('Please complete all required fields.');
      return;
    }
    const cleanForm = {
      ...form,
      employeeId: form.employeeId.trim(),
      salary: Number(form.salary),
    };
    if (editingId !== null) {
      setTeamMembers((current) => current.map((member) => (
        member.id === editingId ? { ...member, ...cleanForm } : member
      )));
    } else {
      setTeamMembers((current) => [...current, { id: Date.now(), ...cleanForm }]);
    }
    setForm(emptyStaff);
    setEditingId(null);
    setShowForm(false);
    setError('');
  };

  const edit = (member) => {
    setError('');
    setEditingId(member.id);
    setForm({ ...member });
    setShowForm(true);
    setExpandedId(member.id);
  };

  const remove = async (member) => {
    const confirmed = await confirmAction(`${member.name} ko staff list se delete karna hai?`, {
      title: 'Staff member delete karein?',
      confirmLabel: 'Delete',
    });
    if (confirmed) {
      setTeamMembers((current) => current.filter((entry) => entry.id !== member.id));
    }
  };

  const filtered = useMemo(() => teamMembers.filter((member) => {
    const text = `${member.name} ${member.employeeId} ${member.phone} ${member.email} ${member.role}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (roleFilter === 'All' || member.role === roleFilter);
  }), [teamMembers, query, roleFilter]);

  const presentCount = teamMembers.filter((member) => member.attendance === 'Present').length;
  const managerCount = teamMembers.filter((member) => member.role === 'Manager · Sub Admin').length;

  return (
    <section>
      <SectionHeading
        title="Staff & access"
        description={isOwner ? 'Control backend Manager discount access and review the separate staff demo directory.' : 'Team directory · backend role access is enforced by account permissions.'}
      />
      <DemoNotice message="Staff directory, attendance and salary entries below are legacy demo data; the backend currently has no staff-directory CRUD API. They are separate from authenticated User accounts." />
      {error && !showForm && (
        <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      {isOwner && (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <SummaryTile label="Total staff" value={teamMembers.length} tone="blue" />
            <SummaryTile label="Sub-admins" value={managerCount} tone="orange" />
            <SummaryTile label="Present today" value={`${presentCount} / ${teamMembers.length}`} tone="green" />
          </div>

          <div className="mb-6 rounded-2xl border border-orange-200 bg-white p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck size={22} className="shrink-0 text-orange-700" />
              <div>
                <h3 className="font-semibold text-stone-900">Backend order-discount permission</h3>
                <p className="mt-1 text-sm text-stone-600">Only authorized Manager accounts can apply order discounts. This permission is saved by the backend.</p>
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
                <h3 className="font-semibold text-stone-900">Demo module visibility</h3>
                <p className="mt-1 text-sm text-stone-600">These switches only change this browser's demo navigation. Backend access is controlled by account roles.</p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {managerAccess.map((permission) => (
                <label key={permission.id} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/80 bg-white/80 p-4">
                  <span>
                    <span className="block text-sm font-semibold text-stone-900">{permission.label}</span>
                    <span className="mt-1 block text-xs text-stone-500">{permission.detail}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(managerPermissions[permission.id])}
                    onChange={(event) => updatePermission(permission.id, event.target.checked)}
                    className="h-5 w-5 shrink-0 accent-orange-600"
                  />
                </label>
              ))}
            </div>
          </div>
        </>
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
                ['salary', 'Monthly salary (NPR)', 'number', true],
              ].map(([key, label, type, required]) => (
                <label key={key} className="text-xs font-semibold text-stone-500">
                  {label}{required && <RequiredMark />}
                  <input
                    required={required}
                    type={type}
                    value={form[key]}
                    onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-800"
                  />
                </label>
              ))}
              {[
                ['role', 'Role', roleOptions, true],
                ['shift', 'Shift', ['Morning', 'Evening', 'Night'], true],
                ['attendance', 'Today attendance', ['Present', 'Absent', 'On leave'], true],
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
            <FieldError message={error} />
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={save} className="rounded-xl bg-[#17110d] px-5 py-2.5 text-sm font-semibold text-white">{editingId !== null ? 'Update staff' : 'Add staff'}</button>
              <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm">Cancel</button>
            </div>
          </div>
        )}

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
                  <p className="flex items-center gap-2"><CalendarDays size={14} /> Joined {member.joiningDate || '—'}</p>
                  <p className="flex items-center gap-2"><Briefcase size={14} /> {currency(Number(member.salary || 0))} / month</p>
                </div>

                {expanded && (
                  <div className="mt-4 rounded-xl border border-stone-200 bg-white p-3 text-xs text-stone-600">
                    <p className="flex items-start gap-2"><MapPin size={14} className="mt-0.5 shrink-0" /> {member.address || 'Address not added'}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="rounded-full bg-green-50 px-2.5 py-1 text-green-700">{member.attendance}</span>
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
    </section>
  );
};

export default StaffAccessModule;
