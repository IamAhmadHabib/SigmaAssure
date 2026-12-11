import {
  ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, CircleAlert,
  CircleHelp, Database, FileCode2, FilePlus2, FileUp, Fingerprint, FlaskConical, GitCompareArrows,
  LoaderCircle, Pencil, Search, ShieldCheck, X,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { api } from './api'
import type { Outcome, RuleDetail, RulePage, RuleSummary } from './api'
import { LibraryOverview } from './LibraryOverview'
import { RuleHistory } from './RuleHistory'
import type { EditorMode } from './RuleEditorDialog'
import { Diagnostics, OutcomeBadge, ValidationStages } from './Validation'

const RuleEditorDialog = lazy(() => import('./RuleEditorDialog'))
const RevisionCompareDialog = lazy(() => import('./RevisionCompareDialog'))
const RuleStudio = lazy(() => import('./RuleStudio'))
const PAGE_SIZE = 15
const filters = [
  { key: 'all', label: 'All rules' }, { key: 'eligible', label: 'Profile ready' },
  { key: 'excluded', label: 'Outside profile' }, { key: 'invalid', label: 'Invalid' },
] as const
type Filter = Outcome | 'all'
type DialogMode = EditorMode | { kind: 'compare'; rule: RuleDetail; before: number }
type StudioRoute = { ruleId?: string }

const formatter = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

function currentStudioRoute(): StudioRoute | null {
  const route = /^#studio(?:\/([a-f0-9-]{36}))?$/i.exec(window.location.hash)
  return route ? { ruleId: route[1] } : null
}

export function App() {
  const main = useRef<HTMLElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const inspector = useRef<HTMLElement>(null)
  const bannerTimer = useRef<number | undefined>(undefined)
  const [page, setPage] = useState<RulePage>()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [offset, setOffset] = useState(0)
  const [refresh, setRefresh] = useState(0)
  const [loading, setLoading] = useState(true)
  const [failure, setFailure] = useState('')
  const [selected, setSelected] = useState<string>()
  const [detail, setDetail] = useState<RuleDetail>()
  const [detailError, setDetailError] = useState('')
  const [inspectorTab, setInspectorTab] = useState<'validation' | 'source' | 'history'>('validation')
  const [dialogMode, setDialogMode] = useState<DialogMode | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [studio, setStudio] = useState(currentStudioRoute)
  const [profileOpen, setProfileOpen] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setLoading(true)
      setFailure('')
      void api.list(query, filter, PAGE_SIZE, offset, controller.signal)
        .then(result => { if (!controller.signal.aborted) setPage(result) })
        .catch(error => { if (!controller.signal.aborted) setFailure(error.message) })
        .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    }, query ? 160 : 0)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [query, filter, offset, refresh])

  useEffect(() => {
    if (!selected) return
    const controller = new AbortController()
    void api.rule(selected, controller.signal)
      .then(result => {
        if (controller.signal.aborted) return
        setDetail(result)
        setDetailError('')
      })
      .catch(error => { if (!controller.signal.aborted) setDetailError(error.message) })
    return () => controller.abort()
  }, [selected, refresh])

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !dialogMode && !studio) {
        event.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [dialogMode, studio])

  useEffect(() => {
    function navigate() {
      setStudio(currentStudioRoute())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    document.title = `SigmaAssure · ${studio ? 'Rule Studio' : 'Rule Library'}`
  }, [studio])

  useEffect(() => {
    if (profileOpen && !studio && !selected) focusInspector()
  }, [profileOpen, selected, studio])

  useEffect(() => () => window.clearTimeout(bannerTimer.current), [])

  function changeFilter(next: Filter) {
    setFilter(next)
    setOffset(0)
  }

  function inspect(rule: RuleSummary) {
    setProfileOpen(false)
    if (selected !== rule.id) {
      setDetail(undefined)
      setDetailError('')
      setInspectorTab('validation')
      setSelected(rule.id)
    }
    if (window.matchMedia('(max-width: 1040px)').matches) {
      window.requestAnimationFrame(() => inspector.current?.scrollIntoView({ block: 'nearest' }))
    }
  }

  function focusInspector() {
    inspector.current?.scrollIntoView({ block: 'nearest' })
    inspector.current?.focus({ preventScroll: true })
  }

  function openProfile() {
    if (studio) window.location.hash = 'library'
    setSelected(undefined)
    setProfileOpen(true)
    if (profileOpen && !studio) focusInspector()
  }

  function onSaved(rule: RuleDetail, created: boolean) {
    const kind = dialogMode?.kind
    setDialogMode(null)
    setQuery('')
    changeFilter('all')
    setSelected(rule.id)
    setProfileOpen(false)
    setDetail(rule)
    setDetailError('')
    setInspectorTab(kind === 'edit' ? 'history' : 'validation')
    setRefresh(current => current + 1)
    if (kind === 'edit') setAnnouncement('Revision ' + rule.revision.number + (created ? ' saved.' : ' is already saved.'))
    else if (kind === 'create') setAnnouncement(created ? 'Rule created.' : 'This rule was already saved.')
    else setAnnouncement(created ? 'Rule imported and recorded.' : 'This source is already imported. Showing its latest revision.')
    window.clearTimeout(bannerTimer.current)
    bannerTimer.current = window.setTimeout(() => setAnnouncement(''), 4800)
  }

  const records = failure ? [] : page?.items ?? []
  const counts = page?.counts
  const showEmpty = !loading && !failure && !records.length
  const detailShown = detail?.id === selected ? detail : undefined
  const showInspector = !!selected || profileOpen

  return <div className="app-shell">
    <a href="#main" className="skip-link" onClick={event => { event.preventDefault(); main.current?.focus() }}>Skip to content</a>
    <aside className="sidebar" aria-label="Workspace navigation">
      <a className="brand" href="#library" aria-label="SigmaAssure home">
        <span className="brand-mark"><span>Σ</span></span>
        <span className="brand-label">SigmaAssure<small>Detection engineering</small></span>
      </a>
      <div className="side-body">
        <div className="nav-caption">Workspace</div>
        <nav>
          <a href="#library" className="nav-item" aria-current={!studio ? 'page' : undefined}><Database size={16} /> Rule Library</a>
          <a href="#studio" className="nav-item" aria-current={studio ? 'page' : undefined}><FlaskConical size={16} /> Rule Studio</a>
          <button type="button" className="nav-item" onClick={openProfile}><Fingerprint size={16} /> Validation profile</button>
        </nav>
      </div>
      <div className="side-footer">
        <div className="host-note"><i /> Local workspace</div>
      </div>
    </aside>

    <main id="main" ref={main} tabIndex={-1} className="workspace">
      <header className="topbar">
        <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14}/><strong>{studio ? 'Rule Studio' : 'Rule Library'}</strong></div>
        <a href="/docs" target="_blank" rel="noreferrer" className="help-link"><CircleHelp size={16} /><span>API docs</span><ArrowUpRight size={12} /></a>
      </header>

      {studio ? <Suspense fallback={<p className="content" role="status">Loading Rule Studio…</p>}>
        <RuleStudio key={studio.ruleId ?? 'demo'} ruleId={studio.ruleId} revisionRefresh={refresh}
          onEdit={rule => setDialogMode({ kind: 'edit', rule })} />
      </Suspense> : <div className="content">
        <section className="workspace-title library-title" aria-labelledby="library-title">
          <div>
            <h1 id="library-title">Rule Library</h1>
            <p>Browse Sigma rules and check the latest saved validation results.</p>
          </div>
          <div className="intro-actions">
            <button type="button" className="button secondary intro-action" onClick={() => setDialogMode({ kind: 'import' })}>
              <FileUp size={17} /> Import rule
            </button>
            <button type="button" className="button primary intro-action" onClick={() => setDialogMode({ kind: 'create' })}>
              <FilePlus2 size={17} /> New rule
            </button>
          </div>
        </section>

        <LibraryOverview page={failure ? undefined : page} filter={filter} onFilter={changeFilter} failed={!!failure} />

        <div className={'workbench' + (showInspector ? ' with-inspector' : '')}>
          <section className="panel collection" aria-label="Saved rules">
            <div className="collection-toolbar">
              <div className="segmented" role="group" aria-label="Filter by outcome">
                {filters.map(item => <button key={item.key} type="button" aria-pressed={filter === item.key}
                  onClick={() => changeFilter(item.key)}>{item.label}
                  {counts && <span>{counts[item.key === 'all' ? 'total' : item.key]}</span>}
                </button>)}
              </div>
              <label className="search">
                <Search size={15} /><span className="sr-only">Search rules</span>
                <input ref={search} value={query} maxLength={180}
                  onChange={event => { setQuery(event.target.value); setOffset(0) }} placeholder="Search rules…" />
                {query ? <button type="button" aria-label="Clear search" onClick={() => { setQuery(''); setOffset(0) }}><X size={14}/></button>
                  : <kbd>Ctrl K</kbd>}
              </label>
            </div>
            <div className="table-wrap" aria-busy={loading}>
              <table className="library-table">
                <thead><tr><th scope="col">Rule</th><th scope="col">Validation</th>
                  <th scope="col" className="revision-column">Revision</th><th scope="col" className="updated-column">Updated</th></tr></thead>
                <tbody>
                  {records.map(rule => <tr key={rule.id} className={selected === rule.id ? 'selected' : ''}
                    onClick={() => inspect(rule)}>
                    <td>
                      <button type="button" className="rule-button" onClick={event => { event.stopPropagation(); inspect(rule) }}>
                        <span className="file-icon"><FileCode2 size={17} /></span>
                        <span><strong>{rule.validation.title || rule.filename}</strong><small>{rule.filename}</small></span>
                      </button>
                    </td>
                    <td><OutcomeBadge status={rule.validation.status} /></td>
                    <td className="revision-column"><span className="table-revision">Rev {rule.revision.number}</span></td>
                    <td className="updated-column date">{formatter.format(new Date(rule.revision.saved_at))}</td>
                  </tr>)}
                </tbody>
              </table>
              {loading && !records.length && <div className="empty-state compact" role="status">Loading rules…</div>}
              {failure && <div className="empty-state compact" role="alert"><CircleAlert size={22} /><p>{failure}</p>
                <button className="button secondary" type="button" onClick={() => setRefresh(current => current + 1)}>Retry</button></div>}
              {showEmpty && (query || filter !== 'all' ? <div className="empty-state compact">
                <Search size={23} /><h3>No matching rules</h3><p>Try a different search or clear the outcome filter.</p>
                <button type="button" className="button secondary" onClick={() => { setQuery(''); changeFilter('all') }}>Clear filters</button>
              </div> : <div className="empty-state">
                <span className="empty-mark" aria-hidden="true"><Database size={22} strokeWidth={1.6} /></span>
                <h3>No rules yet</h3>
                <p>Import an existing rule or try the bundled training example.</p>
                <div className="empty-actions">
                  <button type="button" className="button secondary" onClick={() => setDialogMode({ kind: 'sample' })}><FileCode2 size={15}/> Try a sample</button>
                  <a href="#studio" className="button text">Open instructor demo <ArrowRight size={14}/></a>
                </div>
              </div>)}
            </div>
            <div className="table-footer">
              <span>{page ? page.matches ? (offset + 1) + '–' + (offset + records.length) + ' of ' + page.matches : '0 rules' : '—'}</span>
              <div className="page-controls">
                <button type="button" className="icon-button" aria-label="Previous page" disabled={loading || !offset}
                  onClick={() => setOffset(current => Math.max(0, current - PAGE_SIZE))}><ArrowLeft size={16}/></button>
                <button type="button" className="icon-button" aria-label="Next page"
                  disabled={loading || !page || offset + PAGE_SIZE >= page.matches}
                  onClick={() => setOffset(current => current + PAGE_SIZE)}><ArrowRight size={16}/></button>
              </div>
            </div>
          </section>

          {showInspector && <aside className="panel inspector" ref={inspector} tabIndex={-1}
            aria-label={selected ? 'Rule details' : 'Validation profile'}>
            {selected ? <>
              <header className="panel-heading detail-heading">
                <div><span className="eyebrow">{detailShown?.origin === 'imported' ? 'Imported rule' : 'Rule record'}</span><h2>{detailShown?.validation.title || detailShown?.filename || 'Rule details'}</h2></div>
                <button className="icon-button" type="button" aria-label="Close rule details" onClick={() => setSelected(undefined)}><X size={17}/></button>
              </header>
              {detailError && <div role="alert" className="alert inspector-alert">{detailError}</div>}
              {!detailShown && !detailError && <p className="inspector-message" role="status">Loading rule details…</p>}
              {detailShown && <>
                <div className="inspector-meta">
                  <div className="inspector-version"><OutcomeBadge status={detailShown.validation.status} />
                    <span>Revision {detailShown.revision.number}</span>
                  </div>
                  <p>{detailShown.filename}</p>
                  <div className="inspector-actions">
                    <a className="button primary" href={'#studio/' + detailShown.id}><FlaskConical size={14} /> Open in Studio</a>
                    <button type="button" className="button secondary" onClick={() => setDialogMode({ kind: 'edit', rule: detailShown })}>
                      <Pencil size={14}/> Edit YAML
                    </button>
                    {detailShown.revision.number > 1 && <button type="button" className="button secondary"
                      onClick={() => setDialogMode({ kind: 'compare', rule: detailShown, before: detailShown.revision.number - 1 })}>
                      <GitCompareArrows size={14}/> Compare revisions
                    </button>}
                  </div>
                </div>
                <div className="inspector-tabs" role="group" aria-label="Rule detail view">
                  <button type="button" aria-pressed={inspectorTab === 'validation'}
                    onClick={() => setInspectorTab('validation')}>Validation</button>
                  <button type="button" aria-pressed={inspectorTab === 'source'}
                    onClick={() => setInspectorTab('source')}>YAML source</button>
                  <button type="button" aria-pressed={inspectorTab === 'history'}
                    onClick={() => setInspectorTab('history')}>History</button>
                </div>
                {inspectorTab === 'validation' ? <div className="inspector-main">
                  <ValidationStages result={detailShown.validation} />
                  <Diagnostics result={detailShown.validation} />
                  <dl className="details-list">
                    <div><dt>Log source</dt><dd>{[detailShown.validation.product, detailShown.validation.category].filter(Boolean).join(' / ') || 'Unavailable'}</dd></div>
                    <div><dt>Profile version</dt><dd>{detailShown.validation.profile_version}</dd></div>
                    {detailShown.validation.sigma_id && <div><dt>Sigma ID</dt><dd>{detailShown.validation.sigma_id}</dd></div>}
                    <div><dt>Source SHA-256</dt><dd>{detailShown.sha256}</dd></div>
                  </dl>
                </div> : inspectorTab === 'source' ? <div className="inspector-main">
                  <button className="button secondary download" type="button" onClick={() => downloadRule(detailShown)}>
                    <ArrowDownToLine size={15}/> Download YAML
                  </button>
                  <pre className="code"><code>{detailShown.yaml}</code></pre>
                </div> : <div className="inspector-main">
                  <RuleHistory key={detailShown.revision.id} rule={detailShown}
                    onCompare={before => setDialogMode({ kind: 'compare', rule: detailShown, before })} />
                </div>}
              </>}
            </> : <>
              <div className="profile-banner">
                <span className="profile-icon"><ShieldCheck size={22} strokeWidth={1.75}/></span>
                <div><div className="eyebrow">Active profile</div><h2>Validation profile</h2></div>
                <button className="icon-button profile-close" type="button" aria-label="Close validation profile"
                  onClick={() => setProfileOpen(false)}><X size={17} /></button>
              </div>
              <div className="inspector-main profile-main">
                <div className="profile-scope"><span className="profile-dot" />Windows process creation</div>
                <ValidationStages />
                <div className="profile-note"><CircleHelp size={16}/><span>Profile readiness covers rule structure. Detection behavior is measured separately on event logs.</span></div>
              </div>
            </>}
          </aside>}
        </div>
      </div>}
    </main>

    {announcement && <div role="status" className="toast"><span><Check size={17}/></span>{announcement}
      <button type="button" className="icon-button" aria-label="Dismiss message" onClick={() => setAnnouncement('')}><X size={16}/></button>
    </div>}
    {dialogMode && <Suspense fallback={<div className="toast" role="status"><LoaderCircle className="spin" size={16}/> Loading Studio…</div>}>
      {dialogMode.kind === 'compare' ? <RevisionCompareDialog rule={dialogMode.rule} initialBefore={dialogMode.before}
        onClose={() => setDialogMode(null)} />
        : <RuleEditorDialog mode={dialogMode} onClose={() => setDialogMode(null)} onSaved={onSaved}
          onConflict={() => setRefresh(current => current + 1)} />}
    </Suspense>}
  </div>
}

function downloadRule(rule: RuleDetail) {
  const url = URL.createObjectURL(new Blob([rule.yaml], { type: 'application/yaml;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = rule.filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 500)
}
