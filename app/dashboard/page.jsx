'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import TutorialCard from '../../components/tutorial-card.jsx';

/* ─── constants ─────────────────────────────────────────────────────────── */
const ROLES = ['front_desk','admin','doctor','nurse','billing','lab','pharmacy','operations'];
const ROLE_TITLES = {
  front_desk: 'Front Desk', admin: 'Admin', doctor: 'Doctor', nurse: 'Nurse',
  billing: 'Billing', lab: 'Lab Scientist', pharmacy: 'Pharmacist', operations: 'Operations',
};
const PRODUCT_OPTIONS = ['Beta Health', 'Digital Health EHR'];
const STATUS_OPTIONS  = ['draft', 'published'];

const DEFAULT_FORM = {
  title: '', videoLink: '', videoDescription: '', videoBy: '', body: '',
  product: 'Beta Health', role: 'front_desk', status: 'draft', tags: ['digital_health'],
};

/* ─── component ─────────────────────────────────────────────────────────── */
export default function AdminDashboard() {
  const router = useRouter();

  const [ready,      setReady]      = useState(false);
  const [session,    setSession]    = useState(null);
  const [busy,       setBusy]       = useState(false);
  const [toast,      setToast]      = useState(null); // { kind: 'ok'|'err', text }
  const [tutorials,  setTutorials]  = useState([]);
  const [listFilter, setListFilter] = useState('all');
  const [editingId,  setEditingId]  = useState(null);
  const [modalOpen,  setModalOpen]  = useState(false);
  const [form,       setForm]       = useState(DEFAULT_FORM);

  /* ── auth ── */
  useEffect(() => {
    async function boot() {
      const res     = await fetch('/api/auth/session');
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.authenticated) return router.push('/login');
      setSession(payload.session || null);
      await loadTutorials();
      setReady(true);
    }
    boot();
  }, [router]);

  async function loadTutorials() {
    const res     = await fetch('/api/tutorials?includeDrafts=1&limit=50');
    const payload = await res.json().catch(() => ({}));
    if (res.ok && payload?.ok) setTutorials(payload.tutorials || []);
  }

  /* ── toast helper ── */
  function showToast(kind, text) {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 4000);
  }

  /* ── CRUD ── */
  async function deleteTutorial(id) {
    if (!window.confirm('Delete this tutorial?')) return;
    setBusy(true);
    try {
      const res     = await fetch(`/api/tutorials/${id}`, { method: 'DELETE' });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.ok) throw new Error(payload?.error || 'Failed to delete');
      await loadTutorials();
      showToast('ok', 'Tutorial deleted.');
    } catch (err) {
      showToast('err', err.message || 'Failed to delete tutorial');
    } finally {
      setBusy(false);
    }
  }

  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      title: item.title || '',
      videoLink: item.videoLink || '',
      videoDescription: item.videoDescription || '',
      videoBy: item.videoBy || '',
      body: item.body || '',
      product: item.product || 'Beta Health',
      role: item.role || item.category || 'front_desk',
      status: item.status || 'draft',
      tags: Array.isArray(item.tags) ? item.tags : [],
    });
    setModalOpen(true);
  }

  function startCreate() {
    setEditingId(null);
    setForm(DEFAULT_FORM);
    setModalOpen(true);
  }

  function closeModal() {
    setEditingId(null);
    setModalOpen(false);
    setForm(DEFAULT_FORM);
  }

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = {
        ...form,
        tags: (Array.isArray(form.tags) ? form.tags : String(form.tags || '').split(','))
          .map((t) => String(t).trim()).filter(Boolean),
      };
      const res     = await fetch(editingId ? `/api/tutorials/${editingId}` : '/api/tutorials', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.ok) throw new Error(payload?.error || 'Save failed');
      showToast('ok', `Tutorial ${editingId ? 'updated' : 'created'} successfully.`);
      closeModal();
      await loadTutorials();
    } catch (err) {
      showToast('err', err.message || 'Save failed');
    } finally {
      setBusy(false);
    }
  }

  /* ── derived ── */
  const staffName = session?.staffName || session?.uid || '—';
  const published = tutorials.filter((t) => t.status === 'published').length;
  const drafts    = tutorials.filter((t) => (t.status || 'draft') === 'draft').length;

  const visible = tutorials.filter((t) =>
    listFilter === 'all' ? true : (t.status || 'draft') === listFilter
  );

  /* ── loading ── */
  if (!ready) return (
    <main className="ocm-main adm-loading">
      <div className="adm-spinner" />
    </main>
  );

  return (
    <main className="ocm-main">
      <div className="adm-page">

        {/* ── Topbar ── */}
        <div className="adm-topbar">
          <div className="adm-breadcrumb">
            <span>Tutorials</span>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M5 3l4 4-4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span className="adm-breadcrumb__active">Manage</span>
          </div>
        </div>

        {/* ── Stats ── */}
        <div className="adm-stats">
          <div className="adm-stat">
            <span className="adm-stat__val">{tutorials.length}</span>
            <span className="adm-stat__label">Total</span>
          </div>
          <div className="adm-stat-divider" />
          <div className="adm-stat">
            <span className="adm-stat__val adm-stat__val--green">{published}</span>
            <span className="adm-stat__label">Published</span>
          </div>
          <div className="adm-stat-divider" />
          <div className="adm-stat">
            <span className="adm-stat__val adm-stat__val--muted">{drafts}</span>
            <span className="adm-stat__label">Drafts</span>
          </div>
          <div className="adm-stat-divider" />
          <div className="adm-stat">
            <span className="adm-stat__val adm-stat__val--sm">{staffName}</span>
            <span className="adm-stat__label">Signed in</span>
          </div>
        </div>

        {/* ── List header ── */}
        <div className="adm-list-header">
          <div className="adm-filter-tabs">
            {[
              { key: 'all',       label: 'All',       count: tutorials.length },
              { key: 'published', label: 'Published',  count: published },
              { key: 'draft',     label: 'Drafts',    count: drafts },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                className={`adm-tab ${listFilter === f.key ? 'adm-tab--active' : ''}`}
                onClick={() => setListFilter(f.key)}
              >
                {f.label}
                <span className="adm-tab__count">{f.count}</span>
              </button>
            ))}
          </div>

          <button type="button" className="adm-add-btn" onClick={startCreate}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
            Add tutorial
          </button>
        </div>

        {/* ── Grid ── */}
        <div className="adm-grid">
          {visible.map((item) => (
            <TutorialCard
              key={item.id}
              item={item}
              mode="edit"
              onEdit={() => startEdit(item)}
              onDelete={() => deleteTutorial(item.id)}
            />
          ))}
          {visible.length === 0 && (
            <div className="adm-empty">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true"><rect x="3" y="5" width="22" height="18" rx="3" stroke="currentColor" strokeWidth="1.2"/><path d="M3 11h22M10 17h8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
              <span>No tutorials here yet</span>
            </div>
          )}
        </div>

      </div>

      {/* ── Modal ── */}
      {modalOpen && (
        <div className="adm-overlay" onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
          <div className="adm-modal">
            <div className="adm-modal__header">
              <h2 className="adm-modal__title">{editingId ? 'Edit tutorial' : 'New tutorial'}</h2>
              <button type="button" className="adm-modal__close" onClick={closeModal} aria-label="Close">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
              </button>
            </div>

            <form onSubmit={onSubmit} className="adm-form">

              <div className="adm-form__field adm-form__field--full">
                <label className="adm-form__label">Tutorial title <span className="adm-req">*</span></label>
                <input className="adm-input" required placeholder="e.g. Creating radiology orders in the EMR"
                  value={form.title} onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))} />
              </div>

              <div className="adm-form__field adm-form__field--full">
                <label className="adm-form__label">Video link <span className="adm-req">*</span></label>
                <input className="adm-input" required placeholder="https://youtu.be/…"
                  value={form.videoLink} onChange={(e) => setForm((s) => ({ ...s, videoLink: e.target.value }))} />
              </div>

              <div className="adm-form__field">
                <label className="adm-form__label">Description <span className="adm-req">*</span></label>
                <input className="adm-input" required placeholder="Short description"
                  value={form.videoDescription} onChange={(e) => setForm((s) => ({ ...s, videoDescription: e.target.value }))} />
              </div>

              <div className="adm-form__field">
                <label className="adm-form__label">Presenter <span className="adm-req">*</span></label>
                <input className="adm-input" required placeholder="Presenter name"
                  value={form.videoBy} onChange={(e) => setForm((s) => ({ ...s, videoBy: e.target.value }))} />
              </div>

              <div className="adm-form__field">
                <label className="adm-form__label">Product</label>
                <select className="adm-input" value={form.product} onChange={(e) => setForm((s) => ({ ...s, product: e.target.value }))}>
                  {PRODUCT_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              <div className="adm-form__field">
                <label className="adm-form__label">Role <span className="adm-req">*</span></label>
                <select className="adm-input" value={form.role} onChange={(e) => setForm((s) => ({ ...s, role: e.target.value }))}>
                  {ROLES.map((r) => <option key={r} value={r}>{ROLE_TITLES[r] || r}</option>)}
                </select>
              </div>

              <div className="adm-form__field">
                <label className="adm-form__label">Status</label>
                <select className="adm-input" value={form.status} onChange={(e) => setForm((s) => ({ ...s, status: e.target.value }))}>
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="adm-form__field">
                <label className="adm-form__label">Tags</label>
                <input className="adm-input" placeholder="digital_health, beta_health"
                  value={Array.isArray(form.tags) ? form.tags.join(', ') : ''}
                  onChange={(e) => setForm((s) => ({ ...s, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) }))} />
              </div>

              <div className="adm-form__field adm-form__field--full">
                <label className="adm-form__label">Body <span className="adm-req">*</span></label>
                <textarea className="adm-input adm-textarea" required placeholder="Detailed tutorial body content…"
                  value={form.body} onChange={(e) => setForm((s) => ({ ...s, body: e.target.value }))} />
              </div>

              <div className="adm-form__footer">
                <button type="button" className="adm-btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="adm-btn-primary" disabled={busy}>
                  {busy
                    ? <><span className="adm-btn-spinner" />Saving…</>
                    : (editingId ? 'Save changes' : 'Publish tutorial')}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className={`adm-toast adm-toast--${toast.kind}`}>
          {toast.kind === 'ok'
            ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 7l3.5 3.5L12 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            : <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.3"/><path d="M7 4.5V7.5M7 9.5v.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
          }
          {toast.text}
        </div>
      )}
    </main>
  );
}