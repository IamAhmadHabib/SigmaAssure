import { ArrowUpRight, ChevronLeft, ChevronRight, FileCode2, FileUp, History, LoaderCircle, Play, Search } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from './api'
import type { DetectionRunPage, RuleSummary } from './api'
import { DetectionRunDetail } from './DetectionRunDetail'
import { useLibraryPage } from './useLibraryPage'
import { detectionRunHref } from './workspace'
import './detection-runs.css'

const pageSize = 12
const maxFileBytes = 1024 * 1024

type Props = { runId?: string; ruleId?: string; revision?: number; refresh: number; onOpenRun: (href: string) => void }

export default function DetectionRuns({ runId, ...props }: Props) {
  if (runId) return <DetectionRunDetail id={runId} />
  return <div className="page runs-page">
    <header className="page-title">
      <div><h1>Detection runs</h1><p>Run saved Sigma revisions against a local Sysmon JSON file.</p></div>
    </header>
    <div className="run-layout">
      <NewRun {...props} />
      <RecentRuns />
    </div>
  </div>
}

function fileAsBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.addEventListener('load', () => {
      const url = String(reader.result)
      resolve(url.slice(url.indexOf(',') + 1))
    })
    reader.addEventListener('error', () => reject(new Error('The browser could not read this file.')))
    reader.readAsDataURL(file)
  })
}

function revisionNumber(number: number, last: number) {
  return Number.isInteger(number) && number > 0 && number <= last
}

