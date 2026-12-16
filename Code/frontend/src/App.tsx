import {
  ArrowUpRight, Bookmark, Check, ChevronRight, CircleAlert, Command, Database, FileCode2, FileUp, FolderUp, LayoutDashboard,
  LoaderCircle, MonitorCheck, Moon, Plus, ScanSearch, Search, Star, Sun, Trash2, X,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { api } from './api'
import type { RuleDetail, RuleQuery, RuleSummary, RuleWrite } from './api'
import { CommandPalette } from './CommandPalette'
import type { CommandItem } from './CommandPalette'
import { Dashboard } from './LibraryOverview'
import { RuleDeleteDialog } from './RuleDeleteDialog'
import type { DeleteTarget } from './RuleDeleteDialog'
import { RuleLibrary } from './RuleLibrary'
import type { EditorMode } from './RuleEditorDialog'
import { applyTheme, libraryHref, parseRoute, readViews, studioHref, writeViews } from './workspace'
import type { Theme } from './workspace'

const RuleEditorDialog = lazy(() => import('./RuleEditorDialog'))
const FolderImportDialog = lazy(() => import('./FolderImportDialog'))
const RevisionCompareDialog = lazy(() => import('./RevisionCompareDialog'))
const RuleStudio = lazy(() => import('./RuleStudio'))
const DetectionRuns = lazy(() => import('./DetectionRuns'))
const LabRuns = lazy(() => import('./LabRuns'))
type Modal = EditorMode | { kind: 'folder' } | { kind: 'compare'; rule: RuleDetail; before: number } | { kind: 'delete'; target: DeleteTarget }

export function App({ initialTheme }: { initialTheme: Theme }) {
  const main = useRef<HTMLElement>(null)
  const [theme, setTheme] = useState(initialTheme)
  const [hash, setHash] = useState(window.location.hash)
  const [views, setViews] = useState(readViews)
  const [refresh, setRefresh] = useState(0)
  const [modal, setModal] = useState<Modal | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [announcement, setAnnouncement] = useState<{ message: string; error?: boolean }>()
  const [starOverrides, setStarOverrides] = useState(new Map<string, boolean>())
  const [pendingStars, setPendingStars] = useState(new Set<string>())
  const starRequests = useRef(new Set<string>())

  const route = parseRoute(hash)
  const savedView = route.page === 'library' ? views.find(view => view.id === route.savedId) : undefined
  const title = route.page === 'overview' ? 'Overview' : route.page === 'studio' ? 'Rule Studio'
    : route.page === 'runs' ? 'Detection runs'
    : route.page === 'lab' ? 'Lab runs'
    : savedView?.name ?? (route.starred ? 'Starred rules' : 'Rule Library')

  useEffect(() => {
    function navigate() {
      setHash(window.location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => { document.title = 'SigmaAssure · ' + title }, [title])

  useEffect(() => {
    function openCommands(event: KeyboardEvent) {
      if (!modal && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen(open => !open)
      }
    }
    window.addEventListener('keydown', openCommands)
    return () => window.removeEventListener('keydown', openCommands)
  }, [modal])

  useEffect(() => {
    if (!announcement) return
    const timeout = window.setTimeout(() => setAnnouncement(undefined), 4800)
    return () => window.clearTimeout(timeout)
  }, [announcement])

  function go(href: string) { window.location.hash = href }

  function changeTheme(next: Theme) {
    applyTheme(next, true)
    setTheme(next)
  }

  function openModal(mode: Modal) {
    setPaletteOpen(false)
    setModal(mode)
  }

  function saveView(name: string, query: RuleQuery) {
    if (views.length >= 20) return 'Remove a saved view to make room for another.'
    if (views.some(view => view.name.toLowerCase() === name.toLowerCase())) return 'A view already uses this name.'
    const view = { id: crypto.randomUUID(), name, query }
    try {
      const updated = [...views, view]
      writeViews(updated)
      setViews(updated)
      go(libraryHref({}, view.id))
      setAnnouncement({ message: 'View saved.' })
    } catch {
      return 'The browser could not save this view.'
    }
  }

  function removeView(id: string) {
    const next = views.filter(view => view.id !== id)
    try {
      writeViews(next)
      setViews(next)
      if (savedView?.id === id) go('#library')
      setAnnouncement({ message: 'View removed.' })
      window.requestAnimationFrame(() => main.current?.focus({ preventScroll: true }))
    } catch {
      setAnnouncement({ message: 'The browser could not remove this view.', error: true })
    }
  }

  async function toggleStar(rule: RuleSummary) {
    if (starRequests.current.has(rule.id)) return
    const starred = !(starOverrides.get(rule.id) ?? rule.starred)
    starRequests.current.add(rule.id)
    setPendingStars(new Set(starRequests.current))
    try {
      const result = await api.star(rule.id, starred)
      setStarOverrides(current => new Map(current).set(rule.id, result.starred))
      setRefresh(value => value + 1)
    } catch (error) {
      setAnnouncement({ message: error instanceof Error ? error.message : 'Could not update the star.', error: true })
    } finally {
      starRequests.current.delete(rule.id)
      setPendingStars(new Set(starRequests.current))
    }
  }

  function visitSaved(rule: RuleDetail, message: string) {
    setRefresh(value => value + 1)
    setAnnouncement({ message })
    go(studioHref(rule.id))
  }

  function clearStarOverrides(ids: string[]) {
    setStarOverrides(current => {
      const next = new Map(current)
      for (const id of ids) next.delete(id)
      return next
    })
  }

  function onDeleted(target: DeleteTarget) {
    setModal(null)
    if (target.type === 'library') setStarOverrides(new Map())
    else clearStarOverrides(target.rules.map(rule => rule.id))
    const count = target.type === 'library' ? target.total : target.rules.length
    setRefresh(value => value + 1)
    setAnnouncement({ message: count === 1 ? 'Rule deleted.' : count.toLocaleString() + ' rules deleted.' })
    window.requestAnimationFrame(() => main.current?.focus({ preventScroll: true }))
  }

  function onSaved({ rule, created, restored }: RuleWrite) {
    const kind = modal?.kind
    setModal(null)
    if (restored) clearStarOverrides([rule.id])
    const message = kind === 'edit' ? 'Revision ' + rule.revision.number + (created ? ' saved.' : ' is already saved.')
      : kind === 'create' ? 'Rule saved.' : restored ? 'Rule restored to the library.'
        : created ? 'Rule imported.' : 'Existing rule opened.'
    visitSaved(rule, message)
  }

  const commands: CommandItem[] = [
    { label: 'Overview', icon: LayoutDashboard, action: () => go('#overview') },
    { label: 'Rule Library', icon: Database, action: () => go('#library') },
    { label: 'Rule Studio', icon: FileCode2, action: () => go('#studio') },
    { label: 'Detection runs', icon: ScanSearch, action: () => go('#runs') },
    { label: 'Lab runs', icon: MonitorCheck, action: () => go('#lab') },
    { label: 'Starred rules', icon: Star, action: () => go('#starred') },
    { label: 'Import rule', icon: FileUp, action: () => openModal({ kind: 'import' }) },
    { label: 'Import SigmaHQ folder', icon: FolderUp, action: () => openModal({ kind: 'folder' }) },
    { label: 'New rule', icon: Plus, action: () => openModal({ kind: 'create' }) },
    { label: 'Open sample rule', icon: FileCode2, action: () => openModal({ kind: 'sample' }) },
    ...views.map(view => ({ label: view.name, detail: 'Saved view', icon: Bookmark, action: () => go(libraryHref({}, view.id)) })),
  ]
  const stars = { onStar: toggleStar, starOverrides, pendingStars }
  const onNew = () => openModal({ kind: 'create' })
  const onImport = () => openModal({ kind: 'import' })
  const onSample = () => openModal({ kind: 'sample' })
  const onDelete = (target: DeleteTarget) => openModal({ kind: 'delete', target })

  return <div className="app-shell">
    <a href="#main" className="skip-link" onClick={event => { event.preventDefault(); main.current?.focus() }}>Skip to content</a>
    <aside className="sidebar" aria-label="Workspace navigation">
      <a className="brand" href="#overview" aria-label="SigmaAssure home"><span className="brand-mark" aria-hidden="true">Σ</span>
        <span className="brand-copy"><strong>SigmaAssure</strong><small>Local workspace</small></span>
      </a>
      <button type="button" className="sidebar-search" onClick={() => setPaletteOpen(true)}>
        <Search size={15} aria-hidden="true" /><span>Search workspace</span><kbd>Ctrl K</kbd>
      </button>
      <nav aria-label="Workspace">
        <a href="#overview" className="nav-item" aria-current={route.page === 'overview' ? 'page' : undefined}><LayoutDashboard size={17} /> Overview</a>
        <a href="#library" className="nav-item"
          aria-current={route.page === 'library' && !savedView && !route.starred ? 'page' : undefined}><Database size={17} /> Rule Library</a>
        <a href="#studio" className="nav-item" aria-current={route.page === 'studio' ? 'page' : undefined}><FileCode2 size={17} /> Rule Studio</a>
        <a href="#runs" className="nav-item" aria-current={route.page === 'runs' ? 'page' : undefined}><ScanSearch size={17} /> Detection runs</a>
        <a href="#lab" className="nav-item" aria-current={route.page === 'lab' ? 'page' : undefined}><MonitorCheck size={17} /> Lab runs</a>
      </nav>
      <nav className="view-nav" aria-label="Views">
        <h2>Views</h2>
        <a href="#starred" className="nav-item" aria-current={route.page === 'library' && route.starred ? 'page' : undefined}>
          <Star size={16} /> Starred rules
        </a>
        {views.map(view => <div className="saved-view-row" key={view.id}>
          <a href={libraryHref({}, view.id)} className="nav-item saved-link"
            aria-current={savedView?.id === view.id ? 'page' : undefined}><Bookmark size={16} /><span>{view.name}</span></a>
          <button type="button" className="icon-button remove-view" aria-label={'Remove saved view ' + view.name}
            title={'Remove ' + view.name} onClick={() => removeView(view.id)}><Trash2 size={14} aria-hidden="true" /></button>
        </div>)}
      </nav>
      <div className="side-footer"><a href="/docs" target="_blank" rel="noreferrer" className="nav-item">
        API reference <ArrowUpRight size={14} aria-hidden="true" />
      </a></div>
    </aside>
    <main id="main" ref={main} tabIndex={-1} className="workspace">
      <header className="topbar">
        <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={13} aria-hidden="true" /><strong>{title}</strong></div>
        <div className="actions topbar-actions">
          <div className="theme-switch" role="group" aria-label="Color theme">
            <button type="button" aria-pressed={theme === 'light'} aria-label="Switch to light mode" onClick={() => changeTheme('light')}>
              <Sun size={15} aria-hidden="true" /><span>Light</span>
            </button>
            <button type="button" aria-pressed={theme === 'dark'} aria-label="Switch to dark mode" onClick={() => changeTheme('dark')}>
              <Moon size={15} aria-hidden="true" /><span>Dark</span>
            </button>
          </div>
          <button type="button" className="button ghost top-command" onClick={() => setPaletteOpen(true)}>
            <Command size={15} aria-hidden="true" /> Commands
          </button>
        </div>
      </header>
      {route.page === 'overview' && <Dashboard refresh={refresh} {...stars} />}
      {route.page === 'library' && <RuleLibrary key={hash} refresh={refresh} title={title} starredOnly={route.starred}
        initialQuery={savedView?.query ?? { ...route.query, starred: route.starred || route.query.starred }} savedView={savedView}
        onSaveView={saveView} onNew={onNew} onImport={onImport} onSample={onSample}
        onImportFolder={() => openModal({ kind: 'folder' })} onDelete={onDelete} {...stars} />}
      {route.page === 'studio' && <Suspense fallback={<p className="page status-line" role="status">Loading Rule Studio…</p>}>
        <RuleStudio key={hash} ruleId={route.ruleId} revision={route.revision} refresh={refresh} onNew={onNew} onImport={onImport}
          onSample={onSample} onEdit={rule => openModal({ kind: 'edit', rule })}
          onCompare={(rule, before) => openModal({ kind: 'compare', rule, before })}
          onDuplicate={rule => visitSaved(rule, 'Rule duplicated.')} onNotice={setAnnouncement} {...stars} />
      </Suspense>}
      {route.page === 'lab' && <Suspense fallback={<p className="page status-line" role="status">Loading lab runs…</p>}>
        <LabRuns key={hash} runId={route.runId} />
      </Suspense>}
      {route.page === 'runs' && <Suspense fallback={<p className="page status-line" role="status">Loading detection runs…</p>}>
        <DetectionRuns key={hash} runId={route.runId} ruleId={route.ruleId} revision={route.revision}
          refresh={refresh} onOpenRun={go} />
      </Suspense>}
    </main>
    {announcement && <div className="toast" role={announcement.error ? 'alert' : 'status'}>
      {announcement.error ? <CircleAlert size={17} className="error-text" /> : <Check size={17} />}
      <span>{announcement.message}</span>
      <button className="icon-button" type="button" onClick={() => setAnnouncement(undefined)} aria-label="Dismiss message"><X size={15} /></button>
    </div>}
    {paletteOpen && <CommandPalette items={commands} onOpenRule={rule => go(studioHref(rule.id))} onClose={() => setPaletteOpen(false)} />}
    {modal?.kind === 'delete' && <RuleDeleteDialog target={modal.target} onClose={() => setModal(null)}
      onDeleted={onDeleted} onConflict={() => setRefresh(value => value + 1)} />}
    {modal && modal.kind !== 'delete' && <Suspense fallback={<div className="toast" role="status"><LoaderCircle size={16} className="spin" /> Loading {modal.kind === 'folder' ? 'folder import' : 'editor'}…</div>}>
      {modal.kind === 'folder' && <FolderImportDialog onClose={() => setModal(null)}
        onImported={() => setRefresh(value => value + 1)} />}
      {modal.kind === 'compare' && <RevisionCompareDialog rule={modal.rule} initialBefore={modal.before} onClose={() => setModal(null)} />}
      {modal.kind !== 'folder' && modal.kind !== 'compare' && <RuleEditorDialog mode={modal} onClose={() => setModal(null)}
        onSaved={onSaved} onConflict={() => setRefresh(value => value + 1)} />}
    </Suspense>}
  </div>
}
