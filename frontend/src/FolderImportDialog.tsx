import { ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, FolderOpen, FolderUp, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { api } from './api'
import type { CorpusOutcome } from './api'
import { OutcomeBadge } from './Validation'
import { downloadFile, studioHref } from './workspace'
import './folder-import.css'

const BATCH_SIZE = 24
const PAGE_SIZE = 20
const MAX_YAML_BYTES = 64 * 1024
const LABELS = { eligible: 'Passed', excluded: 'Outside profile', invalid: 'Failed' }
const FILTERS = ['all', 'eligible', 'excluded', 'invalid'] as const
type Filter = (typeof FILTERS)[number]
type Selection = { name: string; files: File[]; ignored: number }

function filePath(file: File) {
  return file.webkitRelativePath || file.name
}

function unreadable(file: File, code: string, message: string): CorpusOutcome {
  return {
    path: filePath(file), status: 'invalid', title: null, diagnostics: [{ code, message, line: null }],
    metadata: null, sha256: null, rule_id: null, revision_id: null, disposition: 'skipped',
  }
}

async function readSource(file: File): Promise<[string, string] | CorpusOutcome> {
  if (file.size > MAX_YAML_BYTES) return unreadable(file, 'file_size', 'The file exceeds the 64 KiB YAML limit.')
  try {
    const bytes = await file.arrayBuffer()
    const source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    return [filePath(file), source]
  } catch {
    return unreadable(file, 'file_encoding', 'Could not read the file as UTF-8.')
  }
}

export default function FolderImportDialog({ onClose, onImported }: { onClose: () => void; onImported: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const work = useRef<{ pause: boolean } | null>(null)
  const heading = useId()
  const [selection, setSelection] = useState<Selection>()
  const [commit, setCommit] = useState('')
  const [profile, setProfile] = useState<string>()
  const [rows, setRows] = useState<CorpusOutcome[]>([])
  const [started, setStarted] = useState(false)
  const [running, setRunning] = useState(false)
  const [pausing, setPausing] = useState(false)
  const [problem, setProblem] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const commitInput = commit.trim().toLowerCase()
  const validCommit = !commitInput || /^[0-9a-f]{40}$/.test(commitInput)
  const total = selection?.files.length ?? 0
  const complete = total > 0 && rows.length === total
  const percentComplete = total ? Math.floor(rows.length * 100 / total) : 0
  const processed = rows.length.toLocaleString() + ' of ' + total.toLocaleString() + ' files processed'
  const counts = rows.reduce((data, row) => {
    data[row.status] += 1
    return data
  }, { eligible: 0, excluded: 0, invalid: 0 })
  const needle = query.trim().toLowerCase()
  const visible = rows.filter(row => (filter === 'all' || row.status === filter)
    && (!needle || row.path.toLowerCase().includes(needle) || row.title?.toLowerCase().includes(needle)))

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  function choose(files: FileList | null) {
    if (!files?.length) return
    const chosen = Array.from(files).filter(file => /\.ya?ml$/i.test(file.name))
    chosen.sort((a, b) => filePath(a).localeCompare(filePath(b)))
    setSelection({
      name: files[0].webkitRelativePath.split('/')[0] || 'Selected folder',
      files: chosen, ignored: files.length - chosen.length,
    })
    setProblem(chosen.length ? '' : 'The selected folder has no .yml or .yaml files.')
  }

  async function run() {
    if (!selection || !total || work.current || !validCommit || complete) return
    const job = { pause: false }
    work.current = job
    setStarted(true)
    setRunning(true)
    setProblem('')
    let completed = rows.length
    let sent = false
    try {
      while (completed < total && !job.pause) {
        const batch = selection.files.slice(completed, completed + BATCH_SIZE)
        const sources: [string, string][] = []
        const results = new Map<string, CorpusOutcome>()
        for (const source of await Promise.all(batch.map(readSource))) {
          if (Array.isArray(source)) sources.push(source)
          else results.set(source.path, source)
        }
        if (sources.length) {
          sent = true
          const report = await api.importFolderBatch(Object.fromEntries(sources), commitInput || null)
          setProfile(report.profile_version)
          for (const item of report.items) results.set(item.path, item)
        }
        const normalized = batch.map(file => {
          const item = results.get(filePath(file))
          if (!item) throw new Error('The server returned an incomplete batch. Resume import to retry it.')
          return item
        })
        setRows(current => [...current, ...normalized])
        completed += batch.length
      }
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Could not import the current batch.')
    } finally {
      work.current = null
      setRunning(false)
      setPausing(false)
      if (sent) onImported()
    }
  }

  function pause() {
    if (work.current) {
      work.current.pause = true
      setPausing(true)
    }
  }

  function exportReport() {
    const content = {
      folder: selection?.name, reported_commit: commitInput || null, profile_version: profile ?? null,
      total_files: total, processed_files: rows.length, ignored_non_yaml: selection?.ignored ?? 0,
      counts: { passed: counts.eligible, failed: counts.invalid, outside_profile: counts.excluded },
      files: rows,
    }
    downloadFile('sigmaassure-folder-import.json', JSON.stringify(content, null, 2) + '\n', 'application/json')
  }

  return <dialog ref={dialog} className="import-dialog folder-dialog" aria-labelledby={heading}
    onCancel={event => { event.preventDefault(); if (!work.current) onClose() }}>
    <header className="folder-dialog-header">
      <div className="dialog-header">
        <span className="dialog-mark"><FolderUp size={19} aria-hidden="true" /></span>
        <div><h2 id={heading}>Import SigmaHQ folder</h2><p>Validate and save YAML files from a local folder and its subfolders.</p></div>
        <button type="button" className="icon-button close" aria-label="Close folder import" onClick={onClose}
          disabled={running}><X size={16} aria-hidden="true" /></button>
      </div>
      {started && <div className="folder-progress">
        <p role="status">{complete ? 'Complete' : running ? 'Importing' : 'Paused'} · {processed}</p>
        <strong className="folder-percent" aria-hidden="true">{percentComplete}%</strong>
        <progress aria-label="Folder import progress" aria-valuetext={processed} value={rows.length} max={total} />
      </div>}
    </header>
    <div className="dialog-body">
      <div className="folder-inputs">
        <input type="file" multiple className="sr-only" tabIndex={-1} aria-label="SigmaHQ folder" disabled={started}
          ref={node => { picker.current = node; node?.setAttribute('webkitdirectory', '') }}
          onChange={event => choose(event.target.files)} />
        <div className="folder-picker">
          <button type="button" className="button secondary" autoFocus disabled={started} onClick={() => picker.current?.click()}>
            <FolderOpen size={16} aria-hidden="true" /> Choose folder
          </button>
          {selection && <div>
            <strong>{selection.name}</strong>
            <p>{total} YAML {total === 1 ? 'file' : 'files'}{selection.ignored > 0 &&
              ` · ${selection.ignored} other ${selection.ignored === 1 ? 'file' : 'files'} ignored`}</p>
          </div>}
        </div>
        <label className="form-field">SigmaHQ commit (optional)
          <input value={commit} placeholder="40-character Git SHA" autoComplete="off" disabled={started} maxLength={60}
            aria-invalid={!validCommit} onChange={event => setCommit(event.target.value)} />
          <small>{validCommit ? 'Recorded as the reported commit for these files.' : 'Enter the full 40-character hexadecimal commit.'}</small>
        </label>
      </div>
      {started && <section className="folder-report" aria-label="Folder import results">
        <div className="folder-report-heading">
          <h3>Import results</h3>
          {profile && <code>{profile}</code>}
        </div>
        <div className="folder-counts" role="group" aria-label="Filter folder outcomes">
          {FILTERS.map(option => <button type="button" key={option} aria-pressed={option === filter}
            onClick={() => { setFilter(option); setPage(0) }}>
            <span>{option === 'all' ? 'All files' : LABELS[option]}</span>
            <strong>{option === 'all' ? rows.length : counts[option]}</strong>
          </button>)}
        </div>
        {rows.length > 0 && <>
          <label className="search-field folder-search">
            <span className="sr-only">Filter by file path or title</span>
            <input type="search" placeholder="Filter by file path or title…" value={query}
              onChange={event => { setQuery(event.target.value); setPage(0) }} />
          </label>
          <div className="folder-results">
            {visible.length ? <ul aria-label="File results">
              {visible.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(item => <ResultRow key={item.path} item={item} />)}
            </ul> : <p className="status-line">No files match these filters.</p>}
            {visible.length > PAGE_SIZE && <div className="table-footer">
              <span>{page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, visible.length)} of {visible.length}</span>
              <div className="actions">
                <button type="button" className="icon-button" disabled={page === 0} aria-label="Previous report page"
                  onClick={() => setPage(value => value - 1)}><ArrowLeft size={15} aria-hidden="true" /></button>
                <button type="button" className="icon-button" disabled={(page + 1) * PAGE_SIZE >= visible.length}
                  aria-label="Next report page" onClick={() => setPage(value => value + 1)}><ArrowRight size={15} aria-hidden="true" /></button>
              </div>
            </div>}
          </div>
        </>}
      </section>}
      {problem && <p role="alert" className="alert">{problem}</p>}
    </div>
    <footer className="dialog-footer">
      {rows.length > 0 && <button type="button" className="button secondary" disabled={running} onClick={exportReport}>
        <ArrowDownToLine size={15} aria-hidden="true" /> Download report
      </button>}
      <div className="folder-footer-actions">
        {running ? <button type="button" className="button secondary" onClick={pause} disabled={pausing}>
          {pausing ? 'Finishing this batch…' : 'Pause after batch'}
        </button> : <>
          <button type="button" className="button secondary" onClick={onClose}>{started ? 'Done' : 'Cancel'}</button>
          {!complete && <button type="button" className="button primary" disabled={!total || !validCommit} onClick={() => void run()}>
            {started ? 'Resume import' : 'Import folder'}
          </button>}
        </>}
      </div>
    </footer>
  </dialog>
}

function ResultRow({ item }: { item: CorpusOutcome }) {
  return <li className="folder-result">
    <div>
      {item.rule_id ? <a href={studioHref(item.rule_id, 1)} target="_blank" rel="noreferrer">
        {item.title || item.path}<ArrowUpRight size={13} aria-hidden="true" />
      </a> : <strong>{item.title || item.path}</strong>}
      {item.title && <code>{item.path}</code>}
    </div>
    <OutcomeBadge status={item.status} label={LABELS[item.status]} />
    <div className="folder-result-detail">
      {item.disposition !== 'imported' && <span>{{
        skipped: 'File not saved', existing: 'Existing source', restored: 'Restored',
      }[item.disposition]}</span>}
      {item.diagnostics.length > 0 && <details>
        <summary>{item.diagnostics.length === 1 ? '1 diagnostic' : `${item.diagnostics.length} diagnostics`}</summary>
        <ul>{item.diagnostics.map((note, index) => <li key={note.code + index}>
          {note.line && <b>Line {note.line} · </b>}{note.message}
        </li>)}</ul>
      </details>}
    </div>
  </li>
}
