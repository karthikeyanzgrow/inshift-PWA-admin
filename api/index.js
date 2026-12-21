import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const nowIso = () => new Date().toISOString();
const id = (p) => `${p}${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

function passwordHash(pw, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(pw, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(pw, stored) {
  const [salt, key] = String(stored || '').split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(pw, salt, 64);
  const buf = Buffer.from(key, 'hex');
  return buf.length === derived.length && crypto.timingSafeEqual(buf, derived);
}

function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export default async function handler(req, res) {
  try {
    const supabase = getSupabase();
    const url = new URL(req.url || '/', `https://${req.headers.host || 'localhost'}`);
    const path = url.pathname;
    const b = req.body && typeof req.body === 'object' ? req.body : {};

    if (req.method === 'GET' && path === '/api/health') {
      return res.status(200).json({ ok: true, app: 'inshift-admin', supabase: !!supabase });
    }

    if (!supabase) {
      return res.status(200).json({ ok: true, offlineMode: true });
    }

    if (req.method === 'POST' && path === '/api/admin/auth/register') {
      const name = String(b.name || '').trim();
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      const adminCode = String(b.adminCode || '').trim();
      if (!name || !email || password.length < 8) {
        return res.status(400).json({ error: 'Enter name, valid email, and at least 8-character password.' });
      }
      if (adminCode !== (process.env.ADMIN_INVITE_CODE || '998877')) {
        return res.status(403).json({ error: 'Invalid Inshift Admin Code.' });
      }
      const { data: exists } = await supabase.from('admin_users').select('id').eq('email', email).maybeSingle();
      if (exists) return res.status(409).json({ error: 'An admin account with this email already exists.' });
      const adminId = id('ADM-');
      const { error: insErr } = await supabase.from('admin_users').insert({
        id: adminId,
        full_name: name,
        email,
        password_hash: passwordHash(password),
        department: 'Operations Admin',
        created_at: nowIso(),
      });
      if (insErr) return res.status(500).json({ error: insErr.message });
      return res.status(200).json({ ok: true, admin: { id: adminId, name, email, department: 'Operations Admin' } });
    }

    if (req.method === 'POST' && path === '/api/admin/auth/login') {
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      const { data: row } = await supabase.from('admin_users').select('*').eq('email', email).maybeSingle();
      if (!row || !verifyPassword(password, row.password_hash)) {
        return res.status(401).json({ error: 'Incorrect email or password.' });
      }
      return res.status(200).json({
        ok: true,
        admin: { id: row.id, name: row.full_name, email: row.email, department: row.department || 'Operations Admin' },
      });
    }

    if (req.method === 'GET' && path === '/api/admin/overview') {
      const [
        { data: users },
        { data: policies },
        { data: claims },
        { data: payments },
        { data: tickets },
        { data: quotes },
        { data: commissions },
        { data: audits },
      ] = await Promise.all([
        supabase.from('users').select('id, full_name, email, mobile, emirate, email_verified, mobile_verified, created_at').order('created_at', { ascending: false }),
        supabase.from('policies').select('id, user_id, data_json, updated_at').order('updated_at', { ascending: false }),
        supabase.from('claims').select('id, user_id, data_json, updated_at').order('updated_at', { ascending: false }),
        supabase.from('payments').select('id, user_id, data_json, updated_at').order('updated_at', { ascending: false }),
        supabase.from('support_tickets').select('id, user_id, data_json, updated_at').order('updated_at', { ascending: false }),
        supabase.from('broker_quotes').select('id, broker_id, client_mobile, status, data_json, updated_at').order('updated_at', { ascending: false }),
        supabase.from('broker_commissions').select('id, broker_id, policy_id, data_json, updated_at').order('updated_at', { ascending: false }),
        supabase.from('audit_events').select('*').order('created_at', { ascending: false }).limit(50),
      ]);

      const parsedPolicies = (policies || []).map((r) => ({ ...JSON.parse(r.data_json), userId: r.user_id }));
      const parsedQuotes = (quotes || []).map((r) => ({ ...JSON.parse(r.data_json), status: r.status, brokerId: r.broker_id }));
      const parsedCommissions = (commissions || []).map((r) => ({ ...JSON.parse(r.data_json), dbId: r.id, brokerId: r.broker_id }));

      const brokerMap = new Map();
      const ensureBroker = (bid, meta = {}) => {
        if (!bid) return null;
        if (!brokerMap.has(bid)) {
          brokerMap.set(bid, {
            id: bid,
            name: meta.name || bid,
            agency: meta.agency || 'Inshift Partner Brokerage',
            email: meta.email || '',
            quotesCount: 0,
            policiesSold: 0,
            totalGwp: 0,
            totalCommission: 0,
            paidCommission: 0,
            status: 'Active',
          });
        } else {
          const cur = brokerMap.get(bid);
          if (meta.name && cur.name === bid) cur.name = meta.name;
          if (meta.agency && cur.agency === 'Inshift Partner Brokerage') cur.agency = meta.agency;
          if (meta.email && !cur.email) cur.email = meta.email;
        }
        return brokerMap.get(bid);
      };

      parsedQuotes.forEach((q) => {
        const bRow = ensureBroker(q.brokerId, { name: q.brokerName, agency: q.brokerAgency, email: q.brokerEmail });
        if (bRow) bRow.quotesCount += 1;
      });
      parsedCommissions.forEach((c) => {
        const bRow = ensureBroker(c.brokerId, { name: c.brokerName, agency: c.brokerAgency });
        if (bRow) {
          bRow.policiesSold += 1;
          bRow.totalGwp += Number(c.premiumAmount || 0);
          bRow.totalCommission += Number(c.commissionAmount || 0);
          if (c.status === 'Paid') bRow.paidCommission += Number(c.commissionAmount || 0);
        }
      });
      parsedPolicies.forEach((p) => {
        if (p.brokerId) {
          const bRow = ensureBroker(p.brokerId);
          if (bRow && bRow.policiesSold === 0) {
            bRow.policiesSold += 1;
            bRow.totalGwp += Number(p.premiumAmount || 0);
          }
        }
      });

      return res.status(200).json({
        users: (users || []).map((u) => ({
          id: u.id,
          name: u.full_name,
          email: u.email,
          mobile: u.mobile,
          emirate: u.emirate || '',
          verified: !!(u.email_verified && u.mobile_verified),
          createdAt: u.created_at,
        })),
        policies: parsedPolicies,
        claims: (claims || []).map((r) => ({ ...JSON.parse(r.data_json), userId: r.user_id })),
        payments: (payments || []).map((r) => ({ ...JSON.parse(r.data_json), userId: r.user_id })),
        tickets: (tickets || []).map((r) => ({ ...JSON.parse(r.data_json), userId: r.user_id })),
        quotes: parsedQuotes,
        commissions: parsedCommissions,
        brokers: Array.from(brokerMap.values()),
        audits: audits || [],
      });
    }

    if (req.method === 'PATCH' && path === '/api/admin/claims') {
      const claimId = String(b.id || '');
      const { data: row } = await supabase.from('claims').select('*').eq('id', claimId).maybeSingle();
      if (!row) return res.status(404).json({ error: 'Claim not found.' });

      const claim = JSON.parse(row.data_json);
      const statusMap = { Submitted: 1, 'Under review': 2, Assessment: 3, Settled: 4 };
      const nextStatus = b.status || claim.status;
      const nextStep = statusMap[nextStatus] || claim.step || 1;
      const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

      const updatedTimeline = (claim.timeline || []).map((item, idx) =>
        idx < nextStep ? { ...item, done: true, date: item.date === 'Pending' ? today : item.date } : { ...item, done: false }
      );
      const notes = [...(claim.notes || [])];
      if (b.adminNote && String(b.adminNote).trim()) {
        notes.push({ author: b.adminName || 'Inshift Claims Team', date: today, text: String(b.adminNote).trim() });
      }

      const updated = {
        ...claim,
        status: nextStatus,
        step: nextStep,
        assignedTo: b.assignedTo !== undefined ? b.assignedTo : claim.assignedTo,
        timeline: updatedTimeline,
        notes,
      };

      await supabase.from('claims').update({ data_json: JSON.stringify(updated), updated_at: nowIso() }).eq('id', claimId);

      // Push live notification to the customer
      const notifId = id('N-');
      await supabase.from('notifications').insert({
        id: notifId,
        user_id: row.user_id,
        data_json: JSON.stringify({
          id: notifId,
          title: `Claim ${claimId} updated`,
          message: `Your claim status is now "${nextStatus}"${updated.assignedTo ? ` (Assigned: ${updated.assignedTo})` : ''}.`,
          date: 'Just now',
          read: false,
        }),
        updated_at: nowIso(),
      });

      return res.status(200).json({ ok: true, claim: updated });
    }

    if (req.method === 'PATCH' && path === '/api/admin/policies') {
      const policyId = String(b.id || '');
      const { data: row } = await supabase.from('policies').select('*').eq('id', policyId).maybeSingle();
      if (!row) return res.status(404).json({ error: 'Policy not found.' });
      const policy = { ...JSON.parse(row.data_json), status: b.status || 'Active' };
      await supabase.from('policies').update({ data_json: JSON.stringify(policy), updated_at: nowIso() }).eq('id', policyId);
      return res.status(200).json({ ok: true, policy });
    }

    if (req.method === 'PATCH' && path === '/api/admin/commissions') {
      const commId = String(b.dbId || b.id || '');
      const { data: row } = await supabase.from('broker_commissions').select('*').eq('id', commId).maybeSingle();
      if (!row) return res.status(404).json({ error: 'Commission record not found.' });
      const comm = { ...JSON.parse(row.data_json), status: b.status || 'Approved' };
      await supabase.from('broker_commissions').update({ data_json: JSON.stringify(comm), updated_at: nowIso() }).eq('id', commId);
      return res.status(200).json({ ok: true, commission: comm });
    }

    if (req.method === 'PATCH' && path === '/api/admin/tickets') {
      const ticketId = String(b.id || '');
      const { data: row } = await supabase.from('support_tickets').select('*').eq('id', ticketId).maybeSingle();
      if (!row) return res.status(404).json({ error: 'Ticket not found.' });
      const ticket = { ...JSON.parse(row.data_json), status: b.status || 'Resolved' };
      await supabase.from('support_tickets').update({ data_json: JSON.stringify(ticket), updated_at: nowIso() }).eq('id', ticketId);
      return res.status(200).json({ ok: true, ticket });
    }

    if (req.method === 'PATCH' && path === '/api/admin/users') {
      const userId = String(b.id || '');
      const verified = b.verified ? 1 : 0;
      await supabase.from('users').update({ email_verified: verified, mobile_verified: verified, updated_at: nowIso() }).eq('id', userId);
      return res.status(200).json({ ok: true });
    }

    return res.status(404).json({ error: 'Not found' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Server error' });
  }
}
