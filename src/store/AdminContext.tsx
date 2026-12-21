import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AdminProfile,
  AuditEvent,
  BrokerSummary,
  ClaimRecord,
  CommissionRecord,
  CustomerUser,
  PaymentRecord,
  PolicyRecord,
  SupportTicket,
} from '../types';

const STORAGE_KEY = 'inshift_admin_state_v1';

interface AdminState {
  authed: boolean;
  loading: boolean;
  admin: AdminProfile;
  users: CustomerUser[];
  policies: PolicyRecord[];
  claims: ClaimRecord[];
  commissions: CommissionRecord[];
  brokers: BrokerSummary[];
  payments: PaymentRecord[];
  tickets: SupportTicket[];
  audits: AuditEvent[];
}

function loadInitial(): AdminState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        authed: !!parsed.authed,
        loading: false,
        admin: parsed.admin || { id: 'ADM-001', name: '', email: '', department: 'Operations Admin' },
        users: [],
        policies: [],
        claims: [],
        commissions: [],
        brokers: [],
        payments: [],
        tickets: [],
        audits: [],
      };
    }
  } catch {
    // ignore
  }
  return {
    authed: false,
    loading: false,
    admin: { id: 'ADM-001', name: '', email: '', department: 'Operations Admin' },
    users: [],
    policies: [],
    claims: [],
    commissions: [],
    brokers: [],
    payments: [],
    tickets: [],
    audits: [],
  };
}

interface AdminContextValue extends AdminState {
  toast: string;
  notify: (msg: string) => void;
  loginAdmin: (p: { name: string; email: string; department?: string }) => void;
  logoutAdmin: () => void;
  updateAdminAvatar: (avatar: string) => void;
  refreshOverview: () => Promise<void>;
  updateClaim: (id: string, patch: { status: ClaimRecord['status']; assignedTo?: string; adminNote?: string }) => Promise<void>;
  updatePolicyStatus: (id: string, status: string) => Promise<void>;
  updateCommissionStatus: (dbId: string, status: CommissionRecord['status']) => Promise<void>;
  updateTicketStatus: (id: string, status: string) => Promise<void>;
  toggleUserVerify: (id: string, verified: boolean) => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AdminState>(loadInitial);
  const [toast, setToast] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ authed: state.authed, admin: state.admin }));
    } catch {
      // ignore
    }
  }, [state.authed, state.admin]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  const refreshOverview = async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const r = await fetch('/api/admin/overview');
      if (!r.ok) return;
      const d = await r.json();
      if (d.offlineMode) return;
      setState((s) => ({
        ...s,
        users: d.users || [],
        policies: d.policies || [],
        claims: d.claims || [],
        commissions: d.commissions || [],
        brokers: d.brokers || [],
        payments: d.payments || [],
        tickets: d.tickets || [],
        audits: d.audits || [],
      }));
    } catch {
      // ignore
    } finally {
      setState((s) => ({ ...s, loading: false }));
    }
  };

  useEffect(() => {
    if (state.authed) refreshOverview();
  }, [state.authed]);

  const loginAdmin: AdminContextValue['loginAdmin'] = ({ name, email, department }) => {
    setState((s) => ({
      ...s,
      authed: true,
      admin: {
        ...s.admin,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        department: department?.trim() || 'Operations Admin',
      },
    }));
  };

  const logoutAdmin = () => {
    setState((s) => ({ ...s, authed: false }));
  };

  const updateClaim: AdminContextValue['updateClaim'] = async (id, patch) => {
    const r = await fetch('/api/admin/claims', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...patch, adminName: state.admin.name }),
    });
    if (r.ok) {
      const d = await r.json();
      setState((s) => ({
        ...s,
        claims: s.claims.map((c) => (c.id === id ? { ...c, ...d.claim } : c)),
      }));
      notify(`Claim ${id} updated to ${patch.status}. Customer notified.`);
    }
  };

  const updatePolicyStatus: AdminContextValue['updatePolicyStatus'] = async (id, status) => {
    const r = await fetch('/api/admin/policies', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (r.ok) {
      setState((s) => ({
        ...s,
        policies: s.policies.map((p) => (p.id === id ? { ...p, status } : p)),
      }));
      notify(`Policy ${id} set to ${status}.`);
    }
  };

  const updateCommissionStatus: AdminContextValue['updateCommissionStatus'] = async (dbId, status) => {
    const r = await fetch('/api/admin/commissions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dbId, status }),
    });
    if (r.ok) {
      setState((s) => ({
        ...s,
        commissions: s.commissions.map((c) => (c.dbId === dbId || c.id === dbId ? { ...c, status } : c)),
      }));
      notify(`Commission updated to ${status}.`);
    }
  };

  const updateTicketStatus: AdminContextValue['updateTicketStatus'] = async (id, status) => {
    const r = await fetch('/api/admin/tickets', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (r.ok) {
      setState((s) => ({
        ...s,
        tickets: s.tickets.map((t) => (t.id === id ? { ...t, status } : t)),
      }));
      notify(`Ticket ${id} marked ${status}.`);
    }
  };

  const toggleUserVerify: AdminContextValue['toggleUserVerify'] = async (id, verified) => {
    const r = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, verified }),
    });
    if (r.ok) {
      setState((s) => ({
        ...s,
        users: s.users.map((u) => (u.id === id ? { ...u, verified } : u)),
      }));
      notify(`Customer ${verified ? 'verified' : 'unverified'}.`);
    }
  };

  const updateAdminAvatar = (avatar: string) => {
    setState((s) => ({ ...s, admin: { ...s.admin, avatar } }));
  };

  return (
    <AdminContext.Provider
      value={{
        ...state,
        toast,
        notify,
        loginAdmin,
        logoutAdmin,
        updateAdminAvatar,
        refreshOverview,
        updateClaim,
        updatePolicyStatus,
        updateCommissionStatus,
        updateTicketStatus,
        toggleUserVerify,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
