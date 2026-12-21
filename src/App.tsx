import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BadgePercent,
  Briefcase,
  Camera,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Search,
  Shield,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AdminProvider, useAdmin } from './store/AdminContext';
import { ClaimRecord } from './types';

const PHOTOS = {
  dubai: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=85',
  corporate: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=85',
  motor: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
  health: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80',
  travel: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80',
  home: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
  support: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=85',
  payments: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=1200&q=85',
  clients: 'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=85',
};

function policyPhoto(kind?: string, name?: string) {
  const key = (kind || name || '').toLowerCase();
  if (key.includes('health')) return PHOTOS.health;
  if (key.includes('travel')) return PHOTOS.travel;
  if (key.includes('home')) return PHOTOS.home;
  return PHOTOS.motor;
}

function PageBanner({ img, title, subtitle }: { img: string; title: string; subtitle: string }) {
  return (
    <div className="page-banner-wrap">
      <img className="page-banner" src={img} alt={title} loading="lazy" />
      <div className="page-banner-overlay">
        <b>{title}</b>
        <small>{subtitle}</small>
      </div>
    </div>
  );
}

function AdminAuth() {
  const { loginAdmin, notify } = useAdmin();
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [step, setStep] = useState<'creds' | 'otp'>('creds');
  const [otp, setOtp] = useState('');

  const [adminUser, setAdminUser] = useState<{ name: string; email: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleCreds = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      notify('Enter your work email and password.');
      return;
    }
    if (authMode === 'signup') {
      if (!name.trim()) {
        notify('Enter your full name.');
        return;
      }
      if (password.length < 8) {
        notify('Password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        notify('Passwords do not match.');
        return;
      }
      if (adminCode.trim() !== '998877') {
        notify('Invalid Inshift Admin Code.');
        return;
      }
    }
    setBusy(true);
    try {
      const endpoint = authMode === 'signup' ? '/api/admin/auth/register' : '/api/admin/auth/login';
      const r = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: cleanEmail, password, adminCode: adminCode.trim() }),
      });
      const d = await r.json();
      if (!r.ok) {
        notify(d.error || 'Authentication failed.');
        return;
      }
      setAdminUser({ name: d.admin?.name || name.trim() || cleanEmail.split('@')[0], email: cleanEmail });
      setStep('otp');
    } catch {
      notify('Unable to reach auth service.');
    } finally {
      setBusy(false);
    }
  };

  const handleOtp = (e: FormEvent) => {
    e.preventDefault();
    if (otp !== '123456') {
      notify('Invalid verification code.');
      return;
    }
    const displayName = adminUser?.name || name.trim() || email.split('@')[0];
    loginAdmin({ name: displayName, email: adminUser?.email || email });
    notify(`Welcome, ${displayName}!`);
  };

  return (
    <div className="auth-layout">
      <section className="auth-art">
        <div className="auth-art-top">
          <div className="brand">
            <img src="/assets/inshift-logo.png" alt="Inshift" style={{ height: 40, width: 'auto', filter: 'brightness(0) invert(1)' }} />
          </div>
        </div>
        <div className="art-copy">
          <span className="pill pill-light">
            <ShieldCheck size={13} /> Inshift Admin · Operations
          </span>
          <h1>
            Operations,
            <br />
            under control.
          </h1>
          <p>
            Review and settle customer claims, oversee active policies, approve broker commissions,
            and manage support tickets in real time.
          </p>
          <div className="art-stats">
            <div>
              <b>Live Sync</b>
              <span>Customer &amp; Broker Portals</span>
            </div>
            <div>
              <b>UAE</b>
              <span>Operations Console</span>
            </div>
          </div>
        </div>
        <div className="art-bottom">Inshift Operations Console · UAE</div>
        <div className="orb orb-one" />
        <div className="orb orb-two" />
      </section>

      <section className="auth-form-wrap">
        <div className="auth-form">
          <div className="mobile-logo">
            <div className="brand">
              <img src="/assets/inshift-logo.png" alt="Inshift" style={{ height: 76, width: 'auto' }} />
            </div>
          </div>
          <span className="eyebrow">ADMINISTRATION ACCESS</span>
          <h2>
            {step === 'otp'
              ? 'Verify admin session'
              : authMode === 'login'
              ? 'Log in to Admin Portal'
              : 'Create admin account'}
          </h2>
          <p className="muted">
            {step === 'otp'
              ? 'Enter the 6-digit verification code sent to your admin account.'
              : authMode === 'login'
              ? 'Access claims workbench, policies, and broker payouts.'
              : 'Register with your approved Inshift Admin Code.'}
          </p>

          {step === 'creds' ? (
            <form onSubmit={handleCreds}>
              {authMode === 'signup' && (
                <>
                  <label>Full Name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" required />
                </>
              )}
              <label>Work Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ops@inshift.ae" required />
              <label>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={authMode === 'signup' ? 'At least 8 characters' : 'Enter your password'} required minLength={authMode === 'signup' ? 8 : 1} />
              {authMode === 'signup' && (
                <>
                  <label>Confirm Password</label>
                  <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" required />
                  <label>Inshift Admin Code</label>
                  <input value={adminCode} onChange={(e) => setAdminCode(e.target.value)} placeholder="Enter 6-digit admin code" required />
                </>
              )}
              <button className="primary full" style={{ marginTop: 18 }} type="submit" disabled={busy}>
                {busy ? 'Please wait...' : authMode === 'login' ? 'Log in' : 'Create account'} <ArrowRight size={16} />
              </button>
              <div className="auth-foot">
                {authMode === 'login' ? (
                  <>
                    New operations staff?{' '}
                    <button type="button" className="text-btn" onClick={() => setAuthMode('signup')}>
                      Create admin account
                    </button>
                  </>
                ) : (
                  <>
                    Already registered?{' '}
                    <button type="button" className="text-btn" onClick={() => setAuthMode('login')}>
                      Log in
                    </button>
                  </>
                )}
              </div>
            </form>
          ) : (
            <form onSubmit={handleOtp}>
              <label>6-Digit Verification Code</label>
              <input
                maxLength={6}
                inputMode="numeric"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit code"
                required
              />
              <button className="primary full" style={{ marginTop: 18 }} type="submit">
                Verify &amp; Log in <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="outline-btn full"
                style={{ marginTop: 10 }}
                onClick={() => setStep('creds')}
              >
                Back
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

function ClaimReviewModal({ claim, onClose }: { claim: ClaimRecord; onClose: () => void }) {
  const { updateClaim } = useAdmin();
  const [status, setStatus] = useState<ClaimRecord['status']>(claim.status);
  const [assignedTo, setAssignedTo] = useState(claim.assignedTo || '');
  const [adminNote, setAdminNote] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSave = async () => {
    setBusy(true);
    await updateClaim(claim.id, { status, assignedTo, adminNote });
    setBusy(false);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <h2>Review Claim {claim.id}</h2>
        <p>{claim.type} · {claim.emirate} · {claim.date}</p>
        <div className="modal-body">
          <div className="info-box">{claim.description}</div>
          <label>Claim Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value as ClaimRecord['status'])}>
            <option>Submitted</option>
            <option>Under review</option>
            <option>Assessment</option>
            <option>Settled</option>
          </select>
          <label>Assign Workshop / Adjuster</label>
          <input value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} placeholder="e.g. Al Futtaim Auto Center Dubai" />
          <label>Official Update Note (visible to customer)</label>
          <textarea rows={3} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} placeholder="Add assessment or settlement note..." />
        </div>
        <button className="primary full" disabled={busy} onClick={handleSave}>
          {busy ? 'Updating...' : 'Save & Notify Customer'}
        </button>
      </div>
    </div>
  );
}

