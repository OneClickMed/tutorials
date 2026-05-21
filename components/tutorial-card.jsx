'use client';

import Link from 'next/link';

const TAG_TITLES = {
  digital_health: 'Digital Health',
  '100_health':   '100% Health',
  beta_health:    'Beta Health',
};

const TAG_CLASS = {
  digital_health: 'tc__tag--digital-health',
  '100_health': 'tc__tag--100-health',
  beta_health: 'tc__tag--beta-health',
};

const ROLE_COVERS = {
  front_desk:  '/videobgs/2.png',
  admin:       '/videobgs/3.png',
  doctor:      '/videobgs/4.png',
  nurse:       '/videobgs/5.png',
  billing:     '/videobgs/2.png',
  lab:         '/videobgs/3.png',
  pharmacy:    '/videobgs/4.png',
  operations:  '/videobgs/5.png',
};

const ROLE_ALIAS = {
  frontdesk: 'front_desk',
  lab_scientist: 'lab',
  pharmacist: 'pharmacy',
};

const ROLE_DISPLAY = {
  front_desk:  'Front Desk',
  admin:       'Admin',
  doctor:      'Doctor',
  nurse:       'Nurse',
  billing:     'Billing',
  lab:         'Lab Scientist',
  pharmacy:    'Pharmacist',
  operations:  'Operations',
};

function normalizeRole(value) {
  const key = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  return ROLE_ALIAS[key] || key;
}

/* ─────────────────────────────────────────────────────────────────────────
   Component
───────────────────────────────────────────────────────────────────────── */
export default function TutorialCard({ item, mode = 'view', href, onEdit, onDelete }) {
  const roleKey   = normalizeRole(item.role || item.category);
  const cover     = ROLE_COVERS[roleKey]  || '/videobgs/2.png';
  const roleLabel = ROLE_DISPLAY[roleKey] || (item.role || item.category);
  const primaryTag = item.tags?.[0];
  const tagClass   = TAG_CLASS[primaryTag] || 'tc__tag--default';

  /* ── shared thumbnail ── */
  const thumb = (
    <div className="tc__thumb">
      <img src={cover} alt={item.title} loading="lazy" />
      {mode === 'view' && (
        <div className="tc__overlay">
          <div className="tc__play">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M3 2L11 7L3 12V2Z" fill="currentColor"/>
            </svg>
          </div>
        </div>
      )}
      {mode === 'edit' && (
        <div className="tc__badge-wrap">
          <span className={`tc__status tc__status--${item.status || 'draft'}`}>
            {item.status || 'draft'}
          </span>
        </div>
      )}
    </div>
  );

  /* ── shared body ── */
  const body = (
    <div className="tc__body">
      {primaryTag && (
        <span className={`tc__tag ${tagClass}`}>{TAG_TITLES[primaryTag] || primaryTag}</span>
      )}
      <p className="tc__title">{item.title}</p>
      {item.videoDescription && mode === 'view' && (
        <p className="tc__desc">{item.videoDescription}</p>
      )}
      <div className="tc__meta">
        {item.videoBy && <span className="tc__meta-text">{item.videoBy}</span>}
        {item.videoBy && roleLabel && <span className="tc__dot" aria-hidden="true" />}
        {roleLabel && <span className="tc__meta-text">{roleLabel}</span>}
      </div>
    </div>
  );

  /* ── edit mode ── */
  if (mode === 'edit') {
    return (
      <div className="tc">
        {thumb}
        {body}
        <div className="tc__actions">
          <button type="button" className="tc__btn" onClick={onEdit}>Edit</button>
          <button type="button" className="tc__btn tc__btn--danger" onClick={onDelete}>Delete</button>
        </div>
      </div>
    );
  }

  /* ── view mode ── */
  return (
    <Link href={href || `/tutorials/${item.id}`} className="tc">
      {thumb}
      {body}
    </Link>
  );
}
