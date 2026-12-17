'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import TutorialCard from '../../components/tutorial-card.jsx';
import { getTutorialRoles } from '../../lib/oneclickmed/tutorial-details.js';

const ROLES = ['','front_desk','admin','doctor','nurse','billing','lab','pharmacy','operations'];
const PRODUCT_OPTIONS = ['', 'Beta Health', 'Digital Health EHR'];

const ROLE_TITLES = {
  front_desk: 'Front Desk',
  admin: 'Admin',
  doctor: 'Doctor',
  nurse: 'Nurse',
  billing: 'Billing',
  lab: 'Lab Scientist',
  pharmacy: 'Pharmacist',
  operations: 'Operations',
};

function getRoleTitle(role) {
  return ROLE_TITLES[role] || role;
}

function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-thumb skeleton-pulse" />
      <div className="skeleton-body">
        <div className="skeleton-tag skeleton-pulse" />
        <div className="skeleton-title skeleton-pulse" />
        <div className="skeleton-desc skeleton-pulse" />
        <div className="skeleton-meta skeleton-pulse" />
      </div>
    </div>
  );
}

function TutorialsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [allItems, setAllItems] = useState([]);
  const activeRequest = useRef(null);

  const [query, setQuery] = useState('');
  const [role, setRole] = useState(searchParams.get('role') || '');
  const [tag, setTag] = useState('');
  const [product, setProduct] = useState(searchParams.get('product') || '');
  const area = searchParams.get('area') || '';

  // Filtered view — pure client-side, no re-fetch
  const items = allItems.filter((item) => {
    if (role && !getTutorialRoles(item).some((value) => value.toLowerCase() === role)) return false;
    if (area && (item.subTopic || '').toLowerCase() !== area.toLowerCase()) return false;
    if (product && item.product !== product) return false;
    if (tag && !(item.tags || []).includes(tag)) return false;
    return true;
  });

  useEffect(() => {
    setRole(searchParams.get('role') || '');
    setProduct(searchParams.get('product') || '');
  }, [searchParams]);

  const fetchByQuery = useCallback(async (q, scope = area) => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setBusy(true);
    setError('');
    const qs = new URLSearchParams();
    if (q) qs.set('query', q);
    if (scope) qs.set('area', scope);
    qs.set('status', 'published');
    qs.set('limit', '50');
    try {
      const res = await fetch(`/api/tutorials?${qs}`, { signal: controller.signal });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.ok) throw new Error(payload?.error || 'Unable to load tutorials');
      if (!controller.signal.aborted) setAllItems(payload.tutorials || []);
    } catch (e) {
      if (!controller.signal.aborted) setError(e.message || 'Unable to load tutorials');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setBusy(false);
      }
    }
  }, [area]);

  useEffect(() => {
    fetchByQuery('');
    return () => activeRequest.current?.abort();
  }, [fetchByQuery]);

  function clearClientFilters() {
    setRole('');
    setProduct('');
    setTag('');
    router.replace('/tutorials');
  }

  function handleSearch(e) {
    e?.preventDefault();
    setRole('');
    setProduct('');
    setTag('');
    fetchByQuery(query);
  }
  function handleKeyDown(e) { if (e.key === 'Enter') handleSearch(); }

  const activeFilters = [role, product, area].filter(Boolean);

  function clearArea() {
    const params = new URLSearchParams(searchParams);
    params.delete('area');
    router.replace(params.size ? '/tutorials?' + params : '/tutorials');
  }

  return (
    <main className="ocm-main">
      <div className="tutorials-page">

        {/* Header */}
        <div className="tutorials-header">
          <div className="tutorials-header__breadcrumb">Tutorials</div>
          <h1 className="tutorials-header__title">
            {area || (role ? `${getRoleTitle(role)} tutorials` : 'All tutorials')}
          </h1>
          {!loading && (
            <p className="tutorials-header__count">
              {busy ? 'Searching…' : `${items.length} ${items.length === 1 ? 'tutorial' : 'tutorials'}`}
            </p>
          )}
        </div>

        {/* Search + Filters */}
        <div className="tutorials-filters">
          <div className='s-container'>

         
          <div className="tutorials-search">
            <svg className="tutorials-search__icon" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.3"/>
              <path d="M10.5 10.5L13 13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
            <input
              id="tutorial-search"
              className="tutorials-search__input"
              type="text"
              placeholder="Search by title, topic, or role…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="Search tutorials"
            />
            {query && (
              <button
                className="tutorials-search__clear"
                type="button"
                onClick={() => { setQuery(''); fetchByQuery(''); }}
                aria-label="Clear search"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2 2L10 10M10 2L2 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            )}


          </div>
          <div>
              <button
              type="button"
              className="tutorials-search-btn"
              onClick={handleSearch}
              disabled={busy}
            >
              {busy ? (
                <span className="tutorials-search-btn__spinner" aria-hidden="true" />
              ) : 'Search'}
            </button>
          </div>
           </div>

          <div className="tutorials-filter-row">
            <div className="tutorials-filter-group">
              <label className="sr-only" htmlFor="tutorial-role-filter">Filter by role</label>
              <select
                id="tutorial-role-filter"
                name="role"
                className="tutorials-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r ? getRoleTitle(r) : 'All roles'}</option>
                ))}
              </select>

              <label className="sr-only" htmlFor="tutorial-product-filter">Filter by product</label>
              <select
                id="tutorial-product-filter"
                name="product"
                className="tutorials-select"
                value={product}
                onChange={(e) => setProduct(e.target.value)}
              >
                {PRODUCT_OPTIONS.map((p) => (
                  <option key={p} value={p}>{p || 'All products'}</option>
                ))}
              </select>
            </div>


          </div>

          {/* Active filter pills */}
          {activeFilters.length > 0 && (
            <div className="tutorials-active-filters">
              {role && (
                <button
                  className="tutorials-filter-pill"
                  type="button"
                  onClick={() => setRole('')}
                >
                  {getRoleTitle(role)}
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                    <path d="M2 2L8 8M8 2L2 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </button>
              )}
              {product && (
                <button
                  className="tutorials-filter-pill"
                  type="button"
                  onClick={() => setProduct('')}
                >
                  {product}
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                    <path d="M2 2L8 8M8 2L2 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </button>
              )}
              <button
                className="tutorials-clear-all"
                type="button"
                onClick={clearClientFilters}
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Results */}
        <div className="tutorials-results">
          {error && (
            <div className="tutorials-error">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M8 5v3.5M8 10.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              {error}
            </div>
          )}

          {(loading || busy) && !error && (
            <div className="tutorials-list" aria-busy="true" aria-label="Loading tutorials">
              {Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          )}

          {!loading && !busy && !error && items.length > 0 && (
            <div className="tutorials-list">
              {items.map((item) => (
                <TutorialCard key={item.id} item={item} mode="view" />
              ))}
            </div>
          )}

          {!loading && !busy && !error && items.length === 0 && (
            <div className="tutorials-empty">
              <div className="tutorials-empty__icon" aria-hidden="true">
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                  <rect x="4" y="6" width="24" height="20" rx="3" stroke="currentColor" strokeWidth="1.3"/>
                  <path d="M4 12h24" stroke="currentColor" strokeWidth="1.3"/>
                  <path d="M12 19h8M12 23h5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                </svg>
              </div>
              <p className="tutorials-empty__title">No tutorials found</p>
              <p className="tutorials-empty__sub">Try adjusting your filters or search terms</p>
              {activeFilters.length > 0 && (
                <button
                  className="tutorials-empty__reset"
                  type="button"
                  onClick={() => { clearClientFilters(); setQuery(''); fetchByQuery(''); }}
                >
                  Reset filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default function TutorialsPage() {
  return (
    <Suspense fallback={<main className="ocm-main"><div className="tutorials-page"><p className="tutorials-header__count">Loading tutorials…</p></div></main>}>
      <TutorialsPageContent />
    </Suspense>
  );
}