function NewRun({ ruleId, revision, refresh, onOpenRun }: Omit<Props, 'runId'>) {
  const upload = useId()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<RuleSummary>()
  const [prefilling, setPrefilling] = useState(Boolean(ruleId))
  const [baseline, setBaseline] = useState(1)
  const [candidate, setCandidate] = useState(1)
  const [compare, setCompare] = useState(false)
  const [file, setFile] = useState<File>()
  const [loadingSample, setLoadingSample] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const requestId = useRef<string | undefined>(undefined)
  const mounted = useRef(false)
  const query = useMemo(() => ({ q: search.trim() }), [search])
  const choices = useLibraryPage(query, 5, 0, refresh)

  useEffect(() => {
    mounted.current = true
    const controller = new AbortController()
    if (ruleId) {
      void api.rule(ruleId, controller.signal).then(rule => {
        if (controller.signal.aborted) return
        if (revision && !revisionNumber(revision, rule.revision.number)) throw new Error('The requested revision was not found.')
        const number = revision ?? rule.revision.number
        setSelected(rule)
        setBaseline(number)
        setCandidate(number === 1 ? rule.revision.number : number - 1)
      }).catch(error => { if (!controller.signal.aborted) setProblem(error.message) })
        .finally(() => { if (!controller.signal.aborted) setPrefilling(false) })
    }
    return () => { mounted.current = false; controller.abort() }
  }, [ruleId, revision])

  function resetRequest() {
    requestId.current = undefined
    setProblem('')
  }

  function choose(rule: RuleSummary) {
    setSelected(rule)
    setBaseline(rule.revision.number)
    setCandidate(Math.max(1, rule.revision.number - 1))
    setCompare(false)
    resetRequest()
  }

  const last = selected?.revision.number ?? 0
  const ready = Boolean(file && selected && revisionNumber(baseline, last)
    && (!compare || (candidate !== baseline && revisionNumber(candidate, last))))

  async function useSample() {
    resetRequest()
    setLoadingSample(true)
    try {
      const response = await fetch('/api/detection-runs/sample-events')
      if (!response.ok) throw new Error('Could not load the sample events.')
      const content = await response.blob()
      if (mounted.current) setFile(new File([content], 'sysmon-process-create.json', { type: 'application/json' }))
    } catch {
      if (mounted.current) setProblem('Could not load the sample events. Try again or choose a local JSON file.')
    } finally {
      if (mounted.current) setLoadingSample(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ready || !selected || !file || busy || loadingSample) return
    setProblem('')
    setBusy(true)
    const controller = new AbortController()
    const resolveRevision = async (number: number) => number === selected.revision.number ? selected.revision.id
      : (await api.revision(selected.id, number, controller.signal)).revision.id
    try {
      const [events_base64, baseline_revision_id, candidate_revision_id] = await Promise.all([
        fileAsBase64(file), resolveRevision(baseline), compare ? resolveRevision(candidate) : null,
      ])
      if (!mounted.current) return
      const report = await api.startDetectionRun({
        request_id: requestId.current ??= crypto.randomUUID(), baseline_revision_id, candidate_revision_id,
        filename: file.name, events_base64,
      })
      if (mounted.current) onOpenRun(detectionRunHref(report.id))
    } catch (error) {
      if (mounted.current) setProblem(error instanceof Error ? error.message : 'The run could not be started.')
    } finally {
      controller.abort()
      if (mounted.current) setBusy(false)
    }
  }

  return <form className="panel" onSubmit={event => void submit(event)} aria-busy={busy}>
    <header className="section-head"><h2>New run</h2><span className="run-engine">Local Chainsaw</span></header>
    <div className="run-form">
      <fieldset disabled={busy}>
        <legend>Saved rule</legend>
        {prefilling ? <p className="status-line" role="status">Opening saved rule…</p> : selected ? <>
          <div className="run-picked">
            <FileCode2 size={18} aria-hidden="true" />
            <span><strong>{selected.validation.title || selected.filename}</strong><code>{selected.filename}</code></span>
            <button type="button" className="button ghost small-button" onClick={() => {
              setSelected(undefined); setSearch(''); resetRequest()
            }}>Change</button>
          </div>
          <div className="run-versions">
            <label>{compare ? 'Baseline revision' : 'Revision'}
              <input type="number" min={1} max={last} required value={Number.isNaN(baseline) ? '' : baseline}
                onChange={event => { setBaseline(event.target.valueAsNumber); resetRequest() }} />
            </label>
            {compare && <label>Candidate revision
              <input type="number" min={1} max={last} required value={Number.isNaN(candidate) ? '' : candidate}
                onChange={event => { setCandidate(event.target.valueAsNumber); resetRequest() }} />
            </label>}
          </div>
          {last > 1 && <label className="run-compare-option">
            <input type="checkbox" checked={compare} onChange={event => { setCompare(event.target.checked); resetRequest() }} />
            Compare with another revision
          </label>}
          {compare && candidate === baseline && <p className="run-hint">Choose different revision numbers.</p>}
        </> : <>
          <label className="search-field run-search">
            <Search size={16} aria-hidden="true" />
            <input type="search" aria-label="Find a saved rule" placeholder="Search saved rules…" value={search}
              maxLength={180} onChange={event => setSearch(event.target.value)} />
          </label>
          <ul className="run-choices" aria-label="Saved rules" aria-busy={choices.loading}>
            {choices.page?.items.map(rule => <li key={rule.id}>
              <button type="button" onClick={() => choose(rule)}>
                <FileCode2 size={16} aria-hidden="true" />
                <span><strong>{rule.validation.title || rule.filename}</strong><code>{rule.filename}</code></span>
                <small>v{rule.revision.number}</small>
              </button>
            </li>)}
          </ul>
          {choices.loading && <p className="run-hint" role="status">Finding rules…</p>}
          {choices.problem && <p className="alert" role="alert">{choices.problem}</p>}
          {!choices.loading && choices.page?.items.length === 0 && <p className="run-hint">No matching saved rules.</p>}
        </>}
      </fieldset>
      <fieldset disabled={busy || loadingSample}>
        <legend>Event file</legend>
        <label className="run-upload" htmlFor={upload}>
          <span className="run-upload-icon"><FileUp size={19} aria-hidden="true" /></span>
          <span><strong>{file?.name ?? 'Choose a JSON file'}</strong>
            <small>{file ? Math.ceil(file.size / 1024) + ' KiB · Select to replace' : 'Sysmon Event ID 1 · Up to 1 MiB and 1,000 records'}</small></span>
          <input id={upload} type="file" accept=".json,application/json" aria-label="Sysmon JSON event file"
            onChange={event => {
              const next = event.target.files?.[0]
              event.target.value = ''
              if (!next) return
              resetRequest()
              if (!next.name.toLowerCase().endsWith('.json') || !next.size || next.size > maxFileBytes) {
                setFile(undefined); setProblem('Choose a non-empty .json file up to 1 MiB.'); return
              }
              setFile(next)
            }} />
        </label>
        <div className="actions">
          <button type="button" className="button secondary small-button" onClick={() => void useSample()}>
            {loadingSample ? 'Loading sample…' : 'Use sample events'}
          </button>
          <a className="button ghost small-button" href="#lab">Import EVTX in Lab runs</a>
        </div>
      </fieldset>
      {problem && <p className="alert" role="alert">{problem}</p>}
    </div>
    <footer className="run-form-footer">
      {busy && <span role="status">Checking the event file with Chainsaw…</span>}
      <button className="button primary" type="submit" disabled={busy || loadingSample || !ready}>
        {busy ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
        {busy ? 'Running…' : compare ? 'Compare revisions' : 'Run detection'}
      </button>
    </footer>
  </form>
}

function RecentRuns() {
  const [offset, setOffset] = useState(0)
  const [page, setPage] = useState<DetectionRunPage>()
  const [problem, setProblem] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    void api.detectionRuns(offset, controller.signal).then(next => {
      if (!controller.signal.aborted) setPage(next)
    }).catch(error => { if (!controller.signal.aborted) setProblem(error.message) })
    return () => controller.abort()
  }, [offset, retry])

  function move(next: number) {
    setPage(undefined)
    setProblem('')
    setOffset(next)
  }

  return <section className="panel" aria-labelledby="recent-detection-runs">
    <header className="section-head"><h2 id="recent-detection-runs">Recent runs</h2>
      {page && <span className="run-engine">{page.total.toLocaleString()}</span>}
    </header>
    {problem ? <div className="run-request-error"><p className="alert" role="alert">{problem}</p>
      <button className="button secondary small-button" onClick={() => { setProblem(''); setRetry(value => value + 1) }}>Retry</button>
    </div> : !page ? <p className="status-line run-list-loading" role="status">Loading runs…</p>
      : !page.items.length ? <div className="empty-block"><History size={23} aria-hidden="true" /><p>Completed and interrupted runs will appear here.</p></div>
        : <ul className="run-list">{page.items.map(run => <li key={run.id}>
          <a href={detectionRunHref(run.id)}>
            <span><strong>{run.baseline.title}</strong>
              <small>{run.candidate ? 'v' + run.baseline.revision_number + ' → v' + run.candidate.revision_number
                : 'Revision ' + run.baseline.revision_number} · {run.inputs.filename}</small>
              <small>{new Date(run.created_at).toLocaleString()}</small></span>
            <span className="run-list-end">{run.state === 'finished' ? 'Recorded' : run.state === 'running' ? 'Running' : 'Interrupted'}
              <ArrowUpRight size={14} aria-hidden="true" /></span>
          </a>
        </li>)}</ul>}
    {page && page.total > pageSize && <div className="run-pagination">
      <span>{offset + 1}–{offset + page.items.length} of {page.total}</span>
      <div className="actions">
        <button className="icon-button square" type="button" aria-label="Previous runs" disabled={!offset}
          onClick={() => move(offset - pageSize)}><ChevronLeft size={16} /></button>
        <button className="icon-button square" type="button" aria-label="Next runs" disabled={offset + pageSize >= page.total}
          onClick={() => move(offset + pageSize)}><ChevronRight size={16} /></button>
      </div>
    </div>}
  </section>
}
