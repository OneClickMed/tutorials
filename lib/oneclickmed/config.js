export const TUTORIAL_ROLES = ['front_desk', 'admin', 'doctor', 'nurse', 'billing', 'lab', 'pharmacy', 'operations'];

export const PRODUCT_OPTIONS = ['Beta Health', 'Digital Health EHR'];
export const STATUS_OPTIONS = ['draft', 'published'];

function normalize(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function toSlug(value) {
  return normalize(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function normalizeTags(rawTags) {
  const values = Array.isArray(rawTags)
    ? rawTags
    : normalize(rawTags)
      ? normalize(rawTags).split(',')
      : [];

  const set = new Set();
  for (const value of values) {
    const v = normalize(value).toLowerCase().replace(/[^a-z0-9_\s-]/g, '').replace(/\s+/g, '_');
    if (v) set.add(v);
  }
  return [...set];
}

export function validateTutorialPayload(payload = {}) {
  const title = normalize(payload.title);
  const videoLink = normalize(payload.videoLink);
  const videoDescription = normalize(payload.videoDescription);
  const videoBy = normalize(payload.videoBy);
  const body = normalize(payload.body);
  const subTopic = normalize(payload.subTopic);
  const role = normalize(payload.role || payload.category).toLowerCase();
  const product = normalize(payload.product) || PRODUCT_OPTIONS[0];
  const status = normalize(payload.status).toLowerCase() || 'draft';
  const tags = normalizeTags(payload.tags);

  const errors = [];

  if (!title) errors.push('title is required');
  if (!videoLink) errors.push('videoLink is required');
  if (!videoDescription) errors.push('videoDescription is required');
  if (!videoBy) errors.push('videoBy is required');
  if (!body) errors.push('body is required');
  if (!role) errors.push('role is required');
  if (role && !TUTORIAL_ROLES.includes(role)) {
    errors.push(`role must be one of: ${TUTORIAL_ROLES.join(', ')}`);
  }
  if (product && !PRODUCT_OPTIONS.includes(product)) {
    errors.push(`product must be one of: ${PRODUCT_OPTIONS.join(', ')}`);
  }
  if (status && !STATUS_OPTIONS.includes(status)) {
    errors.push(`status must be one of: ${STATUS_OPTIONS.join(', ')}`);
  }

  return {
    errors,
    data: {
      title,
      slug: toSlug(title),
      videoLink,
      videoDescription,
      videoBy,
      body,
      subTopic,
      role,
      product,
      status,
      tags,
    },
  };
}