function DashboardPage() {
  const navigate = useNavigate();
  const { admin, policies, claims, commissions, tickets, users } = useAdmin();

  const totalGwp = policies.reduce((s, p) => s + (p.premiumAmount || 0), 0);
  const pendingComm = commissions.filter((c) => c.status === 'Pending').reduce((s, c) => s + c.commissionAmount, 0);
  const openClaims = claims.filter((c) => c.status !== 'Settled').length;
  const openTickets = tickets.filter((t) => t.status !== 'Resolved').length;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{admin.department}</div>
          <h1>Operations Dashboard</h1>
          <p>Live platform overview across Customer &amp; Broker portals.</p>
        </div>
      </div>

      <div className="welcome-banner">
        <div>
          <h2>Welcome, {admin.name}.</h2>
          <p>Monitor platform underwriting, claims processing, and broker commissions.</p>
          <button className="banner-btn" onClick={() => navigate('/claims')}>
            Open Claims Workbench <ArrowRight size={16} />
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon blue"><Wallet /></div>
          <span>Total Platform GWP</span>
          <b>AED {totalGwp.toLocaleString()}</b>
          <small>{policies.length} total policies</small>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber"><CheckCircle2 /></div>
          <span>Open Claims</span>
          <b>{openClaims.toString().padStart(2, '0')}</b>
          <small>{claims.length} total submitted</small>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><BadgePercent /></div>
          <span>Pending Commissions</span>
          <b>AED {pendingComm.toLocaleString()}</b>
          <small>{users.length} users · {openTickets} open tickets</small>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="row-between" style={{ marginBottom: 10 }}>
            <b>Recent Claims</b>
            <button className="link-btn" onClick={() => navigate('/claims')}>View all <ArrowRight size={14} /></button>
          </div>
          {claims.length === 0 ? (
            <p className="muted">No claims submitted yet.</p>
          ) : (
            claims.slice(0, 4).map((c) => (
              <div className="item-row" key={c.id}>
                <div>
                  <b>{c.id}</b> · {c.type}
                  <div className="muted">{c.emirate} · {c.date}</div>
                </div>
                <span className={`badge ${c.status === 'Settled' ? 'green' : 'amber'}`}>{c.status}</span>
              </div>
            ))
          )}
        </div>

        <div className="panel">
          <div className="row-between" style={{ marginBottom: 10 }}>
            <b>Recent Policies</b>
            <button className="link-btn" onClick={() => navigate('/policies')}>View all <ArrowRight size={14} /></button>
          </div>
          {policies.length === 0 ? (
            <p className="muted">No policies issued yet.</p>
          ) : (
            policies.slice(0, 4).map((p) => (
              <div className="item-row" key={p.id}>
                <div>
                  <b>{p.name}</b>
                  <div className="muted">{p.holderName} · {p.id}</div>
                </div>
                <b>{p.premium}</b>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}

function ClaimsWorkbenchPage() {
  const { claims } = useAdmin();
  const [filter, setFilter] = useState<'All' | ClaimRecord['status']>('All');
  const [reviewClaim, setReviewClaim] = useState<ClaimRecord | null>(null);

  const visible = claims.filter((c) => filter === 'All' || c.status === filter);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">CLAIMS OPERATIONS</div>
          <h1>Claims Workbench</h1>
          <p>Review, assign adjusters, and settle customer claims in real time.</p>
        </div>
      </div>

      <PageBanner
        img={PHOTOS.support}
        title="24/7 Claims & Adjuster Desk"
        subtitle="Real-time settlement updates synced directly to customer policy cards."
      />

      <div className="tabs">
        {(['All', 'Submitted', 'Under review', 'Assessment', 'Settled'] as const).map((f) => (
          <button key={f} className={`tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="panel">
          <div className="empty-box">
            <img className="empty-photo" src={PHOTOS.support} alt="Claims Queue" loading="lazy" />
            <b>No claims in this queue</b>
            <p>Customer claims submitted in the Customer App appear here immediately.</p>
          </div>
        </div>
      ) : (
        <div className="admin-list">
          {visible.map((c) => (
            <div className="admin-card" key={c.id}>
              <div className="admin-card-head">
                <div className="admin-card-title">
                  <b>{c.type}</b>
                  <small>{c.id}</small>
                </div>
                <div className="admin-card-right">
                  <span className={`badge ${c.status === 'Settled' ? 'green' : 'amber'}`}>{c.status}</span>
                </div>
              </div>
              <div className="admin-card-meta">
                <div><span>Emirate</span><b>{c.emirate}</b></div>
                <div><span>Submitted</span><b>{c.date}</b></div>
                <div><span>Adjuster</span><b>{c.assignedTo || 'Unassigned'}</b></div>
              </div>
              {c.description && <div className="admin-card-desc">{c.description}</div>}
              <div className="admin-card-foot">
                <small className="muted">{c.policyId || 'Linked Policy'}</small>
                <button className="primary" style={{ padding: '7px 14px' }} onClick={() => setReviewClaim(c)}>Review Claim</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {reviewClaim && <ClaimReviewModal claim={reviewClaim} onClose={() => setReviewClaim(null)} />}
    </>
  );
}

function PoliciesAdminPage() {
  const { policies, updatePolicyStatus } = useAdmin();
  const [search, setSearch] = useState('');

  const filtered = policies.filter((p) => {
    const q = search.toLowerCase();
    return !q || p.id.toLowerCase().includes(q) || p.holderName.toLowerCase().includes(q) || p.name.toLowerCase().includes(q);
  });

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">UNDERWRITING CONTROL</div>
          <h1>All Policies</h1>
          <p>Direct customer policies and broker-sourced policies across the UAE.</p>
        </div>
      </div>

      <PageBanner
        img={PHOTOS.dubai}
        title="UAE Underwriting Portfolio"
        subtitle="Manage Motor, Health, Travel, and Home policies across all Emirates."
      />

      <div className="searchbar">
        <Search size={18} />
        <input placeholder="Search policy ID, holder name, or product..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <div className="panel">
          <div className="empty-box">
            <img className="empty-photo" src={PHOTOS.dubai} alt="Policies" loading="lazy" />
            <b>No policies found</b>
            <p>Policies purchased via the Customer or Broker portal appear here.</p>
          </div>
        </div>
      ) : (
        <div className="admin-list">
          {filtered.map((p) => {
            const stClass = p.status === 'Active' || p.status === 'Renewed' ? 'green' : p.status === 'Suspended' ? 'amber' : 'red';
            return (
              <div className="admin-card" key={p.id}>
                <div className="admin-card-head">
                  <div className="admin-card-title-row">
                    <img className="policy-thumb" src={policyPhoto(p.kind, p.name)} alt={p.name} loading="lazy" />
                    <div className="admin-card-title">
                      <b>{p.name}</b>
                      <small>{p.id}</small>
                    </div>
                  </div>
                  <div className="admin-card-right">
                    <select
                      className={`status-select ${stClass}`}
                      value={p.status}
                      onChange={(e) => updatePolicyStatus(p.id, e.target.value)}
                    >
                      <option>Active</option>
                      <option>Renewed</option>
                      <option>Suspended</option>
                      <option>Cancelled</option>
                    </select>
                  </div>
                </div>
                <div className="admin-card-meta">
                  <div><span>Policyholder</span><b>{p.holderName}</b></div>
                  <div><span>Insured Asset</span><b>{p.insuredItem}</b></div>
                  <div><span>Premium</span><b>{p.premium}</b></div>
                </div>
                {p.brokerId && (
                  <div className="admin-card-foot">
                    <span className="badge blue">Broker: {p.brokerId}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function CommissionsAdminPage() {
  const { commissions, updateCommissionStatus } = useAdmin();

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">BROKER GOVERNANCE</div>
          <h1>Broker Commissions</h1>
          <p>Approve and settle broker commission payouts.</p>
        </div>
      </div>

      <PageBanner
        img={PHOTOS.corporate}
        title="Commission & Payout Governance"
        subtitle="Approve earned broker payouts with real-time ledger synchronization."
      />

      {commissions.length === 0 ? (
        <div className="panel">
          <div className="empty-box">
            <img className="empty-photo" src={PHOTOS.corporate} alt="Commissions" loading="lazy" />
            <b>No broker commissions yet</b>
            <p>Commissions generated from broker payment links appear here for approval.</p>
          </div>
        </div>
      ) : (
        <div className="admin-list">
          {commissions.map((c) => {
            const stClass = c.status === 'Paid' ? 'green' : c.status === 'Approved' ? 'blue' : 'amber';
            return (
              <div className="admin-card" key={c.dbId || c.id}>
                <div className="admin-card-head">
                  <div className="admin-card-title">
                    <b>{c.product}</b>
                    <small>{c.policyId} · Broker {c.brokerId}</small>
                  </div>
                  <div className="admin-card-right">
                    <select
                      className={`status-select ${stClass}`}
                      value={c.status}
                      onChange={(e) => updateCommissionStatus(c.dbId || c.id, e.target.value as any)}
                    >
                      <option>Pending</option>
                      <option>Approved</option>
                      <option>Paid</option>
                    </select>
                  </div>
                </div>
                <div className="admin-card-meta">
                  <div><span>Client</span><b>{c.clientName}</b></div>
                  <div><span>Rate</span><b>{c.rate}%</b></div>
                  <div><span>Commission</span><b>AED {c.commissionAmount.toLocaleString()}</b></div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function BrokersAdminPage() {
  const navigate = useNavigate();
  const { brokers } = useAdmin();
  const [search, setSearch] = useState('');

  const filtered = brokers.filter((b) => {
    const q = search.toLowerCase();
    return !q || b.id.toLowerCase().includes(q) || b.name.toLowerCase().includes(q) || b.agency.toLowerCase().includes(q);
  });

  const totalBrokerGwp = brokers.reduce((sum, b) => sum + b.totalGwp, 0);
  const totalBrokerComm = brokers.reduce((sum, b) => sum + b.totalCommission, 0);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">PARTNER NETWORK</div>
          <h1>Brokers Directory</h1>
          <p>Active UAE brokers, quote volume, policies sold, and commission earnings.</p>
        </div>
        <button className="outline-btn" onClick={() => navigate('/commissions')}>
          View Payouts <ArrowRight size={15} />
        </button>
      </div>

      <PageBanner
        img={PHOTOS.clients}
        title="UAE Licensed Broker Network"
        subtitle="Monitor partner quote conversion, gross written premium, and payouts."
      />

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon blue"><Briefcase /></div>
          <span>Active Brokers</span>
          <b>{brokers.length}</b>
          <small>Generating quotes &amp; policies</small>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber"><Wallet /></div>
          <span>Broker GWP</span>
          <b>AED {totalBrokerGwp.toLocaleString()}</b>
          <small>Total broker-sourced premium</small>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><BadgePercent /></div>
          <span>Total Commissions</span>
          <b>AED {totalBrokerComm.toLocaleString()}</b>
          <small>Earned across all brokers</small>
        </div>
      </div>

      <div className="searchbar">
        <Search size={18} />
        <input placeholder="Search broker ID, name, or agency..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <div className="panel">
          <div className="empty-box">
            <div className="empty-box-icon"><Briefcase size={24} /></div>
            <b>No brokers found</b>
            <p>Brokers appear here as soon as they create client quotes or sell policies.</p>
          </div>
        </div>
      ) : (
        <div className="admin-list">
          {filtered.map((b) => (
            <div className="admin-card" key={b.id}>
              <div className="admin-card-head">
                <div className="admin-card-title">
                  <b>{b.name}</b>
                  <small>{b.id} · {b.agency}</small>
                </div>
                <div className="admin-card-right">
                  <span className={`badge ${b.status === 'Active' ? 'green' : 'red'}`}>{b.status}</span>
                </div>
              </div>
              <div className="admin-card-meta">
                <div><span>Quotes Sent</span><b>{b.quotesCount}</b></div>
                <div><span>Policies Sold</span><b>{b.policiesSold}</b></div>
                <div><span>Total GWP</span><b>AED {b.totalGwp.toLocaleString()}</b></div>
                <div><span>Commission</span><b>AED {b.totalCommission.toLocaleString()}</b></div>
                <div><span>Paid Out</span><b>AED {b.paidCommission.toLocaleString()}</b></div>
                {b.email && <div><span>Email</span><b>{b.email}</b></div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function PaymentsAdminPage() {
  const { payments } = useAdmin();
  const [search, setSearch] = useState('');

  const filtered = payments.filter((p) => {
    const q = search.toLowerCase();
    return !q || p.id.toLowerCase().includes(q) || (p.title || '').toLowerCase().includes(q) || (p.policyId || '').toLowerCase().includes(q);
  });

  const totalRevenue = payments.reduce((sum, p) => {
    const n = Number(String(p.amountValue || p.amount || '0').replace(/[^\d.]/g, '')) || 0;
    return sum + n;
  }, 0);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">FINANCE &amp; RECONCILIATION</div>
          <h1>Payments &amp; Revenue</h1>
          <p>All customer and broker-link checkout transactions across Inshift UAE.</p>
        </div>
      </div>

      <PageBanner
        img={PHOTOS.payments}
        title="Digital Checkout & Revenue"
        subtitle="Live UAE Dirham (AED) settlement records across all sales channels."
      />

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon blue"><CreditCard /></div>
          <span>Total Collected</span>
          <b>AED {totalRevenue.toLocaleString()}</b>
          <small>{payments.length} transactions</small>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber"><CheckCircle2 /></div>
          <span>Paid Transactions</span>
          <b>{payments.filter((p) => p.status === 'Paid' || p.status === 'Completed').length}</b>
          <small>Verified settlements</small>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><Wallet /></div>
          <span>Latest Payment</span>
          <b>{payments[0]?.amount || 'AED 0'}</b>
          <small>{payments[0]?.date || 'No transactions yet'}</small>
        </div>
      </div>

      <div className="searchbar">
        <Search size={18} />
        <input placeholder="Search payment ID, policy, or title..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <div className="panel">
          <div className="empty-box">
            <div className="empty-box-icon"><CreditCard size={24} /></div>
            <b>No payment transactions yet</b>
            <p>Completed policy checkouts appear here in real time.</p>
          </div>
        </div>
      ) : (
        <div className="admin-list">
          {filtered.map((p) => (
            <div className="admin-card" key={p.id}>
              <div className="admin-card-head">
                <div className="admin-card-title">
                  <b>{p.title || p.policyId || 'Policy Payment'}</b>
                  <small>{p.id}</small>
                </div>
                <div className="admin-card-right">
                  <span className="badge green">{p.status || 'Paid'}</span>
                </div>
              </div>
              <div className="admin-card-meta">
                <div><span>Amount</span><b>{p.amount}</b></div>
                <div><span>Method</span><b>{p.method || 'Card / Apple Pay'}</b></div>
                <div><span>Date</span><b>{p.date}</b></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function SupportDeskPage() {
  const { tickets, updateTicketStatus } = useAdmin();

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">SUPPORT &amp; ROADSIDE DESK</div>
          <h1>Support Tickets</h1>
          <p>Resolve customer enquiries and roadside assistance requests.</p>
        </div>
      </div>

      <PageBanner
        img={PHOTOS.support}
        title="Customer Care & Roadside Dispatch"
        subtitle="Track and resolve policyholder enquiries across all Emirates."
      />

      {tickets.length === 0 ? (
        <div className="panel">
          <div className="empty-box">
            <img className="empty-photo" src={PHOTOS.support} alt="Support Desk" loading="lazy" />
            <b>No support tickets</b>
            <p>Customer enquiries and roadside requests appear here.</p>
          </div>
        </div>
      ) : (
        <div className="admin-list">
          {tickets.map((t) => {
            const stClass = t.status === 'Resolved' ? 'green' : 'amber';
            return (
              <div className="admin-card" key={t.id}>
                <div className="admin-card-head">
                  <div className="admin-card-title">
                    <b>{t.subject}</b>
                    <small>{t.category}</small>
                  </div>
                  <div className="admin-card-right">
                    <select
                      className={`status-select ${stClass}`}
                      value={t.status}
                      onChange={(e) => updateTicketStatus(t.id, e.target.value)}
                    >
                      <option>Open</option>
                      <option>In Progress</option>
                      <option>Resolved</option>
                    </select>
                  </div>
                </div>
                <div className="admin-card-desc">{t.message}</div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function CustomersAuditPage() {
  const { users, audits, toggleUserVerify } = useAdmin();
  const [search, setSearch] = useState('');

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    return !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.mobile.includes(q);
  });

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">DIRECTORY &amp; COMPLIANCE</div>
          <h1>Customers &amp; Audit</h1>
          <p>Manage registered policyholders and inspect platform audit events.</p>
        </div>
      </div>

      <PageBanner
        img={PHOTOS.dubai}
        title="Policyholder Directory & Audit Trail"
        subtitle="Verify customer accounts and review real-time security events."
      />

      <div className="searchbar">
        <Search size={18} />
        <input placeholder="Search customer name, email, or mobile..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="panel" style={{ marginBottom: 14 }}>
        <div className="row-between" style={{ marginBottom: 10 }}>
          <b>Registered Customers ({filtered.length})</b>
        </div>
        {filtered.length === 0 ? (
          <p className="muted">No registered customers yet.</p>
        ) : (
          <div className="admin-list">
            {filtered.map((u) => (
              <div className="admin-card" key={u.id}>
                <div className="admin-card-head">
                  <div className="admin-card-title">
                    <b>{u.name}</b>
                    <small>{u.mobile}</small>
                  </div>
                  <div className="admin-card-right">
                    <span className={`badge ${u.verified ? 'green' : 'amber'}`}>{u.verified ? 'Verified' : 'Unverified'}</span>
                  </div>
                </div>
                <div className="admin-card-meta">
                  <div><span>Email</span><b>{u.email}</b></div>
                  <div><span>Emirate</span><b>{u.emirate || 'UAE'}</b></div>
                </div>
                <div className="admin-card-foot">
                  <small className="muted">ID: {u.id}</small>
                  <button
                    className={u.verified ? 'outline-btn' : 'primary'}
                    style={{ padding: '6px 12px' }}
                    onClick={() => toggleUserVerify(u.id, !u.verified)}
                  >
                    {u.verified ? 'Revoke Verification' : 'Verify Account'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel">
        <b>Recent Audit Events</b>
        {audits.length === 0 ? (
          <p className="muted">No audit events recorded yet.</p>
        ) : (
          audits.slice(0, 15).map((a) => (
            <div className="item-row" key={a.id}>
              <div>
                <b>{a.event_type}</b> · <small className="muted">{a.detail}</small>
              </div>
              <small className="muted">{a.created_at?.slice(0, 16).replace('T', ' ')}</small>
            </div>
          ))
        )}
      </div>
    </>
  );
}

function compressAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function AdminProfilePage() {
  const navigate = useNavigate();
  const { admin, policies, claims, commissions, logoutAdmin, updateAdminAvatar, notify } = useAdmin();
  const initials = admin.name.trim().charAt(0).toUpperCase() || 'A';
  const fileRef = useRef<HTMLInputElement | null>(null);

  const onPickPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const avatar = await compressAvatar(file);
      updateAdminAvatar(avatar);
      notify('Profile picture updated.');
    } catch {
      notify('Could not process image. Try another photo.');
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">ADMIN ACCOUNT</div>
          <h1>My profile</h1>
          <p>Your Inshift operations credentials and permissions.</p>
        </div>
      </div>

      <div className="profile-card">
        <div className="avatar-upload-wrap" onClick={() => fileRef.current?.click()} title="Change profile picture">
          <div className="avatar">
            {admin.avatar ? <img className="avatar-img" src={admin.avatar} alt={admin.name} /> : initials}
          </div>
          <span className="avatar-cam-btn"><Camera size={12} /></span>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPickPhoto} />
        </div>
        <div className="grow">
          <h2>{admin.name}</h2>
          <p>{admin.email} · {admin.department}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="status active">Approved Inshift Admin</span>
            {admin.avatar && (
              <button
                type="button"
                className="text-btn"
                style={{ fontSize: 11, color: '#b91c1c' }}
                onClick={() => {
                  updateAdminAvatar('');
                  notify('Profile picture removed.');
                }}
              >
                Remove photo
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="panel detail-list">
        <h2>Credentials &amp; Permissions</h2>
        <div className="aside-line"><span>Admin ID</span><b>{admin.id}</b></div>
        <div className="aside-line"><span>Role</span><b>{admin.department}</b></div>
        <div className="aside-line"><span>Claims Workbench</span><b>Full Approval Access ({claims.length} claims)</b></div>
        <div className="aside-line"><span>Policy Underwriting</span><b>Full Control ({policies.length} policies)</b></div>
        <div className="aside-line"><span>Broker Governance</span><b>Payout Approval ({commissions.length} records)</b></div>
      </div>

      <div className="panel settings-list">
        <button onClick={() => navigate('/claims')}>
          <CheckCircle2 size={19} />
          <span><b>Claims Workbench</b><small>Review and settle customer claims</small></span>
          <ArrowRight size={17} />
        </button>
        <button onClick={() => navigate('/commissions')}>
          <BadgePercent size={19} />
          <span><b>Brokers &amp; Payouts</b><small>Approve and settle broker commissions</small></span>
          <ArrowRight size={17} />
        </button>
        <button onClick={() => navigate('/users')}>
          <Users size={19} />
          <span><b>Customers &amp; Audit</b><small>Verify accounts and inspect audit trail</small></span>
          <ArrowRight size={17} />
        </button>
      </div>

      <button className="logout" onClick={logoutAdmin}>
        <LogOut size={17} /> Log out
      </button>
    </>
  );
}

function AdminShell() {
  const { authed, admin, toast } = useAdmin();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!authed) {
    return (
      <>
        <AdminAuth />
        {toast && (
          <div className="toast">
            <CheckCircle2 size={17} />
            {toast}
          </div>
        )}
      </>
    );
  }

  const nav = [
    ['/home', 'Dashboard', LayoutDashboard],
    ['/claims', 'Claims Workbench', CheckCircle2],
    ['/policies', 'All Policies', Shield],
    ['/brokers', 'Brokers Directory', Briefcase],
    ['/commissions', 'Commission Payouts', BadgePercent],
    ['/payments', 'Payments & Revenue', CreditCard],
    ['/support', 'Support Desk', LifeBuoy],
    ['/users', 'Customers & Audit', Users],
  ] as const;

  const isActive = (p: string) => location.pathname === p || location.pathname.startsWith(p + '/');
  const initials = admin.name.trim().charAt(0).toUpperCase() || 'A';

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'show' : ''}`}>
        <div className="side-brand">
          <div className="brand">
            <img src="/assets/inshift-logo.png" alt="Inshift" style={{ height: 36, width: 'auto' }} />
          </div>
          <button className="close-menu" onClick={() => setMenuOpen(false)} aria-label="Close">
            <X />
          </button>
        </div>
        <div className="side-label">ADMIN OPERATIONS</div>
        <nav>
          {nav.map(([path, label, Icon]) => (
            <button
              key={path}
              className={isActive(path) ? 'active' : ''}
              onClick={() => {
                navigate(path);
                setMenuOpen(false);
              }}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="side-user">
            <div className="avatar small-avatar">
              {admin.avatar ? <img className="avatar-img" src={admin.avatar} alt={admin.name} /> : initials}
            </div>
            <div className="grow">
              <b>{admin.name}</b>
              <small>{admin.department}</small>
            </div>
            <button onClick={() => { navigate('/profile'); setMenuOpen(false); }} aria-label="My profile">
              <Users size={17} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu />
          </button>
          <div className="breadcrumbs">
            <img src="/assets/inshift-logo.png" alt="Inshift" style={{ height: 54, width: 'auto', display: 'block' }} />
          </div>
          <div className="top-actions">
            <button className="top-avatar" onClick={() => navigate('/profile')} title="My profile">
              {admin.avatar ? <img className="avatar-img" src={admin.avatar} alt={admin.name} /> : initials}
            </button>
          </div>
        </header>

        <div className="page-content">
          <Routes>
            <Route path="/home" element={<DashboardPage />} />
            <Route path="/claims" element={<ClaimsWorkbenchPage />} />
            <Route path="/policies" element={<PoliciesAdminPage />} />
            <Route path="/brokers" element={<BrokersAdminPage />} />
            <Route path="/commissions" element={<CommissionsAdminPage />} />
            <Route path="/payments" element={<PaymentsAdminPage />} />
            <Route path="/support" element={<SupportDeskPage />} />
            <Route path="/users" element={<CustomersAuditPage />} />
            <Route path="/profile" element={<AdminProfilePage />} />
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
          <footer className="app-footer">
            <span>© 2026 Inshift Admin. All rights reserved.</span>
            <span>UAE Operations Console</span>
          </footer>
        </div>
      </main>

      <nav className="mobile-bottom-nav" aria-label="Main navigation">
        <button className={isActive('/home') ? 'active' : ''} onClick={() => navigate('/home')}>
          <LayoutDashboard size={19} />
          <span>Home</span>
        </button>
        <button className={isActive('/claims') ? 'active' : ''} onClick={() => navigate('/claims')}>
          <CheckCircle2 size={19} />
          <span>Claims</span>
        </button>
        <button className={isActive('/policies') ? 'active' : ''} onClick={() => navigate('/policies')}>
          <Shield size={19} />
          <span>Policies</span>
        </button>
        <button className={isActive('/brokers') ? 'active' : ''} onClick={() => navigate('/brokers')}>
          <Briefcase size={19} />
          <span>Brokers</span>
        </button>
        <button className={isActive('/users') ? 'active' : ''} onClick={() => navigate('/users')}>
          <Users size={19} />
          <span>Users</span>
        </button>
      </nav>

      {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} />}
      {toast && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AdminProvider>
      <AdminShell />
    </AdminProvider>
  );
}
