'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const STATUSES = [
  { id: 'pending', label: 'Pending' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'processing', label: 'Processing' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
];
const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.id, s.label]));
const fmt = (n) => `৳ ${Math.round(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};

export default function Dashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [backend, setBackend] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState(null);
  const [draftStatus, setDraftStatus] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  function showToast(msg) {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  }

  async function load(silent) {
    try {
      const res = await fetch('/api/orders', { cache: 'no-store' });
      if (res.status === 401) {
        router.replace('/login');
        return;
      }
      const data = await res.json();
      setOrders(data.orders || []);
      setStats(data.stats || null);
    } catch {
      if (!silent) showToast('Could not reach the server');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    fetch('/api/health').then((r) => r.json()).then((d) => setBackend(d.backend)).catch(() => {});
    const t = setInterval(() => load(true), 20000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== 'all' && o.status !== status) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customer?.name?.toLowerCase().includes(q) ||
        o.customer?.phone?.toLowerCase().includes(q)
      );
    });
  }, [orders, query, status]);

  function openOrder(o) {
    setSelected(o);
    setDraftStatus(o.status);
    setDraftNotes(o.notes || '');
  }
  function closeDrawer() {
    setSelected(null);
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/orders/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: draftStatus, notes: draftNotes }),
      });
      if (res.status === 401) return router.replace('/login');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOrders((rows) => rows.map((r) => (r.id === data.order.id ? data.order : r)));
      setSelected(data.order);
      showToast('Order updated');
    } catch (e) {
      showToast(e.message || 'Could not save');
    } finally {
      setSaving(false);
    }
  }

  async function quickStatus(order, next) {
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      });
      if (res.status === 401) return router.replace('/login');
      const data = await res.json();
      setOrders((rows) => rows.map((r) => (r.id === data.order.id ? data.order : r)));
      showToast(`Marked ${STATUS_LABEL[next].toLowerCase()}`);
    } catch {
      showToast('Could not update status');
    }
  }

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
  }

  function exportCSV() {
    const header = ['Order ID', 'Date', 'Status', 'Name', 'Phone', 'Address', 'City', 'Region', 'Payment', 'Subtotal', 'Shipping', 'Total', 'Items'];
    const rows = filtered.map((o) => [
      o.id,
      o.createdAt,
      o.status,
      o.customer?.name,
      o.customer?.phone,
      (o.customer?.address || '').replace(/\n/g, ' '),
      o.customer?.city,
      o.customer?.region,
      o.payment,
      o.subtotal,
      o.shipping,
      o.total,
      (o.items || []).map((it) => `${it.brand} ${it.name} ${it.size}ml x${it.qty}`).join(' | '),
    ]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `decantbechi-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="loading">
        <div>
          <div className="spin" />
          Loading orders…
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar__brand">
          <strong>Decantbechi</strong>
          <span>Admin</span>
        </div>
        <div className="topbar__right">
          {backend === 'file' && <span className="badge badge--warn">Demo storage — connect Postgres for production</span>}
          <button className="btn btn--ghost" onClick={() => load()}>Refresh</button>
          <button className="btn btn--ghost" onClick={logout}>Sign out</button>
        </div>
      </header>

      <main className="main">
        {stats && (
          <div className="stats">
            <div className="stat"><strong>{stats.total}</strong><span>Total orders</span></div>
            <div className="stat"><strong>{stats.byStatus.pending || 0}</strong><span>Pending</span></div>
            <div className="stat"><strong>{stats.byStatus.processing || 0}</strong><span>Processing</span></div>
            <div className="stat"><strong>{stats.byStatus.shipped || 0}</strong><span>Shipped</span></div>
            <div className="stat"><strong>{fmt(stats.revenue)}</strong><span>Total revenue</span></div>
            <div className="stat"><strong>{stats.todayCount}</strong><span>Orders today</span></div>
          </div>
        )}

        <div className="toolbar">
          <div className="toolbar__search">
            <input
              placeholder="Search by name, phone or order ID…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="tabs">
            <button className={`tab ${status === 'all' ? 'is-on' : ''}`} onClick={() => setStatus('all')}>All</button>
            {STATUSES.map((s) => (
              <button key={s.id} className={`tab ${status === s.id ? 'is-on' : ''}`} onClick={() => setStatus(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <button className="btn btn--ghost" onClick={exportCSV}>Export CSV</button>
        </div>

        <div className="card">
          {filtered.length === 0 ? (
            <div className="empty">
              <strong>No orders here yet</strong>
              {orders.length === 0 ? 'Orders placed on the storefront will appear automatically.' : 'Try a different search or status.'}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id} onClick={() => openOrder(o)}>
                    <td>
                      <div className="cell-id">{o.id}</div>
                      <div className="cell-date">{fmtDate(o.createdAt)}</div>
                    </td>
                    <td>
                      <div className="cell-name">{o.customer?.name}</div>
                      <div className="cell-phone">{o.customer?.phone}</div>
                    </td>
                    <td className="cell-items">
                      {(o.items || []).map((it) => `${it.brand} ${it.name} · ${it.size}ml×${it.qty}`).join(', ')}
                    </td>
                    <td className="cell-total">{fmt(o.total)}</td>
                    <td style={{ textTransform: 'capitalize' }}>{o.payment}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <select
                        className="status-select"
                        style={{ marginTop: 0, width: 'auto' }}
                        value={o.status}
                        onChange={(e) => quickStatus(o, e.target.value)}
                      >
                        {STATUSES.map((s) => (
                          <option key={s.id} value={s.id}>{s.label}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      <div className={`drawer-scrim ${selected ? 'is-on' : ''}`} onClick={closeDrawer} />
      <aside className={`drawer ${selected ? 'is-on' : ''}`}>
        {selected && (
          <>
            <div className="drawer__head">
              <div>
                <span className={`status status--${selected.status}`}>{STATUS_LABEL[selected.status]}</span>
                <h2>{selected.id}</h2>
              </div>
              <button className="drawer__close" onClick={closeDrawer} aria-label="Close">✕</button>
            </div>
            <div className="drawer__body">
              <dl className="dl">
                <dt>Placed</dt><dd>{fmtDate(selected.createdAt)}</dd>
                <dt>Name</dt><dd>{selected.customer?.name}</dd>
                <dt>Phone</dt><dd><a href={`tel:${selected.customer?.phone}`}>{selected.customer?.phone}</a></dd>
                <dt>Address</dt><dd>{selected.customer?.address}</dd>
                <dt>City</dt><dd>{selected.customer?.city} · {selected.customer?.region === 'outside' ? 'Outside Dhaka' : 'Inside Dhaka'}</dd>
                <dt>Payment</dt><dd style={{ textTransform: 'capitalize' }}>{selected.payment}</dd>
              </dl>

              <p className="section-title">Items</p>
              <ul className="items-list">
                {(selected.items || []).map((it, i) => (
                  <li key={i}>
                    <span>{it.brand} {it.name} · {it.size} ml × {it.qty}</span>
                    <strong>{fmt(it.price * it.qty)}</strong>
                  </li>
                ))}
              </ul>
              <div className="totals">
                <div className="row"><span>Subtotal</span><span>{fmt(selected.subtotal)}</span></div>
                <div className="row"><span>Delivery</span><span>{selected.shipping ? fmt(selected.shipping) : 'Free'}</span></div>
                <div className="row total"><span>Total</span><span>{fmt(selected.total)}</span></div>
              </div>

              <p className="section-title">Status</p>
              <select className="status-select" value={draftStatus} onChange={(e) => setDraftStatus(e.target.value)}>
                {STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>

              <p className="section-title">Internal notes</p>
              <textarea
                className="notes-area"
                placeholder="Courier tracking number, batch notes, anything worth remembering…"
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
              />
            </div>
            <div className="drawer__foot">
              <button className="btn btn--gold btn--block" onClick={save} disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </>
        )}
      </aside>

      <div className={`toast ${toast ? 'is-on' : ''}`}>{toast}</div>
    </div>
  );
}
