'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

/* ─── helpers ─────────────────────────────────────────────────────────────── */
const TAG_COLOR = {
  digital_health: 'chip-blue',
  '100_health':   'chip-green',
  beta_health:    'chip-amber',
};
const TAG_TITLES = {
  digital_health: 'Digital Health',
  '100_health': '100% Health',
  beta_health: 'Beta Health',
};
const ROLE_TITLES = {
  front_desk: 'Front desk',
  admin: 'Admin',
  doctor: 'Doctor',
  nurse: 'Nurse',
  billing: 'Billing',
  lab: 'Lab scientist',
  pharmacy: 'Pharmacist',
  operations: 'Operations',
};
const PRODUCT_TITLES = {
  digital_health: 'Digital Health EHR',
  beta_health: 'Beta Health',
};

function getTagTitle(tag) {
  return TAG_TITLES[tag] || tag;
}
function getRoleTitle(role) {
  return ROLE_TITLES[role] || role;
}
function getProductTitle(product) {
  return PRODUCT_TITLES[product] || product;
}

function extractYouTubeId(url = '') {
  const m = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

/* ─── component ─────────────────────────────────────────────────────────── */
export default function TutorialDetailPage({ params }) {
  const router = useRouter();
  const { id }  = params;

  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [tutorial, setTutorial] = useState(null);
  const [session,  setSession]  = useState(null);

  useEffect(() => {
    async function boot() {
      const sessionRes = await fetch('/api/auth/session');
      const sessionPayload = await sessionRes.json().catch(() => ({}));
      if (sessionRes.ok && sessionPayload?.authenticated) {
        setSession(sessionPayload.session || null);
      } else {
        setSession(null);
      }
      try {
        const res     = await fetch(`/api/tutorials/${id}`);
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload?.ok) throw new Error(payload?.error || 'Tutorial not found');
        setTutorial(payload.tutorial);
      } catch (e) {
        setError(e.message || 'Failed to load tutorial');
      } finally {
        setLoading(false);
      }
    }
    boot();
  }, [router, id]);

  const titleShort = tutorial?.title
    ? tutorial.title.length > 44 ? tutorial.title.slice(0, 44) + '…' : tutorial.title
    : 'Loading…';

  /* ── Loading ── */
  if (loading) return (
    <main className="ocm-main">
          <div className="ocm-topbar">
            <div className="tb-breadcrumb">
              <Link href="/tutorials">Tutorials</Link>
              <span className="tb-chevron">›</span>
              <span className="active">Loading…</span>
            </div>
          </div>
          <div className="ocm-center">
            <span className="detail-icon-muted">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            </span>
            <span className="detail-text-strong">Loading tutorial…</span>
          </div>
        </main>
  );

  /* ── Error ── */
  if (error) return (
    <main className="ocm-main">
          <div className="ocm-topbar">
            <div className="tb-breadcrumb">
              <Link href="/tutorials">Tutorials</Link>
              <span className="tb-chevron">›</span>
              <span className="active">Not found</span>
            </div>
            <div className="tb-right">
              <Link href="/tutorials" className="tb-btn">← Back</Link>
            </div>
          </div>
          <div className="ocm-err-box">✕ {error}</div>
          <div className="ocm-center">
            <span className="detail-icon-muted">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 7h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            </span>
            <span className="detail-text-strong">Tutorial not found</span>
            <span className="detail-text-normal">It may have been removed or the link is incorrect</span>
            <Link href="/tutorials" className="tb-btn detail-mt-8">← All tutorials</Link>
          </div>
        </main>
  );

  /* ── Extract YouTube ID ── */
  const ytId = extractYouTubeId(tutorial.videoLink || '');

  /* ── Detail view ── */
  return (
    <main className="ocm-main">
          {/* Topbar */}
          <div className="ocm-topbar">
            <div className="tb-breadcrumb">
              <Link href="/tutorials">Tutorials</Link>
              <span className="tb-chevron">›</span>
              <span className="active">{titleShort}</span>
            </div>
            <div className="tb-right">
              <Link href="/tutorials" className="tb-btn">← All tutorials</Link>
            </div>
          </div>

          <div className="detail-screen">
            {/* Header */}
            <div className="detail-header">
              <div className="detail-title">{tutorial.title}</div>
              <div className="detail-meta-row">
                {tutorial.tags?.map(tag => (
                  <span key={tag} className={`chip ${TAG_COLOR[tag] || 'chip-gray'}`}>{getTagTitle(tag)}</span>
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="detail-body">

              {/* ── YouTube embed or fallback link ── */}
              {ytId ? (
                <div className="yt-wrapper">
                  <iframe
                    src={`https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&controls=0&disablekb=1&fs=0`}
                    title="Tutorial video"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              ) : tutorial.videoLink ? (
                <a
                  className="video-link-fallback"
                  href={tutorial.videoLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="detail-icon-inline">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="m8 5 11 7-11 7z" />
                    </svg>
                  </span>
                  Watch video ↗
                </a>
              ) : null}

              {/* Info grid */}
              <div className="info-grid">
                <div className="info-block">
                  <div className="info-block-label">Video by</div>
                  <div className="info-block-val">{tutorial.videoBy || '—'}</div>
                </div>
                <div className="info-block">
                  <div className="info-block-label">Role</div>
                  <div className="info-block-val">{getRoleTitle(tutorial.role || tutorial.category || '—')}</div>
                </div>
                <div className="info-block">
                  <div className="info-block-label">Product</div>
                  <div className="info-block-val">{getProductTitle(tutorial.product || '—')}</div>
                </div>
                <div className="info-block">
                  <div className="info-block-label">Tags</div>
                  <div className="info-block-val">{tutorial.tags?.map(getTagTitle).join(', ') || '—'}</div>
                </div>
                <div className="info-block">
                  <div className="info-block-label">Status</div>
                  <div className="info-block-val">{tutorial.status || 'draft'}</div>
                </div>
              </div>

              {/* Description */}
              {tutorial.videoDescription && (
                <div>
                  <div className="section-label">Description</div>
                  <p className="body-prose detail-prose-compact">
                    {tutorial.videoDescription}
                  </p>
                </div>
              )}

              {/* Body content */}
              {tutorial.body && (
                <div>
                  <div className="section-label">Body</div>
                  <p className="body-prose">{tutorial.body}</p>
                </div>
              )}

            </div>
          </div>
        </main>
  );
}
