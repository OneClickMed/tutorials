'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getTutorialRoles, getTutorialSteps, getWebLink, getYouTubeId, hasRoleVariations, ROLE_TITLES } from '../lib/oneclickmed/tutorial-details.js';
import styles from './tutorial-details.module.css';

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });

function ReferenceLink({ item, handoff = false }) {
  const href = getWebLink(item.href);
  if (!href) return null;
  if (href.startsWith('#')) return <a href={href}>{item.title}</a>;
  if (!href.startsWith('/')) return <a href={href}>{item.title}</a>;

  if (handoff && item.role) {
    const url = new URL(href, 'https://tutorials.invalid');
    if (/^\/tutorials\/[^/]+$/.test(url.pathname)) {
      url.searchParams.set('role', item.role);
      return <Link href={url.pathname + url.search + url.hash}>{item.title}</Link>;
    }
  }
  return <Link href={href}>{item.title}</Link>;
}

function ReferenceSection({ title, items, kind, introduction }) {
  const links = items?.filter((item) => item.title && getWebLink(item.href));
  if (!links?.length && !introduction) return null;
  return (
    <section className={kind === 'prerequisites' ? styles.prerequisites : styles.section}>
      <h2>{title}</h2>
      {introduction && <p className={styles.sectionIntro}>{introduction}</p>}
      {links?.length > 0 && <ul role="list" className={styles.links}>
        {links.map((item, index) => (
          <li key={index} className={kind === 'next' ? styles.handoff : undefined}>
            {kind === 'prerequisites' && <span className={styles.check} aria-hidden="true">✓</span>}
            <div>
              <ReferenceLink item={item} handoff={kind === 'next'} />
              {kind === 'next' && (item.role || item.area) && (
                <p className={styles.small}>{[ROLE_TITLES[item.role] || item.role, item.area].filter(Boolean).join(' · ')}</p>
              )}
            </div>
          </li>
        ))}
      </ul>}
    </section>
  );
}

