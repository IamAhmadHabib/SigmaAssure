import { ArrowLeft, ArrowUpRight, Check, ChevronLeft, ChevronRight, CircleAlert, CircleSlash, Download, FileJson } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from './api'
import type { DetectionEvent, DetectionRun } from './api'
import { studioHref } from './workspace'

const matchPageSize = 20
const toNumber = (count: number) => count.toLocaleString()
const impactLabels = { gained: 'Gained', retained: 'Retained', lost: 'Lost' } as const
type Impact = keyof typeof impactLabels

export function DetectionRunDetail({ id }: { id: string }) {
  const [run, setRun] = useState<DetectionRun>()
  const [problem, setProblem] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    let timer: number | undefined
    async function load() {
      try {
        const next = await api.detectionRun(id, controller.signal)
        if (controller.signal.aborted) return
        setRun(next)
        if (next.state === 'running') timer = window.setTimeout(() => void load(), 1500)
      } catch (error) {
        if (!controller.signal.aborted) setProblem(error instanceof Error ? error.message : 'Run evidence is unavailable.')
      }
    }
    void load()
    return () => { controller.abort(); window.clearTimeout(timer) }
  }, [id, retry])

  const endpoint = '/api/detection-runs/' + id
  return <div className="page runs-page">
    <a className="back-link" href="#runs"><ArrowLeft size={15} aria-hidden="true" /> Detection runs</a>
    <header className="page-title">
      <div><h1>{run?.candidate ? 'Revision detection comparison' : 'Detection run'}</h1>
        {run && <p>{run.baseline.title} · {new Date(run.created_at).toLocaleString()}</p>}</div>
      {run && run.state !== 'running' && <a className="button secondary" href={endpoint + '/export'}>
        <Download size={15} aria-hidden="true" /> Download evidence
      </a>}
    </header>
    {problem && <div className="actions run-error" role="alert"><p className="alert">{problem}</p>
      <button type="button" className="button secondary" onClick={() => { setProblem(''); setRetry(value => value + 1) }}>Retry</button>
    </div>}
    {!run && !problem && <p className="status-line" role="status">Loading run evidence…</p>}
    {run && <div className="run-layout">
      <div className="run-detail-stack">
        {run.state === 'running' && <p className="panel run-state" role="status">Chainsaw is checking the saved inputs…</p>}
        {run.state === 'interrupted' && <p className="alert" role="alert">
          The run ended before results were saved. Download the original event file to start a new run.
        </p>}
        <section className="panel" aria-labelledby="revision-results">
          <header className="section-head"><h2 id="revision-results">Revision results</h2></header>
          <ul className="run-result-list">{run.revisions.map(revision => {
            const result = revision.result
            return <li key={revision.revision_id}>
              <div className="run-result-heading">
                <div><span className="run-hint">{run.candidate ? revision.role === 'baseline' ? 'Baseline' : 'Candidate' : revision.filename}</span>
                  <a href={studioHref(revision.rule_id, revision.revision_number)}>
                    Revision {revision.revision_number} <ArrowUpRight size={13} aria-hidden="true" />
                  </a></div>
                {result?.state === 'completed' && <span className="outcome outcome-eligible"><Check size={12} /> Completed</span>}
                {result?.state === 'skipped' && <span className="outcome outcome-excluded"><CircleSlash size={12} /> Skipped</span>}
                {result?.state === 'failed' && <span className="outcome outcome-invalid"><CircleAlert size={12} /> Failed</span>}
              </div>
              {result?.matches && <p className="run-match-count">
                <strong>{toNumber(result.matches.length)}</strong> of {toNumber(run.inputs.event_count)} events matched
              </p>}
              {result?.state === 'completed' && result.adaptation && <p>Chainsaw used a compatible form of this revision.</p>}
              {result?.state !== 'completed' && <p>{result?.message
                ?? (run.state === 'interrupted' ? 'The revision has no saved outcome.' : 'Waiting for the matcher result.')}</p>}
            </li>
          })}</ul>
        </section>
        {run.difference && <MatchChart difference={run.difference} total={run.inputs.event_count} />}
        {run.candidate && !run.difference && run.state === 'finished' && <p className="panel run-state">
          Both revisions must complete before SigmaAssure can calculate a match difference.
        </p>}
        {run.revisions.some(revision => revision.result?.matches != null) && <MatchedEvents run={run} />}
      </div>
      <section className="panel run-inputs" aria-labelledby="run-inputs">
        <header className="section-head"><h2 id="run-inputs">Run inputs</h2><FileJson size={16} aria-hidden="true" /></header>
        <dl>
          <div><dt>Event file</dt><dd>{run.inputs.filename}</dd></div>
          <div><dt>Records</dt><dd>{toNumber(run.inputs.event_count)}</dd></div>
          <div><dt>Attribution</dt><dd>Unattributed</dd></div>
          <div><dt>Matcher</dt><dd>Chainsaw {run.matcher.version}</dd></div>
        </dl>
        <details><summary>Evidence ID and fingerprints</summary>
          <dl>
            <div><dt>Evidence ID</dt><dd><code>{run.id}</code></dd></div>
            <div><dt>Event file SHA-256</dt><dd><code>{run.inputs.sha256}</code></dd></div>
            <div><dt>Mapping SHA-256</dt><dd><code>{run.matcher.mapping_sha256}</code></dd></div>
            <div><dt>Executable pin SHA-256</dt><dd><code>{run.matcher.binary_sha256}</code></dd></div>
            {run.revisions.map(revision => <div key={revision.revision_id}>
              <dt>Revision {revision.revision_number} SHA-256</dt><dd><code>{revision.sha256}</code></dd>
            </div>)}
          </dl>
        </details>
        <footer><a className="button secondary small-button" href={endpoint + '/input'}>
          <Download size={14} aria-hidden="true" /> Download source events
        </a></footer>
      </section>
    </div>}
  </div>
}

