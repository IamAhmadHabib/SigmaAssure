import {
  ArrowDownToLine, ArrowLeft, ArrowRight, BookmarkPlus, ChevronRight, FileCode2, FileUp, FolderUp, ListFilter, Plus, Search, Star, Trash2, X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { levels, ruleParams } from './api'
import type { Outcome, RuleOrigin, RuleLevel, RulePage, RuleQuery, RuleSort, RuleSummary } from './api'
import type { DeleteTarget } from './RuleDeleteDialog'
import { OutcomeBadge, outcomes } from './Validation'
import { downloadFile, studioHref } from './workspace'
import type { SavedView } from './workspace'
import { useLibraryPage } from './useLibraryPage'

export const RULE_PAGE_SIZE = 15
const dateLabel = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const statusOptions = ['eligible', 'excluded', 'invalid'] as const

type StarActions = {
  onStar: (item: RuleSummary) => void
  pendingStars: ReadonlySet<string>
  starOverrides: ReadonlyMap<string, boolean>
}

export function RuleTable({ records, starOverrides, onStar, pendingStars, checked, onCheck, onCheckAll, compact = false }: {
  records: RuleSummary[]
  checked?: ReadonlySet<string>
  onCheck?: (id: string) => void
  onCheckAll?: () => void
  compact?: boolean
} & StarActions) {
  return <div className="table-scroll">
    <table className={'rule-table' + (compact ? ' compact-table' : '')}>
      <thead><tr>
        {onCheckAll && <th scope="col" className="check-column">
          <input type="checkbox" aria-label="Select all rules on this page" disabled={!records.length}
            checked={records.length > 0 && records.every(rule => checked?.has(rule.id))} onChange={onCheckAll} />
        </th>}
        <th scope="col">Rule</th><th scope="col" className="status-column">Validation</th>
        {!compact && <th scope="col" className="severity-column">Severity</th>}
        <th scope="col" className="rev-column">Revision</th>
        <th scope="col" className="date-column">Updated</th>
        <th scope="col" className="star-column"><span className="sr-only">Star</span></th>
      </tr></thead>
      <tbody>{records.map(rule => {
        const starred = starOverrides.get(rule.id) ?? rule.starred
        const title = rule.validation.title || rule.filename
        return <tr key={rule.id} className={checked?.has(rule.id) ? 'selected-row' : undefined}>
          {onCheck && <td className="check-column">
            <input type="checkbox" aria-label={'Select ' + title} checked={checked?.has(rule.id) ?? false}
              onChange={() => onCheck(rule.id)} />
          </td>}
          <td><a className="rule-name" href={studioHref(rule.id)}><FileCode2 size={17} aria-hidden="true" />
            <span><strong>{title}</strong><small>{rule.filename}</small></span>
          </a></td>
          <td className="status-column"><OutcomeBadge status={rule.validation.status} /></td>
          {!compact && <td className="severity-column"><span className={'severity ' + (rule.validation.level ?? '')}>
            {rule.validation.level || '—'}
          </span></td>}
          <td className="rev-column"><span className="mono small">v{rule.revision.number}</span></td>
          <td className="date-column"><time dateTime={rule.revision.saved_at}>{dateLabel.format(new Date(rule.revision.saved_at))}</time></td>
          <td className="star-column"><button className={'icon-button star-button' + (starred ? ' starred' : '')}
            aria-label={(starred ? 'Unstar ' : 'Star ') + title} aria-pressed={starred} disabled={pendingStars.has(rule.id)}
            type="button" onClick={() => onStar(rule)}><Star size={16} aria-hidden="true" /></button></td>
        </tr>
      })}</tbody>
    </table>
  </div>
}

export function RulePageControls({ page, offset, loading, onPage }: {
  page?: RulePage
  offset: number
  loading: boolean
  onPage: (offset: number) => void
}) {
  return <footer className="table-footer">
    <span>{page && page.matches ? (offset + 1) + '–' + (offset + page.items.length) + ' of ' + page.matches : '—'}</span>
    <div className="actions">
      <button className="icon-button" type="button" aria-label="Previous page" disabled={loading || offset === 0}
        onClick={() => onPage(Math.max(0, offset - RULE_PAGE_SIZE))}><ArrowLeft size={16} aria-hidden="true" /></button>
      <button className="icon-button" type="button" aria-label="Next page"
        disabled={loading || offset + RULE_PAGE_SIZE >= (page?.matches ?? 0)}
        onClick={() => onPage(offset + RULE_PAGE_SIZE)}><ArrowRight size={16} aria-hidden="true" /></button>
    </div>
  </footer>
}

export function RuleLibrary({ initialQuery, title, starredOnly, refresh, savedView, onSaveView, onNew, onImport,
  onImportFolder, onSample, onDelete, ...stars }: {
  initialQuery: RuleQuery
  title: string
  starredOnly: boolean
  refresh: number
  savedView?: SavedView
  onSaveView: (name: string, query: RuleQuery) => string | undefined
  onNew: () => void
  onImport: () => void
  onImportFolder: () => void
  onSample: () => void
  onDelete: (target: DeleteTarget) => void
} & StarActions) {
  const [query, setQuery] = useState(initialQuery)
  const [offset, setOffset] = useState(0)
  const [retry, setRetry] = useState(0)
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [wholeLibrary, setWholeLibrary] = useState<{ total: number; refresh: number }>()
  const [saveOpen, setSaveOpen] = useState(false)
  const [viewError, setViewError] = useState('')
  const pageState = useLibraryPage(query, RULE_PAGE_SIZE, offset, refresh + retry)
  const { page, lastPage, loading, problem } = pageState
  const records = page?.items ?? lastPage?.items ?? []
  const activeQuery = !!ruleParams({ ...query, starred: starredOnly ? undefined : query.starred, sort: undefined }).size
  const allSelected = wholeLibrary?.refresh === refresh ? wholeLibrary : undefined
  const selected = allSelected ? records : records.filter(rule => checked.has(rule.id))
  const canSelectLibrary = !loading && !activeQuery && !starredOnly && !savedView && !allSelected
    && selected.length === records.length && selected.length > 0 && (page?.counts.total ?? 0) > selected.length

  useEffect(() => {
    if (page && offset > 0 && offset >= page.matches) {
      setOffset(Math.max(0, Math.floor((page.matches - 1) / RULE_PAGE_SIZE) * RULE_PAGE_SIZE))
      setChecked(new Set())
    }
  }, [page, offset])

  function updateQuery(next: RuleQuery) {
    setQuery(next)
    setOffset(0)
    setWholeLibrary(undefined)
    setChecked(new Set())
  }

  function selectPage(next: number) {
    setOffset(next)
    setChecked(new Set())
  }

  function saveView(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim()
    if (!name) return
    const error = onSaveView(name, query)
    setViewError(error ?? '')
    if (!error) setSaveOpen(false)
  }

  function toggleCheck(id: string) {
    if (allSelected) {
      setWholeLibrary(undefined)
      setChecked(new Set(records.filter(rule => rule.id !== id).map(rule => rule.id)))
      return
    }
    setChecked(current => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function togglePageSelection() {
    setWholeLibrary(undefined)
    setChecked(selected.length === records.length ? new Set() : new Set(records.map(rule => rule.id)))
  }

  function exportSelection() {
    const payload = selected.map(item => ({
      id: item.id, title: item.validation.title, filename: item.filename, outcome: item.validation.status,
      level: item.validation.level, origin: item.origin, revision: item.revision, sha256: item.sha256,
    }))
    downloadFile('sigmaassure-rule-review.json', JSON.stringify(payload, null, 2) + '\n', 'application/json')
  }

  return <div className="page library-page">
    <section className="page-title">
      <div><h1>{title}</h1><p>{starredOnly ? 'Rules marked for quick access.' : 'Find, organize, and review your saved Sigma rules.'}</p></div>
      <div className="actions">
        <button type="button" className="button secondary" onClick={onImport}><FileUp size={15} aria-hidden="true" /> Import</button>
        <button type="button" className="button secondary" onClick={onImportFolder}><FolderUp size={15} aria-hidden="true" /> Import folder</button>
        <button type="button" className="button primary" onClick={onNew}><Plus size={16} aria-hidden="true" /> New rule</button>
      </div>
    </section>

    <section className="panel library-panel" aria-label="Saved rules" aria-busy={loading}>
      <div className="table-toolbar">
        <label className="search-field"><Search size={16} aria-hidden="true" />
          <span className="sr-only">Filter saved rules</span>
          <input type="search" placeholder="Filter saved rules…" value={query.q ?? ''} maxLength={180}
            onChange={event => updateQuery({ ...query, q: event.target.value })} />
        </label>
        <div className="table-filters">
          <ListFilter size={16} aria-hidden="true" className="filter-mark" />
          <select aria-label="Filter by validation" value={query.needs_attention ? 'attention' : query.status ?? ''}
            onChange={event => {
              const status = event.target.value
              updateQuery({ ...query, status: status && status !== 'attention' ? status as Outcome : undefined,
                needs_attention: status === 'attention' || undefined })
            }}>
            <option value="">All outcomes</option>
            <option value="attention">Needs attention</option>
            {statusOptions.map(status => <option key={status} value={status}>{outcomes[status]}</option>)}
          </select>
          <select aria-label="Filter by severity" value={query.level ?? ''}
            onChange={event => updateQuery({ ...query, level: (event.target.value || undefined) as RuleLevel | undefined })}>
            <option value="">All severities</option>
            {levels.map(level => <option key={level} value={level}>{level[0].toUpperCase() + level.slice(1)}</option>)}
          </select>
          <select aria-label="Filter by origin" value={query.origin ?? ''}
            onChange={event => updateQuery({ ...query, origin: (event.target.value || undefined) as RuleOrigin | undefined })}>
            <option value="">Any origin</option><option value="authored">Authored</option><option value="imported">Imported</option>
          </select>
          <select aria-label="Sort rules" value={query.sort ?? 'updated'}
            onChange={event => updateQuery({ ...query, sort: event.target.value as RuleSort })}>
            <option value="updated">Recently updated</option><option value="oldest">Oldest updated</option>
            <option value="title">Title A–Z</option><option value="title_desc">Title Z–A</option><option value="revisions">Most revisions</option>
          </select>
        </div>
      </div>
      <div className="table-meta">
        <span role="status">{loading ? 'Updating rules…' : problem ? 'Rules unavailable' : (page?.matches ?? 0) + ' matching rules'}</span>
        {query.created_on && <button type="button" className="view-chip" onClick={() => updateQuery({ ...query, created_on: undefined })}
          aria-label="Remove creation date filter">{query.created_on} UTC <X size={12} aria-hidden="true" /></button>}
        {activeQuery && <button type="button" className="button ghost small-button"
          onClick={() => updateQuery(starredOnly ? { starred: true } : {})}>Clear filters</button>}
        {canSelectLibrary && page && <button type="button" className="button ghost small-button select-library"
          onClick={() => setWholeLibrary({ total: page.counts.total, refresh })}>
          Select all {page.counts.total.toLocaleString()} rules
        </button>}
        <div className="spacer" />
        {selected.length > 0 && <>
          <button type="button" className="button secondary small-button" disabled={loading}
            onClick={exportSelection}><ArrowDownToLine size={14} aria-hidden="true" />
            {allSelected ? 'Export this page' : 'Export ' + selected.length + ' selected'}</button>
          <button type="button" className="button secondary small-button delete-button" disabled={loading}
            onClick={() => onDelete(allSelected ? { type: 'library', total: allSelected.total } : { type: 'selection', rules: selected })}>
            <Trash2 size={14} aria-hidden="true" />
            {allSelected ? 'Delete all ' + allSelected.total.toLocaleString() + ' rules' : 'Delete ' + selected.length + ' selected'}
          </button>
        </>}
        <button type="button" className="button ghost small-button" onClick={() => { setSaveOpen(value => !value); setViewError('') }}
          aria-expanded={saveOpen}><BookmarkPlus size={15} aria-hidden="true" /> Save view</button>
      </div>
      {allSelected && <div className="library-selection">
        <span role="status">All {allSelected.total.toLocaleString()} rules selected</span>
        <button type="button" className="button ghost small-button" onClick={() => {
          setWholeLibrary(undefined)
          setChecked(new Set())
        }}>Clear selection</button>
      </div>}
      {saveOpen && <form className="save-view" onSubmit={saveView}>
        <label>View name <input name="name" maxLength={40} required autoFocus placeholder="e.g. High severity" /></label>
        <button type="submit" className="button primary small-button">Save</button>
        {viewError && <p className="alert" role="alert">{viewError}</p>}
      </form>}
      {problem ? <div className="empty-block"><p role="alert">{problem}</p>
        <button type="button" className="button secondary" onClick={() => setRetry(value => value + 1)}>Retry</button>
      </div> : <>
        <RuleTable records={records} checked={allSelected ? new Set(records.map(rule => rule.id)) : checked}
          onCheck={toggleCheck} onCheckAll={togglePageSelection} {...stars} />
        {!records.length && !loading && <div className="empty-block">
          <FileCode2 size={22} aria-hidden="true" />
          <h2>{activeQuery ? 'No matching rules' : starredOnly ? 'No starred rules' : 'Your library is empty'}</h2>
          {activeQuery ? <p>Adjust the filters to broaden your search.</p> : starredOnly ?
            <a className="button secondary" href="#library">Browse rules <ChevronRight size={15} aria-hidden="true" /></a> :
            <button type="button" className="button secondary" onClick={onSample}>Open sample rule <ChevronRight size={15} aria-hidden="true" /></button>}
        </div>}
        <RulePageControls page={page} offset={offset} loading={loading} onPage={selectPage} />
      </>}
    </section>
  </div>
}