function TutorialStep({ step, number, role, roles }) {
  const screenshot = step.screenshot;
  const src = getWebLink(screenshot?.src, { fragment: false });
  const roleInstructions = role && step.roleInstructions?.[role];
  const showRoleLabel = hasRoleVariations([step], roles);
  const references = step.references?.filter((item) => item.title && getWebLink(item.href));
  const heading = step.title === `Step ${number}` ? step.title : `${number}. ${step.title}`;
  return (
    <li className={styles.step} id={step.id} tabIndex={-1}>
      <h3>{heading}</h3>
      {step.instructions && <p className={styles.prose}>{step.instructions}</p>}
      {src && (
        <figure className={styles.screenshot}>
          {/* Tutorial screenshots can come from an author-provided URL. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={screenshot.alt || ''} loading="lazy" decoding="async" />
          {screenshot.caption && <figcaption className={styles.small}>{screenshot.caption}</figcaption>}
        </figure>
      )}
      {roleInstructions && (showRoleLabel ? (
        <div className={styles.roleNote}>
          <p className={styles.label}>{ROLE_TITLES[role] || role} instructions</p>
          <p className={styles.prose}>{roleInstructions}</p>
        </div>
      ) : <p className={styles.prose}>{roleInstructions}</p>)}
      {step.note?.text && (
        <aside className={styles.callout} data-type={step.note.type}>
          <strong>{step.note.type === 'warning' ? 'Warning' : step.note.type === 'tip' ? 'Tip' : 'Note'}</strong>
          <p className={styles.prose}>{step.note.text}</p>
        </aside>
      )}
      {references?.length > 0 && (
        <ul role="list" className={styles.links} aria-label="Step references">
          {references.map((item, index) => <li key={index}><ReferenceLink item={item} /></li>)}
        </ul>
      )}
    </li>
  );
}

function Feedback({ id }) {
  const [vote, setVote] = useState('');
  const key = 'tutorial-feedback:' + id;
  useEffect(() => {
    try { setVote(localStorage.getItem(key) || ''); } catch { /* Storage is optional. */ }
  }, [key]);

  function recordVote(value) {
    setVote(value);
    try { localStorage.setItem(key, value); } catch { /* The vote is kept for this view. */ }
  }

  return (
    <section className={styles.feedback} aria-label="Tutorial feedback">
      <div>
        <h2>Was this tutorial helpful?</h2>
        <p role="status" className={styles.small}>{vote ? 'Thanks for your feedback.' : ''}</p>
      </div>
      <div className={styles.feedbackChoices}>
        <button type="button" aria-pressed={vote === 'yes'} onClick={() => recordVote('yes')}>Yes</button>
        <button type="button" aria-pressed={vote === 'no'} onClick={() => recordVote('no')}>No</button>
      </div>
    </section>
  );
}

function ContentsLinks({ steps, expectedResult }) {
  return (
    <>
      <ol className={styles.contents}>
        {steps.map((step) => (
          <li key={step.id}><a href={'#' + step.id}>{step.title}</a></li>
        ))}
      </ol>
      {expectedResult && <a href="#expected-result">Expected result</a>}
    </>
  );
}

function TutorialArticle({ tutorial, initialRole }) {
  const roles = getTutorialRoles(tutorial);
  const steps = getTutorialSteps(tutorial).map((step, index) => {
    const instructions = step.instructions?.trim();
    if (step.title === `Step ${index + 1}` && instructions && !instructions.includes('\n')) {
      return { ...step, title: instructions, instructions: '' };
    }
    return step;
  });
  const [selectedRole, setSelectedRole] = useState(initialRole);
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);
  const activeRole = roles.includes(selectedRole) ? selectedRole : roles[0];
  const showRoleSelector = hasRoleVariations(steps, roles);
  const showContents = tutorial.showTableOfContents ??
    (steps.length >= 4 || (steps.length >= 3 && (showRoleSelector || steps.some((step) => step.screenshot?.src))));
  const description = tutorial.videoDescription;
  const area = tutorial.subTopic || tutorial.product;
  const areaHref = '/tutorials?' + new URLSearchParams(tutorial.subTopic ? { area } : { product: area });
  const videoLink = getWebLink(tutorial.videoLink, { local: false, fragment: false });
  const videoId = getYouTubeId(videoLink);
  const updated = new Date(tutorial.updatedAtMs || tutorial.createdAtMs || NaN);
  const wordCount = [description, tutorial.beforeYouStart, tutorial.expectedResult, ...steps.flatMap((step) => [
    step.title, step.instructions, activeRole && step.roleInstructions?.[activeRole], step.note?.text,
  ])].filter(Boolean).join(' ').match(/\S+/g)?.length || 0;

  return (
    <article className={styles.article}>
      <header className={styles.header}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <ol role="list">
            <li><Link href="/tutorials">Home</Link></li>
            {area && <li><Link href={areaHref}>{area}</Link></li>}
            <li aria-current="page">{tutorial.title}</li>
          </ol>
        </nav>
        <h1>{tutorial.title}</h1>
        {description && <p className={styles.description}>{description}</p>}
        <ul role="list" className={styles.metadata} aria-label="Tutorial information">
          {area && <li>Area <Link href={areaHref}>{area}</Link></li>}
          {wordCount > 0 && <li>{Math.max(1, Math.ceil(wordCount / 200))} min read</li>}
          {!Number.isNaN(updated.getTime()) && (
            <li>Last updated <time dateTime={updated.toISOString()}>{dateFormat.format(updated)}</time></li>
          )}
          {tutorial.subTopic && tutorial.product && <li>{tutorial.product}</li>}
          {tutorial.status && tutorial.status !== 'published' && <li className={styles.status}>{tutorial.status}</li>}
        </ul>
      </header>

      {showRoleSelector ? (
        <fieldset className={styles.roles}>
          <legend className={styles.label}>View instructions by role</legend>
          <div className={styles.roleChoices}>
            {roles.map((role) => (
              <label key={role} className={styles.roleChoice}>
                <input type="radio" name="tutorial-role" value={role} checked={activeRole === role}
                  onChange={() => setSelectedRole(role)} />
                <span>{ROLE_TITLES[role] || role}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : roles.length > 0 && (
        <div className={styles.roles}>
          <p className={styles.label}>{roles.length === 1 ? 'Applicable role' : 'Applicable roles'}</p>
          <ul role="list" className={styles.roleChoices}>
            {roles.map((role) => <li key={role} className={styles.roleBadge}>{ROLE_TITLES[role] || role}</li>)}
          </ul>
        </div>
      )}

      <ReferenceSection
        title={tutorial.beforeYouStart ? 'Before you start' : 'Prerequisites'}
        items={tutorial.prerequisites}
        kind="prerequisites"
        introduction={tutorial.beforeYouStart}
      />

      {videoLink && (
        <section className={styles.section}>
          <h2>Video walkthrough</h2>
          {tutorial.videoBy && <p className={styles.small}>Presented by {tutorial.videoBy}</p>}
          {videoId ? (
            <div className={styles.video}>
              <iframe
                src={'https://www.youtube-nocookie.com/embed/' + videoId + '?rel=0'}
                title={'Video walkthrough for ' + tutorial.title}
                loading="lazy"
                allow="encrypted-media; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          ) : <a href={videoLink}>Watch video</a>}
        </section>
      )}

      <div className={styles.readingLayout} data-contents={showContents && steps.length > 0}>
        {showContents && steps.length > 0 && (
          <div className={styles.contentsPanel}>
            <nav className={styles.desktopContents} aria-labelledby="tutorial-contents">
              <h2 id="tutorial-contents">On this page</h2>
              <ContentsLinks steps={steps} expectedResult={tutorial.expectedResult} />
            </nav>
            <details className={styles.mobileContents}>
              <summary>On this page</summary>
              <nav aria-label="On this page">
                <ContentsLinks steps={steps} expectedResult={tutorial.expectedResult} />
              </nav>
            </details>
          </div>
        )}
        <div className={styles.readingBody}>
          {steps.length > 0 && (
            <section className={styles.section}>
              <h2>Walkthrough</h2>
              <ol role="list" className={styles.walkthrough}>
                {steps.map((step, index) => (
                  <TutorialStep key={step.id} step={step} number={index + 1} role={activeRole} roles={roles} />
                ))}
              </ol>
            </section>
          )}

          {tutorial.expectedResult && (
            <section className={styles.result} id="expected-result" tabIndex={-1}>
              <span className={styles.resultIcon} aria-hidden="true">✓</span>
              <div>
                <h2>Expected result</h2>
                <p className={styles.prose}>{tutorial.expectedResult}</p>
              </div>
            </section>
          )}

          <ReferenceSection title="Troubleshooting" items={tutorial.troubleshooting} />
          <ReferenceSection title="Next steps" items={tutorial.nextSteps} kind="next" />
          <ReferenceSection title="Related tutorials" items={tutorial.relatedTutorials} />
          {tutorial.feedbackEnabled && <Feedback id={tutorial.id} />}
        </div>
      </div>
    </article>
  );
}

export default function TutorialDetails({ id, initialRole }) {
  const [tutorial, setTutorial] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function loadTutorial() {
      try {
        const response = await fetch('/api/tutorials/' + encodeURIComponent(id), { signal: controller.signal });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || !payload.ok || !payload.tutorial) {
          throw new Error(payload.error || 'Unable to load this tutorial.');
        }
        if (!controller.signal.aborted) setTutorial(payload.tutorial);
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure.message || 'Unable to load this tutorial.');
      }
    }
    loadTutorial();
    return () => controller.abort();
  }, [id]);

  return (
    <main className="ocm-main">
      <div className={styles.scroll}>
        <div className={styles.shell}>
          <div className={styles.repository}>
            <Link href="/tutorials" className={styles.brand} aria-label="OneClickMed tutorial repository">
              <Image src="/oneclickmed-wordmark.svg" alt="" width={132} height={27} />
              <span>Tutorial Repository</span>
            </Link>
            <Link href="/tutorials#tutorial-search" className={styles.search}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" />
              </svg>
              <span>Search<span className={styles.searchSuffix}> tutorials</span></span>
            </Link>
          </div>
          {tutorial ? <TutorialArticle key={JSON.stringify(initialRole ?? null)} tutorial={tutorial} initialRole={initialRole} />
            : error ? <div className={styles.loadState} role="alert"><p>{error}</p><Link href="/tutorials">Browse tutorials</Link></div>
              : <p className={styles.loadState} role="status">Loading tutorial…</p>}
        </div>
      </div>
    </main>
  );
}