function MatchChart({ difference, total }: { difference: NonNullable<DetectionRun['difference']>; total: number }) {
  const counts = (['gained', 'retained', 'lost'] as const).map(impact => ({ impact, count: difference[impact].length }))
  const quiet = total - counts.reduce((sum, item) => sum + item.count, 0)
  return <section className="panel" aria-labelledby="match-change">
    <header className="section-head"><h2 id="match-change">Match change</h2><span className="run-engine">{toNumber(total)} events</span></header>
    <div className="run-chart">
      <div className="run-chart-bar" aria-hidden="true">{counts.map(({ impact, count }) =>
        <span className={impact} key={impact} style={{ width: count / total * 100 + '%' }} />
      )}</div>
      <ul>{counts.map(({ impact, count }) => <li key={impact}><span className={impact} />
        {impactLabels[impact]} <strong>{toNumber(count)}</strong>
      </li>)}<li><span className="quiet" /> Neither matched <strong>{toNumber(quiet)}</strong></li></ul>
    </div>
  </section>
}

function MatchedEvents({ run }: { run: DetectionRun }) {
  const [filter, setFilter] = useState<Impact | 'all'>('all')
  const [page, setPage] = useState(0)
  const baseline = run.revisions.find(revision => revision.role === 'baseline')?.result?.matches ?? []
  const candidate = run.revisions.find(revision => revision.role === 'candidate')?.result?.matches ?? []
  const records = new Map<number, { event: DetectionEvent; label: string; impact?: Impact }>()
  for (const record of baseline) records.set(record.row, { event: record, label: run.candidate ? 'Baseline match' : 'Matched' })
  for (const record of candidate) records.set(record.row, { event: record, label: 'Candidate match' })
  if (run.difference) {
    for (const impact of ['retained', 'gained', 'lost'] as const) {
      for (const row of run.difference[impact]) {
        const match = records.get(row)
        if (match) { match.impact = impact; match.label = impactLabels[impact] }
      }
    }
  }
  const matches = [...records.values()].filter(match => filter === 'all' || match.impact === filter)
    .sort((left, right) => left.event.row - right.event.row)
  const offset = page * matchPageSize
  return <section className="panel" aria-labelledby="matched-events">
    <header className="section-head"><h2 id="matched-events">Matched events</h2>
      {run.difference && <select aria-label="Match change filter" value={filter} onChange={event => {
        setFilter(event.target.value as Impact | 'all'); setPage(0)
      }}><option value="all">All changes</option><option value="gained">Gained</option>
        <option value="retained">Retained</option><option value="lost">Lost</option></select>}
    </header>
    {matches.length ? <div className="table-scroll" tabIndex={0} role="region" aria-label="Event match results">
      <table className="run-match-table">
        <thead><tr><th scope="col">Record ID</th><th scope="col">Computer</th>
          <th scope="col" className="run-event-time">Time recorded</th><th scope="col">Result</th></tr></thead>
        <tbody>{matches.slice(offset, offset + matchPageSize).map(({ event, label, impact }) =>
          <tr key={event.row}><th scope="row"><code>{event.record_id}</code></th>
            <td>{event.computer}<small className="run-event-time-compact">
              <time dateTime={event.timestamp}>{event.timestamp}</time></small></td>
            <td className="run-event-time"><time dateTime={event.timestamp}>{event.timestamp}</time></td>
            <td><span className={'run-event-label ' + (impact ?? '')}>{label}</span></td></tr>
        )}</tbody>
      </table>
    </div> : <p className="run-state">{filter === 'all' ? 'Chainsaw found zero matching events.' : 'There are no events with this result.'}</p>}
    {matches.length > matchPageSize && <div className="run-pagination">
      <span>{offset + 1}–{Math.min(offset + matchPageSize, matches.length)} of {matches.length} matches</span>
      <div className="actions">
        <button className="icon-button square" type="button" aria-label="Previous matches" disabled={!page}
          onClick={() => setPage(page - 1)}><ChevronLeft size={16} /></button>
        <button className="icon-button square" type="button" aria-label="Next matches" disabled={offset + matchPageSize >= matches.length}
          onClick={() => setPage(page + 1)}><ChevronRight size={16} /></button>
      </div>
    </div>}
  </section>
}
