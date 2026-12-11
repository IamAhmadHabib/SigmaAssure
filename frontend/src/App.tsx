import {
  ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronRight, CircleAlert,
  CircleHelp, CodeXml, Database, FileCode2, FilePlus2, Files, FileUp, Fingerprint, GitCompareArrows, Layers3,
  LoaderCircle, Pencil, Search, ShieldCheck, X,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { api } from './api'
import type { Outcome, RuleDetail, RulePage, RuleSummary } from './api'
import { RuleHistory } from './RuleHistory'
import type { EditorMode } from './RuleEditorDialog'
import { Diagnostics, OutcomeBadge, ValidationStages } from './Validation'

const RuleEditorDialog = lazy(() => import('./RuleEditorDialog'))
const RevisionCompareDialog = lazy(() => import('./RevisionCompareDialog'))
const PAGE_SIZE = 15
const metadata = [
  { name: 'Rules in library', key: 'total', icon: Files, shade: 'violet' },
  { name: 'Profile ready', key: 'eligible', icon: ShieldCheck, shade: 'green' },
  { name: 'Outside profile', key: 'excluded', icon: Layers3, shade: 'sand' },
  { name: 'Invalid', key: 'invalid', icon: CircleAlert, shade: 'rose' },
] as const
const filters = [
  { key: 'all', label: 'All rules' }, { key: 'eligible', label: 'Profile ready' },
  { key: 'excluded', label: 'Outside profile' }, { key: 'invalid', label: 'Invalid' },
] as const
type Filter = Outcome | 'all'
type DialogMode = EditorMode | { kind: 'compare'; rule: RuleDetail; before: number }

const formatter = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

export function App() {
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
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !dialogMode) {
        event.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [dialogMode])

  useEffect(() => () => window.clearTimeout(bannerTimer.current), [])

  function changeFilter(next: Filter) {
    setFilter(next)
    setOffset(0)
  }

  function inspect(rule: RuleSummary) {
    if (selected !== rule.id) {
      setDetail(undefined)
      setDetailError('')
      setInspectorTab('validation')
      setSelected(rule.id)
    }
    if (window.matchMedia('(max-width: 1080px)').matches) {
      inspector.current?.scrollIntoView({ block: 'nearest' })
    }
  }

  function openProfile() {
    setSelected(undefined)
    inspector.current?.scrollIntoView({ block: 'nearest' })
    inspector.current?.focus({ preventScroll: true })
  }

  function onSaved(rule: RuleDetail, created: boolean) {
    const kind = dialogMode?.kind
    setDialogMode(null)
    setQuery('')
    changeFilter('all')
    setSelected(rule.id)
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

  const records = page?.items ?? []
  const counts = page?.counts
  const showEmpty = !loading && !failure && !records.length
  const detailShown = detail?.id === selected ? detail : undefined

  return <div className="app-shell">
    <a href="#main" className="skip-link">Skip to rule library</a>
    <aside className="sidebar" aria-label="Workspace navigation">
      <a className="brand" href="/" aria-label="SigmaAssure home">
        <span className="brand-mark"><span>Σ</span></span>
        <span className="brand-label">SigmaAssure<small>Detection engineering</small></span>
      </a>
      <div className="side-body">
        <div className="nav-caption">Workspace</div>
        <nav>
          <a href="#library" className="nav-item current" aria-current="page"><Database size={17} /> Rule library</a>
          <button type="button" className="nav-item" onClick={() => setDialogMode({ kind: 'import' })}><FileUp size={17} /> Import a rule</button>
          <button type="button" className="nav-item" onClick={openProfile}><Fingerprint size={17} /> Validation profile</button>
        </nav>
      </div>
      <div className="side-footer">
        <a href="/docs" target="_blank" rel="noreferrer" className="nav-item"><BookOpen size={17} /> API reference <ArrowUpRight size={13} className="end-icon" /></a>
        <div className="host-note"><i /> Local workspace</div>
      </div>
    </aside>

    <main id="main" className="workspace">
      <header className="topbar">
        <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14}/><strong>Rule library</strong></div>
        <a href="/docs" target="_blank" rel="noreferrer" className="help-link"><CircleHelp size={16} /><span>API docs</span><ArrowUpRight size={12} /></a>
      </header>

      <div className="content">
        <section className="intro" aria-labelledby="library-title">
          <div>
            <div className="section-icon"><Database size={23} strokeWidth={1.8}/></div>
            <h1 id="library-title">Rule library</h1>
            <p>Create and import Sigma rules, validate their YAML, and trace every saved revision.</p>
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

        <section className="overview" aria-label="Library status">
          {metadata.map(({ key, name, icon: Icon, shade }) => <div className="metric" key={key}>
            <span className={'metric-icon ' + shade}><Icon size={17} strokeWidth={1.9} /></span>
            <div><div className="metric-label">{name}</div><div className="metric-value">{counts?.[key] ?? '—'}</div></div>
          </div>)}
        </section>

        <div className="workbench" id="library">
          <section className="panel collection" aria-labelledby="rules-heading">
            <div className="panel-heading">
              <h2 id="rules-heading">Rules</h2>
              <span className="counter" aria-label={page ? page.matches + ' matching rules' : undefined}>{page?.matches ?? '—'}</span>
            </div>
            <div className="collection-toolbar">
              <div className="segmented" role="group" aria-label="Filter by outcome">
                {filters.map(item => <button key={item.key} type="button" aria-pressed={filter === item.key}
                  onClick={() => changeFilter(item.key)}>{item.label}</button>)}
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
              <table>
                <thead><tr><th scope="col">Rule</th><th scope="col">Outcome</th><th scope="col">Updated</th></tr></thead>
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
                    <td className="date">{formatter.format(new Date(rule.revision.saved_at))}</td>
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
                <div className="file-art" aria-hidden="true">
                  <div className="art-sheet rear"/><div className="art-sheet front"><CodeXml size={30} strokeWidth={1.55}/></div>
                  <div className="art-check"><Check size={15} strokeWidth={2.5}/></div>
                </div>
                <h3>Bring in your first rule</h3>
                <p>Start writing a detection or bring in a Sigma YAML file.</p>
                <div className="empty-actions">
                  <button type="button" className="button secondary" onClick={() => setDialogMode({ kind: 'create' })}><FilePlus2 size={15}/> Create a rule</button>
                  <button type="button" className="button text" onClick={() => setDialogMode({ kind: 'sample' })}>Try a sample <ArrowRight size={14}/></button>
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

          <aside className="panel inspector" ref={inspector} tabIndex={-1}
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
              </div>
              <div className="inspector-main profile-main">
                <div className="profile-scope"><span className="profile-dot" />Windows process creation</div>
                <ValidationStages />
                <div className="profile-note"><CircleHelp size={16}/><span>Profile readiness covers rule structure. Detection behavior is measured separately on event logs.</span></div>
              </div>
            </>}
          </aside>
        </div>
      </div>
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
