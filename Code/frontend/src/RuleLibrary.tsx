import {
  ArrowDownToLine, ArrowLeft, ArrowRight, BookmarkPlus, ChevronRight, FileCode2, FileUp, FolderUp, ListFilter, Plus, Search, Star, Trash2, X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { levels, ruleParams } from './api'
import type { Outcome, RuleOrigin, RuleLevel, RulePage, RuleQuery, RuleSort, RuleSummary } from './api'
import type { DeleteTarget } from './RuleDeleteDialog'
import { OutcomeBadge, SeverityBadge, outcomes } from './Validation'
import { LibraryMatcherSummary } from './MatcherLoad'
import { attackTagLabel, downloadFile, studioHref } from './workspace'
import type { SavedView } from './workspace'
import { useLibraryPage } from './useLibraryPage'

export const RULE_PAGE_SIZE = 15
const pageSizes = [15, 30, 50]
const number = new Intl.NumberFormat()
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
        {!compact && <th scope="col" className="attack-column">MITRE ATT&amp;CK</th>}
        <th scope="col" className="rev-column">Revision</th>
        <th scope="col" className="date-column">Updated</th>
        <th scope="col" className="star-column"><span className="sr-only">Star</span></th>
      </tr></thead>
      <tbody>{records.map(rule => {
        const starred = starOverrides.get(rule.id) ?? rule.starred
        const title = rule.validation.title || rule.filename
        const tags = rule.metadata?.attack_tags ?? []
        const techniques = tags.filter(tag => /^attack\.t\d{4}(?:\.\d{3})?$/.test(tag))
        const displayedTags = techniques.length ? techniques : tags
        return <tr key={rule.id} className={checked?.has(rule.id) ? 'selected-row' : undefined}>
          {onCheck && <td className="check-column">
            <input type="checkbox" aria-label={'Select ' + title} checked={checked?.has(rule.id) ?? false}
              onChange={() => onCheck(rule.id)} />
          </td>}
          <td><a className="rule-name" href={studioHref(rule.id)}><FileCode2 size={17} aria-hidden="true" />
            <span><strong>{title}</strong><small>{rule.filename}</small></span>
          </a></td>
          <td className="status-column"><OutcomeBadge status={rule.validation.status} /></td>
          {!compact && <td className="severity-column"><SeverityBadge level={rule.validation.level} /></td>}
          {!compact && <td className="attack-column">
            {displayedTags.length ? <span className="attack-cell" title={displayedTags.map(attackTagLabel).join(', ')}>
              <span className="tag-chip">{attackTagLabel(displayedTags[0])}</span>
              {displayedTags.length > 1 && <small aria-label={displayedTags.length - 1 + ' more tags'}>+{displayedTags.length - 1}</small>}
            </span> : <span className="muted">—</span>}
          </td>}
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

export function RulePageControls({ page, offset, loading, onPage, pageSize = RULE_PAGE_SIZE, onPageSize }: {
  page?: RulePage
  offset: number
  loading: boolean
  onPage: (offset: number) => void
  pageSize?: number
  onPageSize?: (limit: number) => void
}) {
  const totalPages = Math.ceil((page?.matches ?? 0) / pageSize)
  const current = Math.floor(offset / pageSize) + 1
  const start = Math.max(1, Math.min(current - 1, totalPages - 2))
  const pages = [...new Set([1, start, start + 1, start + 2, totalPages])].filter(index => index > 0 && index <= totalPages)
  return <footer className="table-footer">
    <div className="table-footer-summary">
      <span>{page && page.matches
        ? 'Showing ' + number.format(offset + 1) + '–' + number.format(offset + page.items.length) + ' of ' + number.format(page.matches)
        : '—'}</span>
      {onPageSize && <select aria-label="Rows per page" value={pageSize} onChange={event => onPageSize(Number(event.target.value))}>
        {pageSizes.map(size => <option key={size} value={size}>{size} rows per page</option>)}
      </select>}
    </div>
    <nav className="actions pagination" aria-label="Rule pages">
      <button className="button secondary small-button" type="button" aria-label="Previous page" disabled={loading || offset === 0}
        onClick={() => onPage(Math.max(0, offset - pageSize))}><ArrowLeft size={14} aria-hidden="true" /><span>Previous</span></button>
      {pages.map((index, position) => <span className="page-number" key={index}>
        {position > 0 && index - pages[position - 1] > 1 && <span aria-hidden="true">…</span>}
        <button className="button ghost small-button" type="button" aria-label={'Page ' + index}
          aria-current={current === index ? 'page' : undefined} disabled={loading}
          onClick={() => onPage((index - 1) * pageSize)}>{index}</button>
      </span>)}
      <button className="button secondary small-button" type="button" aria-label="Next page"
        disabled={loading || current >= totalPages} onClick={() => onPage(offset + pageSize)}>
        <span>Next</span><ArrowRight size={14} aria-hidden="true" /></button>
    </nav>
  </footer>
}

function FacetSelect({ label, placeholder, value, options = [], format, onChange }: {
  label: string
  placeholder: string
  value?: string
  options?: string[]
  format?: (value: string) => string
  onChange: (value: string | undefined) => void
}) {
  const choices = value && !options.includes(value) ? [value, ...options] : options
  return <select aria-label={label} value={value ?? ''} onChange={event => onChange(event.target.value || undefined)}>
    <option value="">{placeholder}</option>
    {choices.map(choice => <option key={choice} value={choice}>
      {format ? format(choice) : choice.charAt(0).toUpperCase() + choice.slice(1)}
    </option>)}
  </select>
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
  const [pageSize, setPageSize] = useState(RULE_PAGE_SIZE)
  const [retry, setRetry] = useState(0)
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [wholeLibrary, setWholeLibrary] = useState<{ total: number; refresh: number }>()
  const [saveOpen, setSaveOpen] = useState(false)
  const [viewError, setViewError] = useState('')
  const pageState = useLibraryPage(query, pageSize, offset, refresh + retry)
  const { page, lastPage, loading, problem } = pageState
  const records = page?.items ?? lastPage?.items ?? []
  const { counts, facets } = page ?? lastPage ?? {}
  const activeQuery = !!ruleParams({ ...query, starred: starredOnly ? undefined : query.starred, sort: undefined }).size
  const allSelected = wholeLibrary?.refresh === refresh ? wholeLibrary : undefined
  const selected = allSelected ? records : records.filter(rule => checked.has(rule.id))
  const canSelectLibrary = !loading && !activeQuery && !starredOnly && !savedView && !allSelected
    && selected.length === records.length && selected.length > 0 && (page?.counts.total ?? 0) > selected.length

  useEffect(() => {
    if (page && offset > 0 && offset >= page.matches) {
      setOffset(Math.max(0, Math.floor((page.matches - 1) / pageSize) * pageSize))
      setChecked(new Set())
    }
  }, [page, offset, pageSize])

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
      <div><h1>{title}</h1>
        {counts && !starredOnly ? <p className="library-summary">
          <span>{number.format(counts.total)} {counts.total === 1 ? 'rule' : 'rules'}</span>
          <span><i aria-hidden="true" />{number.format(counts.eligible)} profile ready</span>
        </p> : <p>{starredOnly ? 'Rules marked for quick access.' : 'Find and review your saved Sigma rules.'}</p>}
        {!starredOnly && <LibraryMatcherSummary refresh={refresh} />}
      </div>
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
          <select aria-label="Filter by validation" value={query.needs_attention ? 'attention' : query.status ?? ''}
            onChange={event => {
              const status = event.target.value
              updateQuery({ ...query, status: status && status !== 'attention' ? status as Outcome : undefined,
                needs_attention: status === 'attention' || undefined })
            }}>
            <option value="">Outcome: All</option>
            <option value="attention">Needs attention</option>
            {statusOptions.map(status => <option key={status} value={status}>{outcomes[status]}</option>)}
          </select>
          <select aria-label="Filter by severity" value={query.high_severity ? 'high_critical' : query.level ?? ''}
            onChange={event => {
              const level = event.target.value
              updateQuery({ ...query, level: level && level !== 'high_critical' ? level as RuleLevel : undefined,
                high_severity: level === 'high_critical' || undefined })
            }}>
            <option value="">Severity: All</option>
            <option value="high_critical">High or critical</option>
            {levels.map(level => <option key={level} value={level}>{level[0].toUpperCase() + level.slice(1)}</option>)}
          </select>
          <FacetSelect label="Filter by platform" placeholder="Platform: All" value={query.platform} options={facets?.platforms}
            onChange={platform => updateQuery({ ...query, platform })} />
          <select aria-label="Filter by origin" value={query.origin ?? ''}
            onChange={event => updateQuery({ ...query, origin: (event.target.value || undefined) as RuleOrigin | undefined })}>
            <option value="">Origin: All</option><option value="authored">Authored</option><option value="imported">Imported</option>
          </select>
          <FacetSelect label="Filter by MITRE ATT&CK" placeholder="MITRE ATT&CK" value={query.attack_tag} options={facets?.attack_tags}
            format={attackTagLabel} onChange={attack_tag => updateQuery({ ...query, attack_tag })} />
          <FacetSelect label="Filter by Sigma status" placeholder="Sigma status: All" value={query.sigma_status} options={facets?.sigma_statuses}
            onChange={sigma_status => updateQuery({ ...query, sigma_status })} />
        </div>
        <button type="button" className="button secondary small-button save-view-button" onClick={() => { setSaveOpen(value => !value); setViewError('') }}
          aria-expanded={saveOpen}><BookmarkPlus size={15} aria-hidden="true" /> Save view</button>
      </div>
      <div className="table-meta">
        <span role="status">{loading ? 'Updating rules…' : problem ? 'Rules unavailable'
          : number.format(page?.matches ?? 0) + ' matching ' + (page?.matches === 1 ? 'rule' : 'rules')}</span>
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
        <label className="table-sort" title="Sort rules"><ListFilter size={15} aria-hidden="true" />
          <select aria-label="Sort rules" value={query.sort ?? 'updated'}
            onChange={event => updateQuery({ ...query, sort: event.target.value as RuleSort })}>
            <option value="updated">Recently updated</option><option value="oldest">Oldest updated</option>
            <option value="title">Title A–Z</option><option value="title_desc">Title Z–A</option><option value="revisions">Most revisions</option>
          </select>
        </label>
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
        <RulePageControls page={page} offset={offset} loading={loading} pageSize={pageSize}
          onPage={selectPage} onPageSize={value => { setPageSize(value); selectPage(0) }} />
      </>}
    </section>
  </div>
}
