export const ROLE_TITLES = {
  front_desk: 'Front Desk',
  admin: 'Administrator',
  doctor: 'Doctor',
  nurse: 'Nurse',
  billing: 'Billing',
  lab: 'Lab Scientist',
  pharmacy: 'Pharmacist',
  operations: 'Operations',
};

export function getTutorialRoles(tutorial) {
  const legacyRole = tutorial.role || tutorial.category;
  return tutorial.roles?.length ? tutorial.roles : legacyRole ? [legacyRole] : [];
}

function completeLegacyStep(step, index) {
  const title = step.title?.trim();
  const instructions = step.instructions?.trim();
  if (title && instructions) return step;

  return {
    ...step,
    title: `Step ${index + 1}`,
    instructions: instructions || title || '',
  };
}

export function getTutorialSteps(tutorial) {
  if (tutorial.steps?.length) return tutorial.steps.map(completeLegacyStep);

  const body = tutorial.body?.trim();
  if (!body) return [];
  const numbered = [...body.matchAll(/^\s*(\d+)[.)][ \t]+([^\r\n]+)$/gm)];
  if (numbered.length < 2 || numbered[0].index !== 0 ||
      !numbered.every((match, index) => Number(match[1]) === index + 1)) {
    return [{ id: 'step-1', title: 'Follow the instructions', instructions: body }];
  }

  return numbered.map((match, index) => completeLegacyStep({
    id: 'step-' + (index + 1),
    title: match[2].trim(),
    instructions: body.slice(match.index + match[0].length, numbered[index + 1]?.index).trim(),
  }, index));
}

export function hasRoleVariations(steps, roles) {
  return roles.length > 1 && steps.some((step) =>
    new Set(roles.map((role) => step.roleInstructions?.[role]?.trim() || '')).size > 1
  );
}

export function getWebLink(value, { local = true, fragment = true } = {}) {
  if (typeof value !== 'string' || /[\s\\]/.test(value)) return '';
  if (fragment && /^#[\w-]+$/.test(value)) return value;
  if (local && /^\/(?!\/)/.test(value)) return value;
  if (!/^https?:\/\//i.test(value)) return '';
  try {
    const url = new URL(value);
    return url.username || url.password ? '' : url.href;
  } catch {
    return '';
  }
}

export function getYouTubeId(value) {
  const link = getWebLink(value, { local: false, fragment: false });
  if (!link) return '';
  const url = new URL(link);
  const host = url.hostname.replace(/^(www|m)\./, '');
  const [, type, key] = url.pathname.split('/');
  const id = host === 'youtu.be' ? type
    : host === 'youtube.com' || host === 'youtube-nocookie.com'
      ? type === 'watch' ? url.searchParams.get('v') : ['embed', 'shorts', 'live'].includes(type) ? key : ''
      : '';
  return /^[\w-]{11}$/.test(id || '') ? id : '';
}
