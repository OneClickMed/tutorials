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

const COVER_COLORS = ['ice', 'salmon', 'yellow', 'navy', 'lavender'];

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

function getCoverColor(topic) {
  let hash = 0;
  for (const character of topic.trim().toLowerCase()) {
    hash = (Math.imul(hash, 31) + character.codePointAt(0)) >>> 0;
  }
  return COVER_COLORS[hash % COVER_COLORS.length];
}

/* ─────────────────────────────────────────────────────────────────────────
   Component
───────────────────────────────────────────────────────────────────────── */
export default function TutorialCard({ item, mode = 'view', href, onEdit, onDelete }) {
  const roleKey   = normalizeRole(item.role || item.category);
  const roleLabel = ROLE_DISPLAY[roleKey] || (item.role || item.category);
  const primaryTag = item.tags?.[0];
  const tagClass   = TAG_CLASS[primaryTag] || 'tc__tag--default';

  const topic = item.subTopic?.trim();
  const coverColor = getCoverColor(topic || roleLabel || item.title || '');

  const thumb = (
    <div className={`tc__thumb tc__thumb--${coverColor}`}>
      {topic && <p className="tc__cover-topic">{topic}</p>}
      {mode === 'view' && item.videoLink && (
        <div className="tc__play">
          <span className="sr-only">Includes video</span>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M3 2L11 7L3 12V2Z" fill="currentColor" />
          </svg>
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
          <Link href={href || `/tutorials/${item.id}`} className="tc__btn">View</Link>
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
