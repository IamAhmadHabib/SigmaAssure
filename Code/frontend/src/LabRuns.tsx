import {
  ArrowLeft, ArrowUpRight, CheckCircle2, ChevronLeft, ChevronRight, CircleAlert, CircleDashed,
  Download, FileJson2, FileUp, HardDrive, History, LoaderCircle, MonitorCheck, ShieldCheck,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from './api'
import type { LabRun, LabRunPage } from './api'
import './detection-runs.css'
import './lab-runs.css'

const href = (id: string) => '#lab/' + id
const statusLabels = {
  COMPLETED: 'Completed', TIMED_OUT: 'Timed out', PREFLIGHT_FAILED: 'Preflight failed',
  CANCELLED: 'Cancelled', INFRA_ERROR: 'Infrastructure error',
}

export default function LabRuns({ runId }: { runId?: string }) {
  const [offset, setOffset] = useState(0)
  const [page, setPage] = useState<LabRunPage>()
  const [run, setRun] = useState<LabRun>()
  const [problem, setProblem] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const load = runId
      ? api.labRun(runId, signal).then(data => { if (!signal.aborted) setRun(data) })
      : api.labRuns(offset, signal).then(data => { if (!signal.aborted) setPage(data) })
    void load.catch(error => { if (!signal.aborted) setProblem(error.message) })
    return () => controller.abort()
  }, [offset, runId, retry])

  function move(next: number) {
    setPage(undefined)
    setOffset(next)
  }

  const pending = problem ? <div className="run-request-error">
    <p className="alert" role="alert">{problem}</p>
    <button className="button secondary small-button" onClick={() => { setProblem(''); setRetry(value => value + 1) }}>Retry</button>
  </div> : <p className="run-list-loading" role="status">Loading lab evidence…</p>

  if (runId) return <div className="page runs-page lab-page">
    <a className="back-link" href="#lab"><ArrowLeft size={15} /> Lab runs</a>
    {run ? <LabDetail run={run} /> : pending}
  </div>
  return <div className="page runs-page lab-page">
    <header className="page-title">
      <div><h1>Lab runs</h1><p>Review Windows guest checks and keep the original Sysmon captures together.</p></div>
    </header>
    <div className="run-layout">
      <ImportRun />
      <section className="panel">
        <header className="section-head"><h2>Imported runs</h2><span className="run-engine">{page?.total}</span></header>
        {!page ? pending : !page.total ? <div className="empty-block">
          <History size={23} /><p>Your first imported run will appear here.</p>
        </div> : <ul className="run-list">{page.items.map(item => <li key={item.run_id}>
          <a href={href(item.run_id)}>
            <span><strong>{item.run_id}</strong>
              <small>{statusLabels[item.status]} · {new Date(item.imported_at).toLocaleDateString()}</small></span>
            <span className="run-list-end">{item.issues.length ? 'Review' : 'Stored'} <ArrowUpRight size={14} /></span>
          </a>
        </li>)}</ul>}
        {page && page.total > 12 && <div className="run-pagination">
          <span>{offset + 1}–{offset + page.items.length} of {page.total}</span>
          <div className="actions">
            <button className="icon-button square" aria-label="Previous lab runs" disabled={!offset}
              onClick={() => move(offset - 12)}><ChevronLeft size={16} /></button>
            <button className="icon-button square" aria-label="Next lab runs" disabled={offset + 12 >= page.total}
              onClick={() => move(offset + 12)}><ChevronRight size={16} /></button>
          </div>
        </div>}
      </section>
    </div>
  </div>
}

function ImportRun() {
  const [report, setReport] = useState<File>()
  const [evtx, setEvtx] = useState<File>()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!report || busy) return
    setProblem('')
    setBusy(true)
    try {
      const result = await api.importLabRun(report, evtx)
      // Avoid redirecting a user who navigated away during a large upload.
      if (window.location.hash === '#lab') window.location.hash = href(result.run_id)
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'The lab run could not be imported.')
    } finally { setBusy(false) }
  }
  const files = [
    { name: 'run.json', help: 'Controller record · 256 KiB max', icon: FileJson2, file: report, set: setReport, limit: 262144 },
    { name: 'sysmon.evtx', help: 'Required for completed runs · 64 MiB max', icon: HardDrive, file: evtx, set: setEvtx, limit: 67108864 },
  ]
  return <form className="panel" onSubmit={submit}>
    <header className="section-head"><h2>Import lab evidence</h2><MonitorCheck size={18} /></header>
    <div className="run-form">
      <p className="lab-intro">Choose both files from the same M03 run folder. For a failed run without a capture, choose its report alone.</p>
      {files.map(({ name, help, icon: Icon, file, set, limit }) => <div key={name} className="lab-file">
        <label className="run-upload">
          <span className="run-upload-icon">{file ? <CheckCircle2 size={19} /> : <Icon size={19} />}</span>
          <span><strong>{name}</strong><small>{file ? file.size.toLocaleString() + ' bytes · Select to replace' : help}</small></span>
          <input type="file" accept={name === 'run.json' ? '.json' : '.evtx'} disabled={busy} aria-label={name}
            onChange={event => {
              const next = event.target.files?.[0]
              event.target.value = ''
              if (!next) return
              if (next.name.toLowerCase() !== name || !next.size || next.size > limit) {
                set(undefined)
                setProblem('Choose a nonempty ' + name + ' file within the size limit.')
              } else { set(next); setProblem('') }
            }} />
        </label>
        {file && <button className="button ghost small-button" type="button" disabled={busy} aria-label={'Remove ' + name}
          onClick={() => { set(undefined); setProblem('') }}>Remove</button>}
      </div>)}
      <p className="run-hint">SigmaAssure saves exact copies in the local database. Reports and logs can contain private host details.</p>
      {problem && <p className="alert" role="alert">{problem}</p>}
    </div>
    <footer className="run-form-footer">
      <button type="submit" className="button primary" disabled={!report || busy}>
        {busy ? <LoaderCircle size={15} className="spin" /> : <FileUp size={15} />}{busy ? 'Checking files…' : 'Import run'}
      </button>
    </footer>
  </form>
}

