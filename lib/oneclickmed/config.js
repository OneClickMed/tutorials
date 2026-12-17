import { getWebLink, ROLE_TITLES } from './tutorial-details.js';

export const TUTORIAL_ROLES = Object.keys(ROLE_TITLES);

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

function normalizeRole(value) {
  return normalize(value).toLowerCase();
}

function normalizeLinks(items, field, errors) {
  if (items == null) return [];
  if (!Array.isArray(items)) {
    errors.push(field + ' must be a list');
    return [];
  }

  return items.map((item, index) => {
    const title = normalize(item?.title);
    const href = getWebLink(normalize(item?.href));
    const role = normalizeRole(item?.role);
    const area = normalize(item?.area);
    if (!title || !href) errors.push(`${field} ${index + 1} needs a title and valid link`);
    if (role && !TUTORIAL_ROLES.includes(role)) errors.push(`${field} ${index + 1} has an invalid role`);
    return { title, href, ...(role && { role }), ...(area && { area }) };
  });
}

function normalizeSteps(items, roles, errors) {
  if (items == null) return [];
  if (!Array.isArray(items)) {
    errors.push('steps must be a list');
    return [];
  }

  const ids = new Set();
  return items.map((item, index) => {
    const title = normalize(item?.title);
    const instructions = normalize(item?.instructions);
    const id = normalize(item?.id) || `step-${index + 1}`;
    const path = `Step ${index + 1}`;
    if (!title) errors.push(path + ' needs a title');
    if (!instructions) errors.push(path + ' needs shared instructions');
    if (!/^step-[\w-]+$/.test(id) || ids.has(id)) errors.push(path + ' needs a unique step ID');
    ids.add(id);

    const imageUrl = normalize(item?.screenshot?.src);
    const src = getWebLink(imageUrl, { fragment: false });
    const alt = normalize(item?.screenshot?.alt);
    const caption = normalize(item?.screenshot?.caption);
    if ((imageUrl || alt || caption) && (!src || !alt)) {
      errors.push(path + ' screenshot needs a valid URL and alternative text');
    }

    const roleInstructions = Object.fromEntries(roles
      .map((role) => [role, normalize(item?.roleInstructions?.[role])])
      .filter(([, text]) => text));
    const noteText = normalize(item?.note?.text);
    const noteType = normalize(item?.note?.type);
    const references = normalizeLinks(item?.references, path + ' reference', errors);

    return {
      id,
      title,
      instructions,
      ...(src && { screenshot: { src, alt, caption } }),
      roleInstructions,
      ...(noteText && {
        note: { type: ['note', 'tip', 'warning'].includes(noteType) ? noteType : 'note', text: noteText },
      }),
      references,
    };
  });
}

export function validateTutorialPayload(payload = {}) {
  const title = normalize(payload.title);
  const videoLink = normalize(payload.videoLink);
  const videoDescription = normalize(payload.videoDescription);
  const videoBy = normalize(payload.videoBy);
  const body = normalize(payload.body);
  const subTopic = normalize(payload.subTopic);
  const legacyRole = normalizeRole(payload.role || payload.category);
  const roleValues = Array.isArray(payload.roles) ? payload.roles : legacyRole ? [legacyRole] : [];
  const roles = [...new Set(roleValues.map(normalizeRole).filter(Boolean))];
  const role = roles.includes(legacyRole) ? legacyRole : roles[0] || '';
  const product = normalize(payload.product) || PRODUCT_OPTIONS[0];
  const status = normalize(payload.status).toLowerCase() || 'draft';
  const tags = normalizeTags(payload.tags);
  const expectedResult = normalize(payload.expectedResult);
  const beforeYouStart = normalize(payload.beforeYouStart);
  const errors = [];

  const steps = normalizeSteps(payload.steps, roles, errors);
  const prerequisites = normalizeLinks(payload.prerequisites, 'Prerequisite', errors);
  const troubleshooting = normalizeLinks(payload.troubleshooting, 'Troubleshooting entry', errors);
  const nextSteps = normalizeLinks(payload.nextSteps, 'Next step', errors);
  const relatedTutorials = normalizeLinks(payload.relatedTutorials, 'Related tutorial', errors);

  if (!title) errors.push('title is required');
  if (videoLink && !getWebLink(videoLink, { local: false, fragment: false })) errors.push('videoLink must be an HTTP(S) URL');
  if (!videoDescription) errors.push('description is required');
  if (!steps.length && !body) errors.push('Provide at least one walkthrough step or written instructions');
  if (payload.roles != null && !Array.isArray(payload.roles)) errors.push('roles must be a list');
  if (roles.some((value) => !TUTORIAL_ROLES.includes(value))) {
    errors.push(`Roles must be one of: ${TUTORIAL_ROLES.join(', ')}`);
  }
  if (!PRODUCT_OPTIONS.includes(product)) {
    errors.push(`product must be one of: ${PRODUCT_OPTIONS.join(', ')}`);
  }
  if (!STATUS_OPTIONS.includes(status)) {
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
      roles,
      product,
      status,
      tags,
      steps,
      prerequisites,
      beforeYouStart,
      expectedResult,
      troubleshooting,
      nextSteps,
      relatedTutorials,
      feedbackEnabled: payload.feedbackEnabled === true,
      showTableOfContents: typeof payload.showTableOfContents === 'boolean' ? payload.showTableOfContents : null,
    },
  };
}
