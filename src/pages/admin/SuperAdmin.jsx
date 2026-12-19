
import { useEffect, useState } from "react";
import {
  Building2, CreditCard, LayoutDashboard, LogOut, Package,
  Plus, Search, Store, Pencil, Trash2, Eye, X,
  Link2, RefreshCw, Ban, CheckCircle2, Filter,
  ChevronLeft, ChevronRight, ToggleLeft, ToggleRight,
  Copy, Check, MessageCircle, KeyRound, EyeOff
} from "lucide-react";

import api, {
  errorMessage,
  SUPERADMIN_TOKEN_KEY,
} from "../../services/api";
import { confirmAction, promptAction } from "../../services/confirmation";
import { formatCurrency } from "../../store/PosStore";

const MENU = [
  ["Dashboard", LayoutDashboard],
  ["Restaurants", Building2],
  ["Renewal Requests", CreditCard],
  ["Plans", Package],
  ["Payments", CreditCard],
];

const PAGE_SIZE = 8;
const normalizedPhone = (value) => {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('977') && digits.length === 13) digits = digits.slice(3);
  return digits;
};

const emptyForm = {
  name: "",
  owner: "",
  phone: "",
  email: "",
  city: "",
  gst: "",
  plan: "",
  paid: true,
  mode: "",
  amount: "",
  reference: "",
};

const emptyPlanForm = {
  name: "",
  price: "",
  validity: 30,
  features: "",
  status: "active",
};

const normalizeRestaurant = (r) => ({
  id: r._id,
  code: r.code || "",
  name: r.restaurantName || "",
  owner: r.ownerName || "",
  phone: r.phone || "",
  email: r.email || "",
  city: r.city || "",
  gst: r.gst || "",
  plan: r.plan || "",
  paid: r.paymentReceived === true,
  isTrial: r.isTrial === true,
  active: r.isActive !== false,
  status: r.status || (r.isActive === false ? "Suspended" : "Active"),
  daysLeft: Number(r.daysLeft || 0),
  startDate: r.startDate,
  expiryDate: r.expiryDate,
  suspendReason: r.suspendReason || "",
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
  raw: r,
});

const getStatus = (r) =>
  r.status || (r.active === false ? "Suspended" : "Active");

const normalizePlan = (p) => ({
  id: p._id,
  name: p.name || "",
  price: Number(p.price || 0),
  validity: Number(p.validity || 0),
  features: Array.isArray(p.features) ? p.features : [],
  status: p.status || "active",
  createdAt: p.createdAt,
  updatedAt: p.updatedAt,
});