function LabDetail({ run }: { run: LabRun }) {
  const { window: times, environment, issues } = run
  const phases = [
    { label: 'Initial reset', ok: run.reset_before },
    { label: 'Preflight', ok: run.preflight },
    { label: 'EVTX hashes', ok: run.evtx_sha256 ? true : null },
    { label: 'Rollback', ok: run.reset_after },
  ]
  return <>
    <header className="page-title">
      <div><h1>{run.run_id}</h1><p>Controller status · {statusLabels[run.status]} · {run.manifest_id}</p></div>
      <span className={'lab-badge ' + (issues.length ? 'warning' : '')}>
        {issues.length ? <CircleAlert size={15} /> : <ShieldCheck size={15} />}{issues.length ? 'Needs review' : 'File checks passed'}
      </span>
    </header>
    <div className="run-layout">
      <div className="run-detail-stack">
        <section className="panel">
          <header className="section-head"><h2>Run checks</h2><MonitorCheck size={18} /></header>
          <div className="lab-phases">{phases.map(({ label, ok }) => <div key={label}>
            {ok === null ? <CircleDashed /> : ok ? <CheckCircle2 className="lab-ok" /> : <CircleAlert className="error-text" />}
            <strong>{label}</strong><small>{ok === null ? 'Unavailable' : ok ? 'Passed' : 'Failed'}</small>
          </div>)}</div>
          {issues.length > 0 && <ul className="lab-issues">{issues.map(issue => <li key={issue}>{issue}</li>)}</ul>}
        </section>
        <section className="panel run-inputs">
          <header className="section-head"><h2>Guest capture</h2><span className="run-engine">Sysmon · UTC</span></header>
          <dl className="lab-facts">
            <div><dt>Reported channel events</dt><dd>{run.event_count?.toLocaleString() ?? 'Unavailable'}</dd></div>
            <div><dt>Root process ID</dt><dd>{run.root_process_id ?? 'Unavailable'}</dd></div>
            <div><dt>Started</dt><dd>{times?.start ?? 'Unavailable'}</dd></div>
            <div><dt>Ended</dt><dd>{times?.end ?? 'Unavailable'}</dd></div>
            <div><dt>Flush interval</dt><dd>{times ? times.flush_sec + ' s' : 'Unavailable'}</dd></div>
            <div><dt>Snapshot</dt><dd>{environment.snapshot}</dd></div>
          </dl>
          <footer><p className="run-hint">Counts cover the full channel. Event attribution and independent effect verification are pending.</p></footer>
        </section>
      </div>
      <section className="panel run-inputs">
        <header className="section-head"><h2>Original evidence</h2><span className="run-engine">SHA-256</span></header>
        <dl>{(['run.json', 'sysmon.evtx'] as const).map(name => {
          const hash = name === 'run.json' ? run.report_sha256 : run.evtx_sha256
          return hash && <div key={name}><dt>
            <a className="lab-download" href={'/api/lab-runs/' + run.run_id + '/' + name} download={name}><Download size={14} /> {name}</a>
          </dt><dd><code>{hash}</code></dd></div>
        })}</dl>
        <details><summary>Environment and preflight</summary>
          <dl>
            <div><dt>Hypervisor</dt><dd>{environment.hypervisor}</dd></div>
            <div><dt>Guest runner SHA-256</dt><dd><code>{environment.guest_runner_sha256}</code></dd></div>
            <div><dt>Sysmon XML SHA-256</dt><dd><code>{run.config_sha256 ?? 'Unrecorded'}</code></dd></div>
            {Object.entries(run.checks).map(([key, ok]) => <div key={key}><dt>{key.replaceAll('_', ' ')}</dt><dd>{ok ? 'Passed' : 'Failed'}</dd></div>)}
          </dl>
        </details>
        <footer><p className="run-hint">Matching hashes verify the file transfer. Use <a href="#runs">Detection runs</a> to match rules against a Sysmon Process Create JSON export.</p></footer>
      </section>
    </div>
  </>
}
