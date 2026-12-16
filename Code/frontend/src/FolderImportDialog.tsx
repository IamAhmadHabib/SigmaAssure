import { ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, FolderOpen, FolderUp, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { api } from './api'
import type { CorpusOutcome, CorpusSnapshot, CorpusVerification, MatcherAssessment, MatcherAvailability, MatcherLoadState } from './api'
import { MatcherLoadBadge, matcherLabels } from './MatcherLoad'
import { OutcomeBadge } from './Validation'
import { downloadFile, studioHref } from './workspace'
import './folder-import.css'

const BATCH_SIZE = 24
const PAGE_SIZE = 20
const MAX_YAML_BYTES = 64 * 1024
const LABELS = { eligible: 'Passed', excluded: 'Outside profile', invalid: 'Failed' }
const FILTERS = ['all', 'eligible', 'excluded', 'invalid'] as const
type Filter = (typeof FILTERS)[number]
type MatcherFilter = 'all' | 'unchecked' | MatcherLoadState
type Operation = 'verify' | 'import' | 'match'
type Selection = { name: string; files: File[]; ignored: number }

function filePath(file: File, pinned = false) {
  const path = file.webkitRelativePath || file.name
  return pinned ? path.slice(path.indexOf('/') + 1) : path
}

function unreadable(path: string, code: string, message: string): CorpusOutcome {
  return {
    path, status: 'invalid', title: null, diagnostics: [{ code, message, line: null }],
    metadata: null, sha256: null, verified_manifest_sha256: null, rule_id: null, revision_id: null, disposition: 'skipped',
  }
}

async function readSource(file: File, path: string): Promise<[string, string] | CorpusOutcome> {
  if (file.size > MAX_YAML_BYTES) return unreadable(path, 'file_size', 'The file exceeds the 64 KiB YAML limit.')
  try {
    const bytes = await file.arrayBuffer()
    const source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
    return [path, source]
  } catch {
    return unreadable(path, 'file_encoding', 'Could not read the file as UTF-8.')
  }
}

async function hashSelection(files: File[]) {
  if (!crypto.subtle) throw new Error('Open the local SigmaAssure preview to verify this snapshot.')
  if (files.length > 3000) throw new Error('Choose the pinned process_creation folder, which contains fewer than 3,000 YAML files.')
  const hashes = new Map<string, string>()
  for (let offset = 0; offset < files.length; offset += BATCH_SIZE) {
    const batch = await Promise.all(files.slice(offset, offset + BATCH_SIZE).map(async file => {
      const path = filePath(file, true)
      if (file.size > MAX_YAML_BYTES) throw new Error(path + ' exceeds the 64 KiB YAML limit.')
      const bytes = await file.arrayBuffer()
      const digest = await crypto.subtle.digest('SHA-256', bytes)
      return [path, Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('')] as const
    }))
    for (const [path, digest] of batch) {
      if (hashes.has(path)) throw new Error('The folder repeats the path ' + path + '.')
      hashes.set(path, digest)
    }
  }
  return Object.fromEntries(hashes)
}

export default function FolderImportDialog({ onClose, onImported }: { onClose: () => void; onImported: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const work = useRef<{ pause: boolean } | null>(null)
  const heading = useId()
  const [selection, setSelection] = useState<Selection>()
  const [commit, setCommit] = useState('')
  const [snapshots, setSnapshots] = useState<CorpusSnapshot[]>([])
  const [snapshotId, setSnapshotId] = useState('')
  const [verification, setVerification] = useState<CorpusVerification>()
  const [snapshotProblem, setSnapshotProblem] = useState('')
  const [matcher, setMatcher] = useState<MatcherAvailability>()
  const [matcherProblem, setMatcherProblem] = useState('')
  const [assessments, setAssessments] = useState<Map<string, MatcherAssessment>>(new Map())
  const [matcherFilter, setMatcherFilter] = useState<MatcherFilter>('all')
  const [profile, setProfile] = useState<string>()
  const [rows, setRows] = useState<CorpusOutcome[]>([])
  const [started, setStarted] = useState(false)
  const [operation, setOperation] = useState<Operation>()
  const [pausing, setPausing] = useState(false)
  const [problem, setProblem] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const snapshot = snapshots.find(item => item.id === snapshotId)
  const running = operation !== undefined
  const commitInput = snapshot?.commit ?? commit.trim().toLowerCase()
  const validCommit = !commitInput || /^[0-9a-f]{40}$/.test(commitInput)
  const total = selection?.files.length ?? 0
  const complete = total > 0 && rows.length === total
  const percentComplete = total ? Math.floor(rows.length * 100 / total) : 0
  const processed = rows.length.toLocaleString() + ' of ' + total.toLocaleString() + ' files processed'
  const counts = rows.reduce((data, row) => {
    data[row.status] += 1
    return data
  }, { eligible: 0, excluded: 0, invalid: 0 })
  const verifiedFiles = snapshot ? rows.filter(row => row.verified_manifest_sha256 === snapshot.manifest_sha256).length : 0
  const verifiedSnapshot = !!snapshot && !!verification?.verified && complete && verifiedFiles === snapshot.file_count
  const revisionIds = [...new Set(rows.flatMap(row => row.revision_id ? [row.revision_id] : []))]
  const matcherCounts = { loaded: 0, compatible: 0, skipped: 0, error: 0, unchecked: revisionIds.length - assessments.size }
  for (const result of assessments.values()) {
    matcherCounts[result.state] += 1
    if (result.state === 'loaded' && result.adaptation) matcherCounts.compatible += 1
  }
  const pendingMatcher = revisionIds.filter(id => !assessments.has(id) || assessments.get(id)?.state === 'error')
  const needle = query.trim().toLowerCase()
  const visible = rows.filter(row => (filter === 'all' || row.status === filter)
    && (matcherFilter === 'all' || (assessments.get(row.revision_id ?? '')?.state ?? 'unchecked') === matcherFilter)
    && (!needle || row.path.toLowerCase().includes(needle) || row.title?.toLowerCase().includes(needle)))

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void api.corpusSnapshots(controller.signal).then(setSnapshots).catch(error => {
      if (!controller.signal.aborted) setSnapshotProblem(error.message)
    })
    void api.matcherAvailability(controller.signal).then(setMatcher).catch(error => {
      if (!controller.signal.aborted) setMatcherProblem(error.message)
    })
    return () => controller.abort()
  }, [])

  function choose(files: FileList | null) {
    if (!files?.length) return
    const chosen = Array.from(files).filter(file => /\.ya?ml$/i.test(file.name))
    chosen.sort((a, b) => filePath(a).localeCompare(filePath(b)))
    setSelection({
      name: files[0].webkitRelativePath.split('/')[0] || 'Selected folder',
      files: chosen, ignored: files.length - chosen.length,
    })
    setVerification(undefined)
    setProblem(chosen.length ? '' : 'The selected folder has no .yml or .yaml files.')
  }

  async function run() {
    if (!selection || !total || work.current || !validCommit || complete) return
    const job = { pause: false }
    work.current = job
    setOperation(snapshot && !verification?.verified ? 'verify' : 'import')
    setProblem('')
    let completed = rows.length
    let sent = false
    try {
      if (snapshot && !verification?.verified) {
        const verified = await api.verifyCorpus(snapshot.id, await hashSelection(selection.files))
        setVerification(verified)
        if (!verified.verified) return
      }
      setStarted(true)
      setOperation('import')
      while (completed < total && !job.pause) {
        const batch = selection.files.slice(completed, completed + BATCH_SIZE)
        const sources: [string, string][] = []
        const results = new Map<string, CorpusOutcome>()
        for (const source of await Promise.all(batch.map(file => readSource(file, filePath(file, !!snapshot))))) {
          if (Array.isArray(source)) sources.push(source)
          else results.set(source.path, source)
        }
        if (sources.length) {
          sent = true
          const report = await api.importFolderBatch(Object.fromEntries(sources), commitInput || null, snapshot?.id)
          if (snapshot && report.snapshot?.manifest_sha256 !== snapshot.manifest_sha256) {
            throw new Error('The pinned manifest changed. Reopen the importer and verify the folder again.')
          }
          setProfile(report.profile_version)
          for (const item of report.items) results.set(item.path, item)
        }
        const normalized = batch.map(file => {
          const item = results.get(filePath(file, !!snapshot))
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
      setOperation(undefined)
      setPausing(false)
      if (sent) onImported()
    }
  }

  async function runMatcher() {
    if (!matcher?.available || work.current || !complete || !pendingMatcher.length) return
    const job = { pause: false }
    work.current = job
    setOperation('match')
    setProblem('')
    try {
      for (let offset = 0; offset < pendingMatcher.length && !job.pause; offset += BATCH_SIZE) {
        const batch = pendingMatcher.slice(offset, offset + BATCH_SIZE)
        const result = await api.matcherLoad(batch)
        if (result.profile.fingerprint !== matcher.profile.fingerprint) throw new Error('The matcher profile changed. Reopen the importer to continue.')
        const found = new Map(result.items.map(item => [item.revision_id, item]))
        if (batch.some(id => !found.has(id))) throw new Error('The matcher returned an incomplete batch. Resume to retry it.')
        setAssessments(previous => new Map([...previous, ...found]))
      }
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Could not finish the current matcher batch.')
    } finally {
      work.current = null
      setOperation(undefined)
      setPausing(false)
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
      snapshot: snapshot ?? null, verification: verification ?? null, verified_snapshot: verifiedSnapshot, verified_files: verifiedFiles,
      total_files: total, processed_files: rows.length, ignored_non_yaml: selection?.ignored ?? 0,
      counts: { passed: counts.eligible, failed: counts.invalid, outside_profile: counts.excluded },
      matcher: { profile: matcher?.profile ?? null, counts: matcherCounts },
      files: rows.map(row => ({ ...row, matcher_load: assessments.get(row.revision_id ?? '') ?? null })),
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
      {operation === 'verify' && <div className="folder-progress">
        <p role="status">Verifying the selected folder against the pinned manifest…</p>
        <progress aria-label="Snapshot verification in progress" />
      </div>}
      {operation === 'match' && <div className="folder-progress">
        <p role="status">Checking matcher load · {assessments.size.toLocaleString()} of {revisionIds.length.toLocaleString()} revisions checked</p>
        <progress aria-label="Matcher load progress" value={assessments.size} max={revisionIds.length} />
      </div>}
      {started && operation !== 'match' && <div className="folder-progress">
        <p role="status">{complete ? 'Complete' : running ? 'Importing' : 'Paused'} · {processed}</p>
        <strong className="folder-percent" aria-hidden="true">{percentComplete}%</strong>
        <progress aria-label="Folder import progress" aria-valuetext={processed} value={rows.length} max={total} />
      </div>}
    </header>
    <div className="dialog-body">
      <div className="folder-inputs">
        <input type="file" multiple className="sr-only" tabIndex={-1} aria-label="SigmaHQ folder" disabled={started || running}
          ref={node => { picker.current = node; node?.setAttribute('webkitdirectory', '') }}
          onChange={event => choose(event.target.files)} />
        <div className="folder-picker">
          <button type="button" className="button secondary" autoFocus disabled={started || running} onClick={() => picker.current?.click()}>
            <FolderOpen size={16} aria-hidden="true" /> Choose folder
          </button>
          {selection && <div>
            <strong>{selection.name}</strong>
            <p>{total} YAML {total === 1 ? 'file' : 'files'}{selection.ignored > 0 &&
              ` · ${selection.ignored} other ${selection.ignored === 1 ? 'file' : 'files'} ignored`}</p>
          </div>}
        </div>
        <div className="folder-identity">
          <label className="form-field">Corpus identity
            <select value={snapshotId} disabled={started || running} onChange={event => {
              setSnapshotId(event.target.value)
              setVerification(undefined)
              setProblem('')
            }}>
              <option value="">Local folder · reported identity</option>
              {snapshots.map(item => <option key={item.id} value={item.id}>Verify pinned {item.name}</option>)}
            </select>
          </label>
          {snapshot ? <p className="folder-meta">
            Choose <code>{snapshot.subtree}</code> from commit <code title={snapshot.commit}>{snapshot.commit.slice(0, 12)}</code>.
            The manifest covers {snapshot.file_count.toLocaleString()} YAML files.
          </p> : <label className="form-field">SigmaHQ commit (optional)
            <input value={commit} placeholder="40-character Git SHA" autoComplete="off" disabled={started || running} maxLength={60}
              aria-invalid={!validCommit} onChange={event => setCommit(event.target.value)} />
            <small>{validCommit ? 'Recorded as the reported commit for these files.' : 'Enter the full 40-character hexadecimal commit.'}</small>
          </label>}
          {snapshotProblem && <p className="error-text">Pinned snapshot unavailable. {snapshotProblem}</p>}
        </div>
      </div>
      {verification && !verification.verified && <SnapshotMismatch verification={verification} />}
      {verification?.verified && started && <p className={verifiedSnapshot ? 'verified-source' : 'folder-meta'} role="status">
        {verifiedSnapshot ? 'Verified SigmaHQ snapshot' : 'Checking pinned file bytes on save'} · {verifiedFiles.toLocaleString()} of {snapshot?.file_count.toLocaleString()} files verified
      </p>}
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
        {complete && revisionIds.length > 0 && <section className="folder-matcher" aria-label="Chainsaw load inventory">
          <div className="folder-report-heading">
            <h3>Chainsaw load inventory {matcher && <code>v{matcher.profile.version}</code>}</h3>
            {matcher?.available && pendingMatcher.length > 0 && <button type="button" className="button secondary small-button"
              disabled={running} onClick={() => void runMatcher()}>
              {matcherCounts.unchecked > 0 ? (assessments.size > 0 ? 'Resume matcher check' : 'Check matcher load') : 'Retry matcher errors'}
            </button>}
          </div>
          <p className="folder-meta">Each check uses the pinned matcher and two synthetic Sysmon Process Create events.</p>
          {(matcher?.reason || matcherProblem) && <p className="folder-meta">{matcher?.reason || matcherProblem}</p>}
          <div className="folder-matcher-results">
            <ul aria-label="Matcher counts">
              {(['loaded', 'skipped', 'error', 'unchecked'] as const).map(state => <li key={state}>
                {state === 'unchecked' ? 'Unchecked' : matcherLabels[state]} <strong>{matcherCounts[state].toLocaleString()}</strong>
              </li>)}
              {matcherCounts.compatible > 0 && <li>Of loaded, adapted <strong>{matcherCounts.compatible.toLocaleString()}</strong></li>}
            </ul>
            {assessments.size > 0 && <select aria-label="Filter by matcher status" value={matcherFilter}
              onChange={event => { setMatcherFilter(event.target.value as MatcherFilter); setPage(0) }}>
              <option value="all">All matcher statuses</option>
              <option value="unchecked">Unchecked</option>
              {Object.entries(matcherLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>}
          </div>
        </section>}
        {rows.length > 0 && <>
          <label className="search-field folder-search">
            <span className="sr-only">Filter by file path or title</span>
            <input type="search" placeholder="Filter by file path or title…" value={query}
              onChange={event => { setQuery(event.target.value); setPage(0) }} />
          </label>
          <div className="folder-results">
            {visible.length ? <ul aria-label="File results">
              {visible.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(item =>
                <ResultRow key={item.path} item={item} assessment={assessments.get(item.revision_id ?? '')} />)}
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
      {(rows.length > 0 || verification) && <button type="button" className="button secondary" disabled={running} onClick={exportReport}>
        <ArrowDownToLine size={15} aria-hidden="true" /> Download report
      </button>}
      <div className="folder-footer-actions">
        {running ? <button type="button" className="button secondary" onClick={pause} disabled={pausing || operation === 'verify'}>
          {operation === 'verify' ? 'Verifying snapshot…' : pausing ? 'Finishing this batch…' : 'Pause after batch'}
        </button> : <>
          <button type="button" className="button secondary" onClick={onClose}>{started ? 'Done' : 'Cancel'}</button>
          {!complete && <button type="button" className="button primary" disabled={!total || !validCommit} onClick={() => void run()}>
            {started ? 'Resume import' : snapshot ? 'Verify and import' : 'Import folder'}
          </button>}
        </>}
      </div>
    </footer>
  </dialog>
}

function SnapshotMismatch({ verification }: { verification: CorpusVerification }) {
  const groups = [
    { label: 'Missing', paths: verification.missing },
    { label: 'Unexpected', paths: verification.unexpected },
    { label: 'Changed bytes', paths: verification.changed.map(file => file.path) },
  ]
  return <section className="folder-mismatch alert" role="alert">
    <p><strong>Folder verification failed.</strong> {verification.matching_files.toLocaleString()} of {verification.snapshot.file_count.toLocaleString()} expected files matched.</p>
    <ul>{groups.filter(group => group.paths.length > 0).map(group => <li key={group.label}>
      <strong>{group.label} · {group.paths.length.toLocaleString()}</strong>
      <code>{group.paths.slice(0, 2).join(', ')}{group.paths.length > 2 && ' …'}</code>
    </li>)}</ul>
  </section>
}

function ResultRow({ item, assessment }: { item: CorpusOutcome; assessment?: MatcherAssessment }) {
  return <li className="folder-result">
    <div>
      {item.rule_id ? <a href={studioHref(item.rule_id, 1)} target="_blank" rel="noreferrer">
        {item.title || item.path}<ArrowUpRight size={13} aria-hidden="true" />
      </a> : <strong>{item.title || item.path}</strong>}
      {item.title && <code>{item.path}</code>}
    </div>
    <div className="actions folder-result-states">
      <OutcomeBadge status={item.status} label={LABELS[item.status]} />
      {assessment && <MatcherLoadBadge assessment={assessment} />}
    </div>
    <div className="folder-result-detail">
      {item.verified_manifest_sha256 && <span className="verified-source">Verified source</span>}
      {item.disposition !== 'imported' && <span>{{
        skipped: 'File not saved', existing: 'Existing source', restored: 'Restored',
      }[item.disposition]}</span>}
      {item.diagnostics.length > 0 && <details>
        <summary>{item.diagnostics.length === 1 ? '1 diagnostic' : `${item.diagnostics.length} diagnostics`}</summary>
        <ul>{item.diagnostics.map((note, index) => <li key={note.code + index}>
          {note.line && <b>Line {note.line} · </b>}{note.message}
        </li>)}</ul>
      </details>}
      {assessment && assessment.state !== 'loaded' && <span>{assessment.message}</span>}
    </div>
  </li>
}