function Panel({ onLogout }) {
  const [tab, setTab] = useState("Dashboard");

  const [list, setList] = useState([]);
  const [renewalRequests, setRenewalRequests] = useState([]);
  const [plans, setPlans] = useState([]);

  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const [planForm, setPlanForm] = useState(null);
  const [editingPlanId, setEditingPlanId] = useState(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");

  const [loading, setLoading] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);

  const [saving, setSaving] = useState(false);
  const [planSaving, setPlanSaving] = useState(false);

  const [actionId, setActionId] = useState(null);
  const [planActionId, setPlanActionId] = useState(null);

  const [details, setDetails] = useState(null);
  const [credentials, setCredentials] = useState(null);
  const [copyStatus, setCopyStatus] = useState("idle");
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [renewItem, setRenewItem] = useState(null);
  const [renewForm, setRenewForm] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);
  const [deletePlanItem, setDeletePlanItem] = useState(null);

  const notify = (message, type = "success") => {
    setNotice(message);
    setNoticeType(type);
  };

  const getCredentialsText = () =>
    Object.entries(credentials?.credentials || {})
      .map(([key, value]) => `${key}: ${value}`)
      .join("\n");

  const copyCredentials = async () => {
    if (!navigator.clipboard) {
      notify(
        "Clipboard access is unavailable in this browser.",
        "error"
      );
      return;
    }

    setCopyStatus("copying");

    try {
      await navigator.clipboard.writeText(getCredentialsText());
      setCopyStatus("copied");
      notify("Login details copied.");
      window.setTimeout(() => setCopyStatus("idle"), 1800);
    } catch (err) {
      setCopyStatus("idle");
      notify(errorMessage(err), "error");
    }
  };

  const shareCredentials = () => {
    const text = getCredentialsText();

    if (!text) {
      notify("No login details available to share.", "error");
      return;
    }

    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const changePassword = async (e) => {
    e.preventDefault();

    if (passwordSaving) return;

    if (
      !passwordForm.currentPassword ||
      !passwordForm.newPassword ||
      !passwordForm.confirmPassword
    ) {
      return notify("Please fill all password fields.", "error");
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return notify("New passwords do not match.", "error");
    }

    if (passwordForm.newPassword.length < 6) {
      return notify("New password must be at least 6 characters.", "error");
    }

    setPasswordSaving(true);
    setNotice("");

    try {
      const { data } = await api.post("/superadmin/change-password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });

      if (!data.success) {
        throw new Error(data.message || "Password change failed");
      }

      setChangePasswordOpen(false);
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      notify(data.message || "Password changed successfully");
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setPasswordSaving(false);
    }
  };

  // GET ALL RESTAURANTS
  const fetchRestaurants = async (showLoader = true) => {
    if (showLoader) setLoading(true);

    try {
      const { data } = await api.get("/restaurants");

      if (!data.success || !Array.isArray(data.restaurants)) {
        throw new Error("Invalid restaurant API response");
      }

      setList(data.restaurants.map(normalizeRestaurant));
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  // GET ALL PLANS
  const fetchPlans = async (showLoader = true) => {
    if (showLoader) setPlanLoading(true);

    try {
      const { data } = await api.get("/plans");

      if (!data.success || !Array.isArray(data.plans)) {
        throw new Error("Invalid plans API response");
      }

      setPlans(data.plans.map(normalizePlan));
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      if (showLoader) setPlanLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
    fetchPlans();
    fetchRenewalRequests();
  }, []);

  const fetchRenewalRequests = async () => {
    try { const { data } = await api.get('/restaurants/renewal-requests'); setRenewalRequests(data.requests || []); } catch { setRenewalRequests([]); }
  };

  const reviewRenewalRequest = async (id) => {
    const request = renewalRequests.find((item) => item.id === id);
    if (!request) return;
    const restaurant = list.find((item) => item.id === id) || normalizeRestaurant({ _id: id, restaurantName: request.restaurantName, ownerName: request.ownerName, phone: request.phone, plan: request.plan, expiryDate: request.expiryDate, daysLeft: request.daysLeft, isActive: true });
    setRenewalRequests((items) => items.filter((item) => item.id !== id));
    setDetails(null);
    openRenew(restaurant);
  };

  const updateField = (key, value) => {
    setForm((old) => ({ ...old, [key]: value }));
  };

  const updatePlanField = (key, value) => {
    setPlanForm((old) => ({ ...old, [key]: value }));
  };

  // OPEN ADD RESTAURANT
  const openAdd = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      plan: plans.find((p) => p.status === "active")?.name || "",
    });
    setPlanForm(null);
    setNotice("");
  };

  // OPEN EDIT RESTAURANT
  const openEdit = (r) => {
    setEditingId(r.id);
    setForm({
      name: r.name,
      owner: r.owner,
      phone: r.phone,
      email: r.email,
      city: r.city,
      gst: r.gst,
      plan: r.plan,
      paid: r.paid,
      mode: "",
      amount: "",
      reference: "",
    });
    setPlanForm(null);
    setTab("Restaurants");
    setNotice("");
  };

  // ADD / UPDATE RESTAURANT
  const save = async (e) => {
    e.preventDefault();
    if (saving) return;

    if (
      !form.name.trim() ||
      !form.owner.trim() ||
      !form.phone.trim() ||
      !form.email.trim() ||
      !form.city.trim()
    ) {
      return notify("Please fill all required fields.", "error");
    }

    if (!/^9[78]\d{8}$/.test(normalizedPhone(form.phone))) {
      return notify("Enter a valid Nepal mobile starting with 97 or 98, with or without +977.", "error");
    }

    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      return notify("Enter a valid email.", "error");
    }

    if (!form.plan) {
      return notify("Please select a plan.", "error");
    }

    const amount = Number(form.amount);

    if (
      form.amount === "" ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      return notify("Enter a valid payment amount.", "error");
    }

    const details = {
      restaurantName: form.name.trim(),
      ownerName: form.owner.trim(),
      phone: form.phone.trim(),
      email: form.email.trim().toLowerCase(),
      city: form.city.trim(),
      gst: form.gst.trim(),
    };

    const payload = {
      ...details,
      plan: form.plan,
      paymentReceived: form.paid === true,
      mode: form.mode,
      amount,
      reference: (form.reference || "").trim(),
    };

    setSaving(true);
    setNotice("");

    try {
      const response = editingId
        ? await api.put(`/restaurants/${editingId}`, payload)
        : await api.post("/restaurants", payload);

      if (!response.data.success) {
        throw new Error(response.data.message || "Request failed");
      }

      await fetchRestaurants(false);

      if (!editingId) {
        setCopyStatus("idle");
        setCredentials(response.data);
        notify(`${response.data.message} Copy the login details now.`);
      } else {
        notify(
          response.data.message ||
            "Restaurant updated successfully"
        );
      }

      setForm(null);
      setEditingId(null);
      setPage(1);
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  // OPEN ADD PLAN
  const openAddPlan = () => {
    setEditingPlanId(null);
    setPlanForm({ ...emptyPlanForm });
    setForm(null);
    setNotice("");
  };

  // OPEN EDIT PLAN
  const openEditPlan = (p) => {
    setEditingPlanId(p.id);
    setPlanForm({
      name: p.name,
      price: String(p.price),
      validity: String(p.validity),
      features: p.features.join(", "),
      status: p.status,
    });
    setForm(null);
    setNotice("");
  };

  // ADD / UPDATE PLAN
  const savePlan = async (e) => {
    e.preventDefault();

    if (planSaving) return;

    const name = planForm.name.trim();

    if (!name) {
      return notify("Please enter plan name.", "error");
    }

    const numericFields = [
      ["price", "Price"],
      ["validity", "Validity"],
    ];

    for (const [key, label] of numericFields) {
      const value = Number(planForm[key]);

      if (
        planForm[key] === "" ||
        !Number.isFinite(value) ||
        value < 0
      ) {
        return notify(`${label} must be a valid non-negative number.`, "error");
      }
    }

    if (Number(planForm.validity) < 1) {
      return notify("Validity must be at least 1 day.", "error");
    }

    const payload = {
      name,
      price: Number(planForm.price),
      validity: Number(planForm.validity),
      features: planForm.features
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      status: planForm.status,
    };

    setPlanSaving(true);
    setNotice("");

    try {
      let response;

      if (editingPlanId) {
        response = await api.put(
          `/plans/${editingPlanId}`,
          payload
        );
      } else {
        response = await api.post("/plans", payload);
      }

      if (!response.data.success) {
        throw new Error(response.data.message || "Plan save failed");
      }

      await fetchPlans(false);

      notify(
        response.data.message ||
          (editingPlanId
            ? "Plan updated successfully"
            : "Plan created successfully")
      );

      setPlanForm(null);
      setEditingPlanId(null);
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setPlanSaving(false);
    }
  };

  // ACTIVATE / DEACTIVATE PLAN
  const togglePlan = async (p) => {
    const nextStatus = p.status === "active" ? "inactive" : "active";

    const confirmed = await confirmAction(
      `${nextStatus === "active" ? "Activate" : "Deactivate"} ${p.name}?`,
      {
        title: nextStatus === "active" ? "Activate plan?" : "Deactivate plan?",
        confirmLabel: nextStatus === "active" ? "Activate" : "Deactivate",
      }
    );

    if (!confirmed) return;

    setPlanActionId(p.id);

    try {
      const payload = {
        name: p.name,
        price: p.price,
        validity: p.validity,
        features: p.features,
        status: nextStatus,
      };

      const { data } = await api.put(`/plans/${p.id}`, payload);

      if (!data.success) {
        throw new Error(data.message || "Plan status update failed");
      }

      await fetchPlans(false);
      notify(data.message || "Plan status updated successfully");
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setPlanActionId(null);
    }
  };

  // DELETE PLAN
  const removePlan = async () => {
    if (!deletePlanItem || planActionId) return;

    setPlanActionId(deletePlanItem.id);

    try {
      const { data } = await api.delete(
        `/plans/${deletePlanItem.id}`
      );

      if (!data.success) {
        throw new Error(data.message || "Plan delete failed");
      }

      setPlans((old) =>
        old.filter((p) => p.id !== deletePlanItem.id)
      );

      setDeletePlanItem(null);
      notify(data.message || "Plan deleted successfully");
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setPlanActionId(null);
    }
  };

  // GET SINGLE RESTAURANT
  const viewDetails = async (r) => {
    setActionId(r.id);

    try {
      const { data } = await api.get(`/restaurants/${r.id}`);

      if (!data.success || !data.restaurant) {
        throw new Error("Restaurant details not found");
      }

      setDetails({
        ...normalizeRestaurant(data.restaurant),
        payments: Array.isArray(data.payments) ? data.payments : [],
      });
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setActionId(null);
    }
  };

  // ACTIVATE / SUSPEND RESTAURANT
  const toggle = async (r) => {
    const next = r.active === false;

    const confirmed = await confirmAction(
      `${next ? "Activate" : "Suspend"} ${r.name}?`,
      {
        title: next ? "Activate restaurant?" : "Suspend restaurant?",
        confirmLabel: next ? "Activate" : "Suspend",
      }
    );

    if (!confirmed) return;

    let reason = "";

    if (!next) {
      reason = await promptAction(
        `Reason for suspending ${r.name}?`,
        {
          title: "Suspension reason",
          inputLabel: "Reason",
          confirmLabel: "Suspend",
          placeholder: "Enter a reason",
        }
      );

      if (reason === null) return;
      reason = reason.trim();

      if (!reason) {
        return notify("Please enter a suspension reason.", "error");
      }
    }

    setActionId(r.id);
    setNotice("");

    try {
      const { data } = await api.patch(
        `/restaurants/${r.id}/status`,
        next
          ? { isActive: true }
          : { isActive: false, reason }
      );

      if (!data.success) {
        throw new Error(data.message || "Status update failed");
      }

      const updated = normalizeRestaurant(data.restaurant);

      setList((old) =>
        old.map((x) => x.id === r.id ? updated : x)
      );

      if (details?.id === r.id) {
        setDetails((old) => ({
          ...updated,
          payments: old?.payments || [],
        }));
      }

      notify(data.message || "Restaurant status updated");
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setActionId(null);
    }
  };

  const openRenew = (r) => {
    const plan = plans.find(
      (item) => item.name.toLowerCase() === r.plan.toLowerCase()
    );

    setRenewItem(r);
    setRenewForm({
      plan: r.plan,
      days: "30",
      amount: plan ? String(plan.price) : "",
      mode: "",
      reference: "",
      note: "",
    });
  };

  const renewRestaurant = async (e) => {
    e.preventDefault();

    if (!renewItem || actionId) return;

    const days = Number(renewForm.days);
    const amount = Number(renewForm.amount);

    if (
      !renewForm.plan.trim() ||
      !Number.isFinite(days) ||
      days < 1 ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      return notify(
        "Enter a valid plan, days, and payment amount.",
        "error"
      );
    }

    setActionId(renewItem.id);
    setNotice("");

    try {
      const { data } = await api.post(
        `/restaurants/${renewItem.id}/renew`,
        {
          plan: renewForm.plan.trim(),
          days,
          amount,
          mode: renewForm.mode.trim(),
          reference: renewForm.reference.trim(),
          note: renewForm.note.trim(),
        }
      );

      if (!data.success || !data.restaurant) {
        throw new Error(data.message || "Renewal failed");
      }

      const updated = normalizeRestaurant(data.restaurant);

      setList((old) =>
        old.map((r) => r.id === renewItem.id ? updated : r)
      );

      if (details?.id === renewItem.id) {
        setDetails((old) => ({
          ...updated,
          payments: [
            ...(old?.payments || []),
            data.payment,
          ].filter(Boolean),
        }));
      }

      setRenewItem(null);
      setRenewForm(null);
      fetchRenewalRequests();
      notify(data.message || "Restaurant renewed successfully");
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setActionId(null);
    }
  };

  // DELETE RESTAURANT
  const removeRestaurant = async () => {
    if (!deleteItem || actionId) return;

    setActionId(deleteItem.id);

    try {
      const { data } = await api.delete(
        `/restaurants/${deleteItem.id}`
      );

      if (!data.success) {
        throw new Error(data.message || "Delete failed");
      }

      setList((old) =>
        old.filter((r) => r.id !== deleteItem.id)
      );

      if (details?.id === deleteItem.id) setDetails(null);

      setDeleteItem(null);
      notify(data.message || "Restaurant deleted successfully");
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setActionId(null);
    }
  };

  // INVITATION
  const invite = async (r) => {
    const confirmed = await confirmAction(
      `Generate a NEW temporary password and login link for ${r.name}? The old password stops working.`,
      {
        title: "Generate new login details?",
        confirmLabel: "Generate",
      }
    );

    if (!confirmed) return;

    setActionId(r.id);

    try {
      const { data } = await api.post(
        `/restaurants/${r.id}/reset-password`
      );
      setCopyStatus("idle");
      setCredentials(data);
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setActionId(null);
    }
  };

  const count = (status) =>
    list.filter((r) => getStatus(r) === status).length;

  const q = search.trim().toLowerCase();

  const shown = list.filter((r) => {
    const matchesSearch =
      !q ||
      [
        r.name, r.owner, r.phone, r.email,
        r.city, r.id, r.plan
      ].some((v) =>
        String(v || "").toLowerCase().includes(q)
      );

    const matchesStatus =
      filter === "All" || getStatus(r) === filter;

    return matchesSearch && matchesStatus;
  });

  const sorted = [...shown].sort((a, b) => {
    if (sort === "name") {
      return a.name.localeCompare(b.name);
    }

    const aDate = new Date(a.createdAt || 0).getTime();
    const bDate = new Date(b.createdAt || 0).getTime();

    return sort === "oldest"
      ? aDate - bDate
      : bDate - aDate;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(sorted.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const pageRows = sorted.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const getPlanPrice = (planName) => {
    const found = plans.find(
      (p) => p.name.toLowerCase() === String(planName || "").toLowerCase()
    );

    return found ? found.price : 0;
  };

  const table = (rows) => (
    <div className="sa-cards">
      {rows.map((r) => (
        <article key={r.id}>
          <div className="sa-card-top">
            <i className="sa-avatar">
              {r.name.slice(0, 2).toUpperCase()}
            </i>

            <span className={"sa-tag " + getStatus(r)}>
              {getStatus(r)}
            </span>
          </div>

          <h3>{r.name}</h3>

          <small>{r.id} · {r.city || "City not added"}</small>

          <p>
            <b>Owner:</b> {r.owner}
            <br />
            <b>Phone:</b> {r.phone}
            <br />
            <b>Email:</b> {r.email}
            <br />
            <b>Plan:</b> {r.plan || "Not selected"}
            <br />
            <b>Payment:</b> {r.paid ? "Received" : "Pending"}
            <br />
            <b>Created:</b>{" "}
            {r.createdAt
              ? new Date(r.createdAt).toLocaleDateString()
              : "—"}
          </p>

          <div className="sa-actions">
            <button
              title="View details"
              disabled={actionId === r.id}
              onClick={() => viewDetails(r)}
            >
              <Eye size={15} /> View
            </button>

            <button onClick={() => openEdit(r)}>
              <Pencil size={15} /> Edit
            </button>

            <button
              disabled={actionId === r.id}
              onClick={() => invite(r)}
            >
              <Link2 size={15} /> Invite
            </button>

            <button
              disabled={actionId === r.id}
              onClick={() => toggle(r)}
            >
              {r.active === false
                ? <CheckCircle2 size={15} />
                : <Ban size={15} />}
              {r.active === false ? "Activate" : "Suspend"}
            </button>

            <button
              className="sa-delete"
              onClick={() => setDeleteItem(r)}
            >
              <Trash2 size={15} /> Delete
            </button>
          </div>
        </article>
      ))}

      {!rows.length && (
        <div className="sa-empty">
          <Building2 size={32} />
          <b>No restaurants found.</b>
          <span>Search ya filter change karke dekhein.</span>
        </div>
      )}
    </div>
  );

  return (
    <div className="sa">
      <style>{css}</style>

      <nav>
        <strong>
          <Store size={22} />
          <span>ServeDesk</span>
        </strong>

        {MENU.map(([name, Icon]) => (
          <button
            key={name}
            className={tab === name ? "on" : ""}
            onClick={() => {
              setTab(name);
              setForm(null);
              setPlanForm(null);
              setNotice("");

              if (name === "Plans") fetchPlans();
              if (name === "Restaurants") fetchRestaurants();
              if (name === "Renewal Requests") fetchRenewalRequests();
            }}
          >
            <Icon size={18} /> {name}
          </button>
        ))}

        <div className="sa-profile">
          <i>SA</i>
          <b>Super Admin</b>
          <button onClick={() => setChangePasswordOpen(true)}>
            <KeyRound size={16} /> Change password
          </button>
          <button onClick={onLogout}>
            <LogOut size={16} /> Log out
          </button>
        </div>
      </nav>

      <main>
        <div className="sa-top">
          <span>Home &rsaquo; {tab}</span>

          <label className="sa-find">
            <Search size={16} />
            <input
              aria-label="Search restaurants"
              placeholder="Search restaurants"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setTab("Restaurants");
                setPage(1);
              }}
            />
          </label>
        </div>

        <header>
          <div>
            <h1>
              {form
                ? editingId ? "Edit Restaurant" : "Add Restaurant"
                : planForm
                  ? editingPlanId ? "Edit Plan" : "Add New Plan"
                  : tab}
            </h1>

            <small>
              {tab === "Restaurants"
                ? `${sorted.length} restaurant(s) found`
                : tab === "Plans"
                  ? `${plans.length} plan(s) available`
                  : "Super Admin workspace"}
            </small>
          </div>

          {tab === "Restaurants" && !planForm && (
            <button className="sa-primary" onClick={openAdd}>
              <Plus size={16} /> Add restaurant
            </button>
          )}

          {tab === "Plans" && !form && !planForm && (
            <button className="sa-primary" onClick={openAddPlan}>
              <Plus size={16} /> Add new plan
            </button>
          )}
        </header>

        {notice && (
          <div className={`sa-notice ${noticeType}`} role="status">
            <span>{notice}</span>
            <button onClick={() => setNotice("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {loading && (
          <div className="sa-notice">
            Fetching restaurants from server...
          </div>
        )}

        {tab === "Plans" && planLoading && (
          <div className="sa-notice">
            Fetching plans from server...
          </div>
        )}

        <div className="sa-actions">
          <button
            disabled={loading || planLoading}
            onClick={() => {
              if (tab === "Plans") fetchPlans();
              else fetchRestaurants();
            }}
          >
            <RefreshCw size={15} /> Refresh data
          </button>
        </div>

        {/* RESTAURANT FORM */}
        {form && (
          <form className="sa-form" onSubmit={save}>
            <div className="sa-form-heading">
              <div>
                <h2>
                  {editingId
                    ? "Update restaurant details"
                    : "New restaurant details"}
                </h2>
                <small>Enter restaurant and owner information.</small>
              </div>

              <button type="button" onClick={() => setForm(null)}>
                <X size={18} />
              </button>
            </div>

            {[
              ["name", "Restaurant name"],
              ["owner", "Owner name"],
              ["phone", "Phone"],
              ["email", "Email"],
              ["city", "City"],
              ["gst", "VAT / business tax ID (optional)"],
            ].map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  value={form[key]}
                  type={
                    key === "email" ? "email"
                    : key === "phone" ? "tel" : "text"
                  }
                  maxLength={key === "phone" ? 16 : 100}
                  placeholder={key === "phone" ? "+977 98XXXXXXXX" : undefined}
                  required={key !== "gst"}
                  onChange={(e) =>
                    updateField(key, e.target.value)
                  }
                />
              </label>
            ))}

            <label>
              Plan
              <select
                value={form.plan}
                required
                onChange={(e) =>
                  updateField("plan", e.target.value)
                }
              >
                <option value="">Select a plan</option>

                {plans
                  .filter((p) =>
                    p.status === "active" || p.name === form.plan
                  )
                  .map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name} — {formatCurrency(p.price)} / {p.validity} days
                    </option>
                  ))}
              </select>

              {!plans.some((p) => p.status === "active") && (
                <small className="sa-warning-text">
                  No active plans available. Please add or activate a plan.
                </small>
              )}
            </label>

            <label className="sa-check">
              <input
                type="checkbox"
                checked={form.paid}
                onChange={(e) =>
                  updateField("paid", e.target.checked)
                }
              />
              Payment received
            </label>

            <label>
              Payment mode
              <select
                value={form.mode}
                required
                onChange={(e) =>
                  updateField("mode", e.target.value)
                }
              >
                <option value="">Select payment mode</option>
                <option value="Cash">Cash</option>
                <option value="Online">Online</option>
                <option value="Bank">Bank</option>
              </select>
            </label>

            <label>
              Payment amount
              <input
                type="number"
                min="0"
                value={form.amount}
                required
                onChange={(e) =>
                  updateField("amount", e.target.value)
                }
              />
            </label>

            <label>
              Payment reference (optional)
              <input
                value={form.reference}
                onChange={(e) =>
                  updateField("reference", e.target.value)
                }
              />
            </label>

            <div className="sa-actions sa-form-actions">
              <button
                className="sa-primary"
                type="submit"
                disabled={saving || !plans.some((p) => p.name === form.plan)}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update restaurant"
                    : "Save restaurant"}
              </button>

              <button
                type="button"
                onClick={() => setForm(null)}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* PLAN FORM */}
        {planForm && (
          <form className="sa-form sa-plan-form" onSubmit={savePlan}>
            <div className="sa-form-heading">
              <div>
                <h2>
                  {editingPlanId ? "Update plan details" : "Create new plan"}
                </h2>
                <small>
                  Set plan price, validity and usage limits.
                </small>
              </div>

              <button type="button" onClick={() => setPlanForm(null)}>
                <X size={18} />
              </button>
            </div>

            <label>
              Plan name *
              <input
                value={planForm.name}
                placeholder="Example: Monthly"
                required
                onChange={(e) =>
                  updatePlanField("name", e.target.value)
                }
              />
            </label>

            <label>
              Price (Rs) *
              <input
                type="number"
                min="0"
                step="0.01"
                value={planForm.price}
                required
                onChange={(e) =>
                  updatePlanField("price", e.target.value)
                }
              />
            </label>

            <label>
              Validity (Days) *
              <input
                type="number"
                min="1"
                value={planForm.validity}
                required
                onChange={(e) =>
                  updatePlanField("validity", e.target.value)
                }
              />
            </label>

            <label className="sa-full">
              Features
              <textarea
                rows="3"
                value={planForm.features}
                placeholder="Billing, Inventory, Reports"
                onChange={(e) =>
                  updatePlanField("features", e.target.value)
                }
              />
              <small>Features ko comma se separate karein.</small>
            </label>

            <label>
              Plan status
              <select
                value={planForm.status}
                onChange={(e) =>
                  updatePlanField("status", e.target.value)
                }
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>

            <div className="sa-actions sa-form-actions">
              <button
                className="sa-primary"
                type="submit"
                disabled={planSaving}
              >
                {planSaving
                  ? "Saving..."
                  : editingPlanId
                    ? "Update plan"
                    : "Create plan"}
              </button>

              <button
                type="button"
                onClick={() => setPlanForm(null)}
                disabled={planSaving}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* DASHBOARD */}
        {!form && !planForm && tab === "Dashboard" && (
          <>
            <div className="sa-stats">
              {[
                ["Total Restaurants", list.length],
                ["Active", count("Active")],
                ["Suspended", count("Suspended")],
                ["Payment Received", list.filter((r) => r.paid).length],
                ["Payment Pending", list.filter((r) => !r.paid).length],
                ["Total Plans", plans.length],
                ["Active Plans", plans.filter((p) => p.status === "active").length],
              ].map(([label, n]) => (
                <div key={label}>
                  <span>{label}</span>
                  <b>{n}</b>
                </div>
              ))}
            </div>

            <div className="sa-section-heading">
              <div>
                <h2>Suspended restaurants</h2>
                <small>Restaurants currently suspended.</small>
              </div>

              <button onClick={() => {
                setTab("Restaurants");
                setFilter("Suspended");
              }}>
                View all
              </button>
            </div>

            {table(list.filter((r) => !r.active))}

            <div className="sa-section-heading">
              <div>
                <h2>Recently added</h2>
                <small>Latest restaurant registrations.</small>
              </div>
            </div>

            {table(
              [...list]
                .sort((a, b) =>
                  new Date(b.createdAt || 0) -
                  new Date(a.createdAt || 0)
                )
                .slice(0, 4)
            )}
          </>
        )}

        {/* RESTAURANTS */}
        {!form && !planForm && tab === "Restaurants" && (
          <>
            <div className="sa-toolbar">
              <label>
                <Filter size={16} /> Status
                <select
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  {["All", "Active", "Suspended"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>

              <label>
                Sort
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="name">Name A-Z</option>
                </select>
              </label>
            </div>

            {table(pageRows)}

            <div className="sa-pagination">
              <span>
                Showing {sorted.length
                  ? (currentPage - 1) * PAGE_SIZE + 1
                  : 0}
                {" - "}
                {Math.min(currentPage * PAGE_SIZE, sorted.length)}
                {" of "}{sorted.length}
              </span>

              <div>
                <button
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={17} />
                </button>

                <b>{currentPage} / {totalPages}</b>

                <button
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </>
        )}

        {/* PLANS MANAGEMENT */}
        {!form && !planForm && tab === "Plans" && (
          <>
            <div className="sa-plan-summary">
              <div>
                <span>Total Plans</span>
                <b>{plans.length}</b>
              </div>
              <div>
                <span>Active Plans</span>
                <b>{plans.filter((p) => p.status === "active").length}</b>
              </div>
              <div>
                <span>Inactive Plans</span>
                <b>{plans.filter((p) => p.status !== "active").length}</b>
              </div>
            </div>

            <div className="sa-plan-grid">
              {plans.map((p) => (
                <article className="sa-plan-card" key={p.id}>
                  <div className="sa-plan-top">
                    <div className="sa-plan-icon">
                      <Package size={24} />
                    </div>

                    <span className={
                      "sa-plan-status " +
                      (p.status === "active" ? "active" : "inactive")
                    }>
                      {p.status}
                    </span>
                  </div>

                  <h2>{p.name}</h2>

                  <div className="sa-plan-price">
                    {formatCurrency(p.price)}
                    <small> / {p.validity} days</small>
                  </div>

                  <div className="sa-plan-features">
                    <b>Included features</b>

                    {p.features.length ? (
                      p.features.map((feature, index) => (
                        <span key={index}>
                          <CheckCircle2 size={14} />
                          {feature}
                        </span>
                      ))
                    ) : (
                      <small>No features added.</small>
                    )}
                  </div>

                  <div className="sa-plan-actions">
                    <button onClick={() => openEditPlan(p)}>
                      <Pencil size={15} /> Edit
                    </button>

                    <button
                      disabled={planActionId === p.id}
                      onClick={() => togglePlan(p)}
                    >
                      {p.status === "active"
                        ? <ToggleRight size={16} />
                        : <ToggleLeft size={16} />}
                      {p.status === "active" ? "Deactivate" : "Activate"}
                    </button>

                    <button
                      className="sa-delete"
                      disabled={planActionId === p.id}
                      onClick={() => setDeletePlanItem(p)}
                    >
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                </article>
              ))}

              {!plans.length && (
                <div className="sa-empty">
                  <Package size={32} />
                  <b>No plans found.</b>
                  <span>Create your first plan to get started.</span>
                  <button className="sa-primary" onClick={openAddPlan}>
                    <Plus size={15} /> Add New Plan
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* PAYMENTS */}
        {!form && !planForm && tab === "Renewal Requests" && (
          <div className="sa-scroll"><table><thead><tr><th>Restaurant</th><th>Owner</th><th>Phone</th><th>Plan / expiry</th><th>Request</th></tr></thead><tbody>{renewalRequests.map((request) => <tr key={request.id}><td>{request.restaurantName}</td><td>{request.ownerName}</td><td>{request.phone}</td><td>{request.plan} · {request.daysLeft} day(s) left</td><td><button className="sa-primary" onClick={() => reviewRenewalRequest(request.id)}>Review & record payment</button></td></tr>)}{renewalRequests.length === 0 && <tr><td colSpan="5">No pending renewal requests.</td></tr>}</tbody></table><small>Recording renewal payment creates the invoice and extends access using the current renewal workflow.</small></div>
        )}

        {!form && !planForm && tab === "Payments" && (
          <div className="sa-scroll">
            <table>
              <thead>
                <tr>
                  <th>Restaurant</th>
                  <th>Plan</th>
                  <th>Plan Price</th>
                  <th>Payment Status</th>
                </tr>
              </thead>

              <tbody>
                {list.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>{r.plan || "—"}</td>
                    <td>{formatCurrency(getPlanPrice(r.plan))}</td>
                    <td>
                      <span className={
                        "sa-payment-status " +
                        (r.paid ? "received" : "pending")
                      }>
                        {r.paid ? "Received" : "Pending"}
                      </span>
                    </td>
                  </tr>
                ))}

                {!list.length && (
                  <tr>
                    <td colSpan="4">No restaurants found.</td>
                  </tr>
                )}
              </tbody>
            </table>

            <small>
              Payment status is from the restaurant record.
              Actual transaction history requires a separate payments API.
            </small>
          </div>
        )}
      </main>

      {/* RESTAURANT DETAILS */}
      {details && (
        <div className="sa-overlay" onMouseDown={(e) => {
          if (e.target === e.currentTarget) setDetails(null);
        }}>
          <section className="sa-modal">
            <div className="sa-modal-head">
              <div>
                <h2>Restaurant details</h2>
                <small>{details.id}</small>
              </div>

              <button onClick={() => setDetails(null)}>
                <X size={19} />
              </button>
            </div>

            <div className="sa-detail-title">
              <i className="sa-avatar">
                {details.name.slice(0, 2).toUpperCase()}
              </i>

              <div>
                <h3>{details.name}</h3>
                <span className={"sa-tag " + getStatus(details)}>
                  {getStatus(details)}
                </span>
              </div>
            </div>

            <div className="sa-detail-grid">
              {[
                ["Owner", details.owner],
                ["Phone", details.phone],
                ["Email", details.email],
                ["City", details.city],
                ["VAT / business tax ID", details.gst || "—"],
                ["Plan", details.plan],
                ["Payment", details.paid ? "Received" : "Pending"],
                ["Code", details.code || "—"],
                ["Expiry", details.expiryDate
                  ? new Date(details.expiryDate).toLocaleString()
                  : "—"],
                ["Days left", String(details.daysLeft)],
                ["Created", details.createdAt
                  ? new Date(details.createdAt).toLocaleString()
                  : "—"],
                ["Updated", details.updatedAt
                  ? new Date(details.updatedAt).toLocaleString()
                  : "—"],
              ].map(([label, value]) => (
                <div key={label}>
                  <small>{label}</small>
                  <b>{value || "—"}</b>
                </div>
              ))}
            </div>

            {!!details.payments?.length && (
              <div className="sa-detail-grid">
                {details.payments.map((payment) => (
                  <div key={payment._id}>
                    <small>{payment.invoiceNo || "Payment"}</small>
                    <b>
                      {formatCurrency(payment.total)} · {payment.mode || "—"}
                      {payment.reference ? ` · ${payment.reference}` : ""}
                    </b>
                  </div>
                ))}
              </div>
            )}

            <div className="sa-actions">
              <button onClick={() => {
                setDetails(null);
                openEdit(details);
              }}>
                <Pencil size={15} /> Edit
              </button>

              <button onClick={() => toggle(details)}>
                {details.active
                  ? <Ban size={15} />
                  : <CheckCircle2 size={15} />}
                {details.active ? "Suspend" : "Activate"}
              </button>

              <button onClick={() => openRenew(details)}>
                <CreditCard size={15} /> Renew
              </button>
            </div>
          </section>
        </div>
      )}

      {/* RENEW RESTAURANT */}
      {renewItem && renewForm && (
        <div className="sa-overlay">
          <form
            className="sa-modal"
            onSubmit={renewRestaurant}
          >
            <div className="sa-modal-head">
              <div>
                <h2>Renew {renewItem.name}</h2>
                <small>
                  Current expiry:{" "}
                  {renewItem.expiryDate
                    ? new Date(renewItem.expiryDate).toLocaleString()
                    : "—"}
                </small>
              </div>

              <button
                type="button"
                onClick={() => {
                  setRenewItem(null);
                  setRenewForm(null);
                }}
              >
                <X size={19} />
              </button>
            </div>

            <div className="sa-form">
              <label>
                Plan
                <input
                  value={renewForm.plan}
                  required
                  onChange={(e) =>
                    setRenewForm((old) => ({
                      ...old,
                      plan: e.target.value,
                    }))
                  }
                />
              </label>

              <label>
                Days
                <input
                  type="number"
                  min="1"
                  value={renewForm.days}
                  required
                  onChange={(e) =>
                    setRenewForm((old) => ({
                      ...old,
                      days: e.target.value,
                    }))
                  }
                />
              </label>

              <label>
                Amount
                <input
                  type="number"
                  min="0"
                  value={renewForm.amount}
                  required
                  onChange={(e) =>
                    setRenewForm((old) => ({
                      ...old,
                      amount: e.target.value,
                    }))
                  }
                />
              </label>

              <label>
                Payment mode
                <select
                  value={renewForm.mode}
                  required
                  onChange={(e) =>
                    setRenewForm((old) => ({
                      ...old,
                      mode: e.target.value,
                    }))
                  }
                >
                  <option value="">Select payment mode</option>
                  <option value="Cash">Cash</option>
                  <option value="Online">Online</option>
                  <option value="Bank">Bank</option>
                </select>
              </label>

              <label>
                Reference
                <input
                  value={renewForm.reference}
                  onChange={(e) =>
                    setRenewForm((old) => ({
                      ...old,
                      reference: e.target.value,
                    }))
                  }
                />
              </label>

              <label className="sa-full">
                Note
                <textarea
                  rows="3"
                  value={renewForm.note}
                  onChange={(e) =>
                    setRenewForm((old) => ({
                      ...old,
                      note: e.target.value,
                    }))
                  }
                />
              </label>
            </div>

            <div className="sa-actions">
              <button
                className="sa-primary"
                type="submit"
                disabled={actionId === renewItem.id}
              >
                {actionId === renewItem.id
                  ? "Renewing..."
                  : "Renew restaurant"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setRenewItem(null);
                  setRenewForm(null);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* LOGIN CREDENTIALS */}
      {credentials && (
        <div className="sa-overlay">
          <section className="sa-modal">
            <div className="sa-modal-head">
              <div>
                <h2>Login details</h2>
                <small>
                  {credentials.restaurant?.restaurantName ||
                    credentials.restaurant?.name ||
                    credentials.message ||
                    "Copy these details now."}
                </small>
              </div>

              <button onClick={() => setCredentials(null)}>
                <X size={19} />
              </button>
            </div>

            <div className="sa-detail-grid">
              {credentials.credentials &&
                typeof credentials.credentials === "object" &&
                Object.entries(credentials.credentials).map(
                  ([key, value]) => (
                    <div key={key}>
                      <small>{key}</small>
                      <b>{String(value || "—")}</b>
                    </div>
                  )
                )}
            </div>

            <div className="sa-actions">
              <button
                className={`sa-primary sa-copy-${copyStatus}`}
                disabled={copyStatus === "copying"}
                onClick={copyCredentials}
              >
                {copyStatus === "copied"
                  ? <Check size={16} />
                  : <Copy size={16} />}
                {copyStatus === "copying"
                  ? "Copying..."
                  : copyStatus === "copied"
                    ? "Copied!"
                    : "Copy login details"}
              </button>

              <button
                className="sa-whatsapp"
                onClick={shareCredentials}
              >
                <MessageCircle size={16} /> Share on WhatsApp
              </button>

              <button onClick={() => setCredentials(null)}>
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {/* CHANGE SUPERADMIN PASSWORD */}
      {changePasswordOpen && (
        <div className="sa-overlay">
          <form
            className="sa-modal"
            onSubmit={changePassword}
          >
            <div className="sa-modal-head">
              <div>
                <h2>Change password</h2>
                <small>Use your current password to set a new one.</small>
              </div>

              <button
                type="button"
                onClick={() => setChangePasswordOpen(false)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="sa-form">
              {[
                ["currentPassword", "Current password"],
                ["newPassword", "New password"],
                ["confirmPassword", "Confirm new password"],
              ].map(([key, label]) => (
                <label key={key} className="sa-full sa-password-field">
                  {label}
                  <span>
                    <input
                      type={
                        visiblePasswords[key] ? "text" : "password"
                      }
                      value={passwordForm[key]}
                      autoComplete={
                        key === "currentPassword"
                          ? "current-password"
                          : "new-password"
                      }
                      required
                      onChange={(e) =>
                        setPasswordForm((old) => ({
                          ...old,
                          [key]: e.target.value,
                        }))
                      }
                    />
                    <button
                      type="button"
                      aria-label={
                        visiblePasswords[key]
                          ? `Hide ${label.toLowerCase()}`
                          : `Show ${label.toLowerCase()}`
                      }
                      onClick={() =>
                        setVisiblePasswords((old) => ({
                          ...old,
                          [key]: !old[key],
                        }))
                      }
                    >
                      {visiblePasswords[key]
                        ? <EyeOff size={18} />
                        : <Eye size={18} />}
                    </button>
                  </span>
                </label>
              ))}
            </div>

            <div className="sa-actions">
              <button
                className="sa-primary"
                type="submit"
                disabled={passwordSaving}
              >
                {passwordSaving
                  ? "Changing..."
                  : "Change password"}
              </button>

              <button
                type="button"
                disabled={passwordSaving}
                onClick={() => setChangePasswordOpen(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DELETE RESTAURANT CONFIRMATION */}
      {deleteItem && (
        <div className="sa-overlay">
          <section className="sa-modal sa-confirm">
            <div className="sa-modal-head">
              <div>
                <h2>Delete restaurant?</h2>
                <small>This will permanently remove the database record.</small>
              </div>

              <button onClick={() => setDeleteItem(null)}>
                <X size={19} />
              </button>
            </div>

            <p>
              Are you sure you want to delete <b>{deleteItem.name}</b>?
            </p>

            <div className="sa-actions">
              <button onClick={() => setDeleteItem(null)}>
                Cancel
              </button>

              <button
                className="sa-delete"
                disabled={actionId === deleteItem.id}
                onClick={removeRestaurant}
              >
                <Trash2 size={16} />
                {actionId === deleteItem.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* DELETE PLAN CONFIRMATION */}
      {deletePlanItem && (
        <div className="sa-overlay">
          <section className="sa-modal sa-confirm">
            <div className="sa-modal-head">
              <div>
                <h2>Delete plan?</h2>
                <small>This action cannot be undone.</small>
              </div>

              <button onClick={() => setDeletePlanItem(null)}>
                <X size={19} />
              </button>
            </div>

            <p>
              Are you sure you want to delete plan{" "}
              <b>{deletePlanItem.name}</b>?
            </p>

            <div className="sa-actions">
              <button onClick={() => setDeletePlanItem(null)}>
                Cancel
              </button>

              <button
                className="sa-delete"
                disabled={planActionId === deletePlanItem.id}
                onClick={removePlan}
              >
                <Trash2 size={16} />
                {planActionId === deletePlanItem.id
                  ? "Deleting..."
                  : "Delete Plan"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default function SuperAdmin() {
  const [signedIn, setSignedIn] = useState(false);
  const [checking, setChecking] = useState(
    !!localStorage.getItem(SUPERADMIN_TOKEN_KEY)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!localStorage.getItem(SUPERADMIN_TOKEN_KEY)) {
      setChecking(false);
      return;
    }

    api.get("/superadmin/me")
      .then(() => setSignedIn(true))
      .catch(() => {
        localStorage.removeItem(SUPERADMIN_TOKEN_KEY);
        setSignedIn(false);
      })
      .finally(() => setChecking(false));
  }, []);

  const login = async (e) => {
    e.preventDefault();

    const { id, password } = e.target.elements;

    setError("");
    setLoading(true);

    try {
      const { data } = await api.post("/superadmin/login", {
        username: id.value.trim(),
        password: password.value,
      });

      if (!data.token) {
        throw new Error("Login token missing from response");
      }

      localStorage.setItem(SUPERADMIN_TOKEN_KEY, data.token);
      setSignedIn(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem(SUPERADMIN_TOKEN_KEY);
    setSignedIn(false);
  };

  if (checking) {
    return (
      <div className="sa sa-login">
        <style>{css}</style>
        <p style={{ color: "#fff", position: "relative" }}>
          Checking login...
        </p>
      </div>
    );
  }

  if (signedIn) return <Panel onLogout={logout} />;

  return (
    <div className="sa sa-login">
      <style>{css}</style>

      <span className="sa-orb a" />
      <span className="sa-orb b" />
      <span className="sa-orb c" />

      <form onSubmit={login}>
        <div className="sa-login-brand">
          <Store size={25} />
          <b>ServeDesk</b>
        </div>

        <h1>Welcome back</h1>
        <p>Sign in to your Super Admin panel</p>

        <label>
          Login ID
          <input name="id" autoComplete="username" required />
        </label>

        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>

        {error && (
          <p className="sa-notice error" role="alert">
            {error}
          </p>
        )}

        <button className="sa-primary" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </div>
  );
}

const css = `
.sa{display:flex;min-height:100vh;background:#f7f9f8;color:#163a33;font-family:Inter,system-ui,sans-serif;text-align:left}
.sa *{box-sizing:border-box}
.sa h1,.sa h2,.sa h3{color:inherit;margin:0}
.sa h1{font-size:26px}
.sa h2{font-size:19px}
.sa button{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid #c5d8d2;background:#fff;color:#163a33;border-radius:10px;padding:8px 12px;cursor:pointer;font:inherit;font-size:13px;transition:.2s}
.sa button:hover:not(:disabled){background:#c29330;border-color:#c29330;color:#fff}
.sa button:disabled{opacity:.5;cursor:not-allowed}
.sa :focus-visible{outline:3px solid #e0a938;outline-offset:2px}
.sa .sa-primary{background:#0d3b32;border-color:#0d3b32;color:#fff}
.sa .sa-primary:hover{background:#1b574a;color:#fff}
.sa .sa-password-field>span{position:relative;display:block}
.sa .sa-password-field input{width:100%;padding-right:45px}
.sa .sa-password-field>span>button{position:absolute;right:5px;top:50%;transform:translateY(-50%);border:0;padding:7px;background:transparent;color:#56756d}
.sa .sa-password-field>span>button:hover:not(:disabled){background:#edf4f2;color:#0d3b32}
.sa .sa-copy-copying,.sa .sa-copy-copied{background:#071f18;border-color:#071f18;color:#fff}
.sa .sa-copy-copying:hover:not(:disabled),.sa .sa-copy-copied:hover:not(:disabled){background:#071f18;border-color:#071f18;color:#fff}
.sa .sa-whatsapp{background:#25d366;border-color:#25d366;color:#fff}
.sa .sa-whatsapp:hover:not(:disabled){background:#128c7e;border-color:#128c7e;color:#fff}

.sa nav{width:220px;flex-shrink:0;background:#0d3b32;color:#fff;padding:20px 14px;display:flex;flex-direction:column;gap:6px;position:sticky;top:0;height:100vh;overflow-y:auto}
.sa nav strong{display:flex;gap:8px;align-items:center;font-size:19px;padding:0 8px 18px;color:#f2c45a}
.sa nav button{justify-content:flex-start;background:none;border:0;color:#d8ebe5;white-space:nowrap}
.sa nav button:hover{background:#1b574a;color:#fff;transform:translateX(3px)}
.sa nav button.on{background:#c29330;color:#fff;font-weight:600}
.sa-profile{margin-top:auto;background:#175848;border-radius:16px;padding:16px;display:flex;flex-direction:column;align-items:center;gap:8px}
.sa i{font-style:normal}
.sa-profile i,.sa-avatar{display:grid;place-items:center;border-radius:50%;background:#f2c45a;color:#0d3b32;font-weight:700}
.sa-profile i{width:44px;height:44px}

.sa main{flex:1;min-width:0;padding:22px;display:flex;flex-direction:column;gap:16px}
.sa-top,.sa header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.sa-top>span{font-size:13px;color:#56756d}
.sa header small{display:block;color:#789087;margin-top:5px;font-size:12px}
.sa .sa-find{display:flex;flex-direction:row;align-items:center;gap:8px;background:#e4efec;border-radius:12px;padding:0 12px;width:280px;max-width:100%}
.sa .sa-find input{border:0;background:none;outline:none;box-shadow:none}
.sa input:not([type=checkbox]),.sa select,.sa textarea{width:100%;padding:10px 12px;border:1px solid #c5d8d2;border-radius:10px;background:#fff;color:#163a33;font:inherit}
.sa .sa-find input{border:0;background:transparent;padding:10px 0}

.sa-stats{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}
.sa-stats>div{background:#e4efec;border:1px solid #d3e4df;border-radius:18px;padding:18px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;transition:.25s}
.sa-stats>div:hover{background:#c29330;color:#fff;transform:translateY(-4px);box-shadow:0 12px 25px rgba(13,59,50,.18)}
.sa-stats b{font-size:32px}
.sa small{color:#56756d}
.sa-section-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:5px}
.sa-section-heading small{display:block;margin-top:5px}

.sa-cards{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.sa-cards article{background:#e4efec;border:1px solid #d3e4df;border-radius:18px;padding:17px;display:flex;flex-direction:column;align-items:flex-start;gap:9px;transition:transform .25s,box-shadow .25s,background .25s}
.sa-cards article:hover{background:#fff;transform:translateY(-4px);box-shadow:0 12px 28px rgba(13,59,50,.12)}
.sa-card-top{width:100%;display:flex;align-items:center;justify-content:space-between}
.sa-avatar{width:55px;height:55px;font-size:19px;background:#fff;flex-shrink:0}
.sa-cards h3{font-size:17px}
.sa-cards p{margin:0;font-size:13px;line-height:1.8;overflow-wrap:anywhere;color:#385c51}
.sa-cards small{font-size:11px}
.sa-actions{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.sa-cards .sa-actions{margin-top:auto;padding-top:8px}
.sa-cards .sa-actions button{font-size:11px;padding:7px 9px}
.sa-delete{background:#fff0ed!important;border-color:#f0c5be!important;color:#a52e24!important}
.sa-delete:hover{background:#a52e24!important;color:#fff!important}
.sa-tag{font-size:11px;padding:5px 10px;border-radius:14px;background:#c9efd9;color:#12432f;font-weight:700}
.sa-tag.Expiring,.sa-tag.Pending{background:#ffe7ab;color:#5c4200}
.sa-tag.Expired,.sa-tag.Suspended{background:#fbd5cf;color:#7a1f12}
.sa-empty{grid-column:1/-1;background:#fff;border:1px dashed #c5d8d2;border-radius:15px;padding:35px;display:flex;flex-direction:column;align-items:center;gap:10px;color:#56756d}

.sa-notice{background:#fff0c9;color:#163a33;padding:11px 13px;border-radius:10px;margin:0;display:flex;align-items:center;justify-content:space-between;gap:10px;overflow-wrap:anywhere;font-size:13px}
.sa-notice.error{background:#fbd5cf;color:#7a1f12}
.sa-notice button{padding:4px;border:0;background:transparent}

.sa-form{background:#fff;border:1px solid #d3e4df;border-radius:18px;padding:18px;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;box-shadow:0 5px 18px rgba(13,59,50,.04)}
.sa-form-heading{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;padding-bottom:10px;border-bottom:1px solid #e4efec}
.sa-form-heading h2{font-size:18px}
.sa-form-heading small{display:block;margin-top:5px}
.sa label{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600}
.sa .sa-check{flex-direction:row;align-items:center;gap:8px}
.sa .sa-check input{width:17px;height:17px}
.sa-form-actions{grid-column:1/-1;justify-content:flex-end;margin-top:4px}
.sa-form-actions button{min-width:120px}
.sa-full{grid-column:1/-1}
.sa-warning-text{color:#a52e24!important}

.sa-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:#fff;border:1px solid #d3e4df;border-radius:13px;padding:12px}
.sa-toolbar label{display:flex;flex-direction:row;align-items:center;gap:8px;font-size:12px}
.sa-toolbar select{width:auto;min-width:125px;padding:8px}
.sa-pagination{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:12px;color:#56756d;padding:10px 2px}
.sa-pagination>div{display:flex;align-items:center;gap:10px}
.sa-pagination button{padding:6px}

.sa-scroll{overflow-x:auto;background:#fff;border:1px solid #d3e4df;border-radius:18px}
.sa table{width:100%;border-collapse:collapse;font-size:13px}
.sa th,.sa td{padding:13px;text-align:left;border-bottom:1px solid #e4efec;white-space:nowrap}
.sa th{background:#e4efec;color:#31584e}
.sa tbody tr:hover{background:#fbf0d5}

.sa-plan-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:13px}
.sa-plan-summary>div{background:#e4efec;border:1px solid #d3e4df;border-radius:15px;padding:16px;display:flex;flex-direction:column;gap:7px}
.sa-plan-summary span{font-size:12px;color:#56756d}
.sa-plan-summary b{font-size:27px}
.sa-plan-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}
.sa-plan-card{background:#fff;border:1px solid #d3e4df;border-radius:18px;padding:19px;display:flex;flex-direction:column;gap:14px;box-shadow:0 5px 18px rgba(13,59,50,.04);transition:.2s}
.sa-plan-card:hover{transform:translateY(-4px);box-shadow:0 12px 28px rgba(13,59,50,.12)}
.sa-plan-top{display:flex;align-items:center;justify-content:space-between}
.sa-plan-icon{width:45px;height:45px;border-radius:13px;background:#e4efec;display:grid;place-items:center;color:#0d3b32}
.sa-plan-status{font-size:11px;text-transform:capitalize;padding:6px 11px;border-radius:20px;font-weight:700}
.sa-plan-status.active{background:#c9efd9;color:#12432f}
.sa-plan-status.inactive{background:#fbd5cf;color:#7a1f12}
.sa-plan-card h2{font-size:20px;text-transform:capitalize}
.sa-plan-price{font-size:31px;font-weight:800;color:#0d3b32}
.sa-plan-price small{font-size:12px;font-weight:500;color:#71877e}
.sa-plan-features{display:flex;flex-direction:column;gap:9px;min-height:80px}
.sa-plan-features>b{font-size:12px;margin-bottom:2px}
.sa-plan-features span{display:flex;align-items:center;gap:7px;font-size:12px;color:#385c51}
.sa-plan-features span svg{color:#25804d;flex-shrink:0}
.sa-plan-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto;padding-top:12px;border-top:1px solid #e4efec}
.sa-plan-actions button{font-size:11px;padding:7px 9px}
.sa-payment-status{font-size:11px;font-weight:700;padding:5px 9px;border-radius:15px}
.sa-payment-status.received{background:#c9efd9;color:#12432f}
.sa-payment-status.pending{background:#ffe7ab;color:#5c4200}

.sa-overlay{position:fixed;inset:0;z-index:100;background:rgba(5,30,24,.6);display:grid;place-items:center;padding:18px;overflow-y:auto}
.sa-modal{width:min(100%,540px);background:#fff;border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:17px;box-shadow:0 25px 70px rgba(0,0,0,.3)}
.sa-modal-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.sa-modal-head h2{font-size:19px}
.sa-modal-head small{display:block;margin-top:5px}
.sa-modal-head button{padding:6px}
.sa-detail-title{display:flex;align-items:center;gap:13px;background:#e4efec;border-radius:13px;padding:13px}
.sa-detail-title .sa-avatar{width:52px;height:52px}
.sa-detail-title h3{margin-bottom:7px}
.sa-detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:15px}
.sa-detail-grid>div{display:flex;flex-direction:column;gap:5px;min-width:0}
.sa-detail-grid small{font-size:11px;color:#71877e}
.sa-detail-grid b{font-size:13px;overflow-wrap:anywhere}
.sa-confirm{max-width:430px}
.sa-confirm p{font-size:14px;line-height:1.6}

.sa.sa-login{position:relative;overflow:hidden;align-items:center;justify-content:center;background:#0d3b32;padding:20px}
.sa-orb{position:absolute;border-radius:50%;background:#175848}
.sa-orb.a{width:420px;height:420px;left:-80px;top:-90px}
.sa-orb.b{width:560px;height:560px;right:-140px;bottom:-180px}
.sa-orb.c{width:130px;height:130px;right:16%;top:10%;background:#f2b63d}
.sa-login form{position:relative;width:100%;max-width:460px;background:#fff;border-radius:28px;padding:clamp(24px,6vw,44px);display:flex;flex-direction:column;gap:18px;box-shadow:0 30px 80px rgba(0,0,0,.35)}
.sa-login-brand{display:flex;align-items:center;gap:9px;color:#a77a1d;font-size:19px}
.sa-login form h1{font-size:27px}
.sa-login form p:not(.sa-notice){margin:0;color:#4d6b63}
.sa-login form label{display:flex;flex-direction:column;gap:7px;font-size:13px;font-weight:600}
.sa-login input{height:50px}
.sa .sa-login button,.sa-login .sa-primary{height:52px;font-weight:700}

@media(max-width:900px){
  .sa nav{width:190px}
  .sa main{padding:17px}
}

@media(max-width:760px){
  .sa:not(.sa-login){flex-direction:column}
  .sa nav{width:100%;height:auto;position:relative;flex-direction:row;align-items:center;overflow-x:auto;padding:10px;z-index:5}
  .sa nav strong span,.sa-profile i,.sa-profile b{display:none}
  .sa nav strong{padding:0 6px}
  .sa-profile{margin:0 0 0 auto;padding:0;background:none}
  .sa main{padding:14px}
  .sa .sa-find{width:100%}
  .sa-toolbar{align-items:flex-start}
}

@media(max-width:480px){
  .sa-cards{grid-template-columns:1fr}
  .sa-plan-grid{grid-template-columns:1fr}
  .sa-detail-grid{grid-template-columns:1fr 1fr}
  .sa-modal{padding:16px}
  .sa-pagination{align-items:flex-start;flex-direction:column}
}

@media(prefers-reduced-motion:reduce){
  .sa *{transition:none!important}
}
`;
