import { CodeXml, FlaskConical, GitCompareArrows, LoaderCircle, Pencil, Play } from 'lucide-react'
import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react'
import { api } from './api'
import type { RuleDetail } from './api'
import { replayApi, revisionSource } from './replayApi'
import type { ReplayDataset, ReplayDemo, ReplayRun, RevisionSource } from './replayApi'
import { ReplayCaseTable, ReplaySummary } from './ReplayResults'
import { Diagnostics, OutcomeBadge, ValidationStages } from './Validation'
import './studio.css'

const ReadOnlyYaml = lazy(() => import('./YamlEditor').then(module => ({ default: module.YamlEditor })))
const RevisionDiff = lazy(() => import('./RevisionCompareDialog').then(module => ({ default: module.RevisionDiff })))

type StudioInputs = { demo: ReplayDemo; latest?: RuleDetail }
type Reports = { current: ReplayRun; baseline?: { source: RevisionSource; report: ReplayRun } }
type StudioTab = 'yaml' | 'validation' | 'diff'

function matchesInputs(result: ReplayRun, source: RevisionSource, dataset: ReplayDataset) {
  return result.revision_id === source.revision_id && result.source_sha256 === source.source_sha256
    && result.dataset_id === dataset.id && result.dataset_sha256 === dataset.sha256
}

export default function RuleStudio({ ruleId, revisionRefresh, onEdit }: {
  ruleId?: string
  revisionRefresh: number
  onEdit: (rule: RuleDetail) => void
}) {
  const [inputs, setInputs] = useState<StudioInputs>()
  const [problem, setProblem] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setProblem('')
    setInputs(undefined)
    void Promise.all([
      replayApi.demo(controller.signal),
      ruleId ? api.rule(ruleId, controller.signal) : undefined,
    ]).then(([demo, latest]) => {
      if (!controller.signal.aborted) setInputs({ demo, latest })
    }).catch(error => {
      if (!controller.signal.aborted) setProblem(error.message)
    })
    return () => controller.abort()
  }, [ruleId, revisionRefresh, retry])

  if (!inputs) return <div className="content studio-content">
    <h1>Rule Studio</h1>
    {problem ? <div className="panel studio-unavailable" role="alert"><p>{problem}</p>
      <button className="button secondary" type="button" onClick={() => setRetry(value => value + 1)}>Retry</button>
      {ruleId && <a className="button text" href="#studio">Open instructor demo</a>}
    </div> : <p className="studio-loading" role="status">Loading replay workspace…</p>}
  </div>

  return <StudioSession key={inputs.latest?.revision.id ?? 'demo'} inputs={inputs} onEdit={onEdit} />
}

function StudioSession({ inputs, onEdit }: { inputs: StudioInputs; onEdit: (rule: RuleDetail) => void }) {
  const { demo, latest } = inputs
  const { dataset, revisions } = demo
  const currentNumber = latest?.revision.number ?? revisions[revisions.length - 1].number
  const [choice, setChoice] = useState(String(currentNumber))
  const [historical, setHistorical] = useState<RuleDetail>()
  const [sourceError, setSourceError] = useState('')
  const [reloadRevision, setReloadRevision] = useState(0)
  const [reports, setReports] = useState<Reports>()
  const [pending, setPending] = useState<'single' | 'compare' | null>(null)
  const [problem, setProblem] = useState('')
  const [tab, setTab] = useState<StudioTab>('yaml')
  const request = useRef<AbortController | null>(null)
  const yamlHeading = useId()

  const number = Number(choice)
  const valid = Number.isInteger(number) && number >= 1 && number <= currentNumber
  const saved = number === latest?.revision.number ? latest : historical?.revision.number === number ? historical : undefined
  const source = latest ? (saved && revisionSource(saved)) : revisions.find(revision => revision.number === number)

  useEffect(() => {
    if (!latest || !valid || number === latest.revision.number) return
    const controller = new AbortController()
    void api.revision(latest.id, number, controller.signal)
      .then(result => { if (!controller.signal.aborted) setHistorical(result) })
      .catch(error => { if (!controller.signal.aborted) setSourceError(error.message) })
    return () => controller.abort()
  }, [latest, number, valid, reloadRevision])

  useEffect(() => () => request.current?.abort(), [])

  function changeRevision(next: string) {
    setChoice(next)
    setReports(undefined)
    setProblem('')
    setSourceError('')
    if (tab === 'diff') setTab('yaml')
  }

  async function runReplay(compare: boolean) {
    if (request.current || !source) return
    const target = compare && !latest ? revisions[revisions.length - 1] : source
    const previous = target.number - 1
    if (compare && previous < 1) return
    if (target.number !== number) changeRevision(String(target.number))
    setReports(undefined)
    setProblem('')
    if (!compare && tab === 'diff') setTab('yaml')
    setPending(compare ? 'compare' : 'single')
    const controller = new AbortController()
    request.current = controller
    const { signal } = controller
    try {
      const [current, before, beforeSource] = await Promise.all([
        replayApi.run(target.number, signal, latest?.id),
        compare ? replayApi.run(previous, signal, latest?.id) : undefined,
        compare ? (latest ? api.revision(latest.id, previous, signal).then(revisionSource)
          : revisions.find(revision => revision.number === previous)) : undefined,
      ])
      if (signal.aborted) return
      if (!matchesInputs(current, target, dataset)
        || (compare && (!before || !beforeSource || !matchesInputs(before, beforeSource, dataset)
          || current.engine_version !== before.engine_version))) {
        throw new Error('The replay inputs changed. Reload the Studio before trying again.')
      }
      const baseline = before && beforeSource ? { source: beforeSource, report: before } : undefined
      setReports({ current, baseline })
      if (baseline) setTab('diff')
    } catch (error) {
      if (!signal.aborted) setProblem(error instanceof Error ? error.message : 'Replay could not complete.')
    } finally {
      if (!signal.aborted) setPending(null)
      if (request.current === controller) request.current = null
    }
  }

  const title = latest?.validation.title || latest?.filename || revisions[revisions.length - 1].validation.title || 'Rule Studio'
  const canCompare = !!source && (latest ? source.number > 1 : revisions.length > 1)

  return <div className="content studio-content">
    <section className="workspace-title studio-intro" aria-labelledby="studio-title">
      <div>
        <h1 id="studio-title">{title}</h1>
        <p>Replay labeled process events against a saved Sigma revision.</p>
      </div>
      <div className="intro-actions">
        {latest && <button className="button secondary" type="button" disabled={!!pending} onClick={() => onEdit(latest)}>
          <Pencil size={15} aria-hidden="true" />{number === currentNumber ? 'Edit YAML' : 'Edit latest'}
        </button>}
        {canCompare && <button className="button secondary" type="button" disabled={!!pending} onClick={() => void runReplay(true)}>
          <GitCompareArrows size={15} aria-hidden="true" />{pending === 'compare' ? 'Comparing…' : 'Compare revisions'}
        </button>}
        <button className="button primary" type="button" disabled={!source || !!pending || !!sourceError} onClick={() => void runReplay(false)}>
          {pending === 'single' ? <LoaderCircle size={15} className="spin" aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          {pending === 'single' ? 'Running…' : 'Run replay'}
        </button>
      </div>
    </section>
    <div className="panel replay-inputs">
      <label className="revision-picker">Rule revision
        {latest ? <input type="number" min={1} max={currentNumber} step={1} disabled={!!pending} aria-invalid={!valid}
          value={choice} onChange={event => changeRevision(event.target.value)} />
          : <select value={choice} disabled={!!pending} onChange={event => changeRevision(event.target.value)}>
            {revisions.map(revision => <option key={revision.revision_id} value={revision.number}>
              Rev {revision.number} · {revision.label}
            </option>)}
          </select>}
      </label>
      <div className="dataset-identity"><FlaskConical size={15} aria-hidden="true" />
        <span>Synthetic case set</span><strong>{dataset.id}</strong>
      </div>
      {source && <OutcomeBadge status={source.validation.status} />}
    </div>
    {!valid && <p className="alert" role="alert">Choose a revision from 1 to {currentNumber}.</p>}
    {sourceError && <div className="alert" role="alert">{sourceError}
      <button type="button" className="button text" onClick={() => { setSourceError(''); setReloadRevision(value => value + 1) }}>
        Retry revision
      </button>
    </div>}

    <div className="studio-grid">
      <section className="panel studio-source" aria-labelledby={yamlHeading}>
        <header className="studio-panel-head"><CodeXml size={16} aria-hidden="true" /><h2 id={yamlHeading}>Rule source</h2>
          {source && <span className="chart-meta">Rev {source.number}</span>}
        </header>
        <div className="inspector-tabs studio-tabs" role="group" aria-label="Rule source view">
          <button type="button" aria-pressed={tab === 'yaml'} onClick={() => setTab('yaml')}>YAML</button>
          <button type="button" aria-pressed={tab === 'validation'} onClick={() => setTab('validation')}>Validation</button>
          {reports?.baseline && <button type="button" aria-pressed={tab === 'diff'} onClick={() => setTab('diff')}>YAML diff</button>}
        </div>
        {!source ? <div className="studio-loading" role="status">{valid && !sourceError ? 'Loading revision…' : 'No revision selected'}</div>
          : tab === 'validation' ? <div className="inspector-main studio-validation">
            <ValidationStages result={source.validation} /><Diagnostics result={source.validation} />
          </div> : <Suspense fallback={<p className="studio-loading" role="status">Loading source…</p>}>
            {tab === 'diff' && reports?.baseline ? <div className="studio-diff">
              <p>Revision {reports.baseline.source.number} → Revision {source.number}</p>
              <RevisionDiff before={reports.baseline.source.yaml} after={source.yaml} />
            </div> : <ReadOnlyYaml value={source.yaml} disabled labelledBy={yamlHeading} />}
          </Suspense>}
      </section>
      <ReplaySummary dataset={dataset} run={reports?.current} baseline={reports?.baseline?.report} pending={!!pending} problem={problem} />
    </div>

    <ReplayCaseTable dataset={dataset} run={reports?.current} baseline={reports?.baseline?.report} />
    <details className="panel replay-provenance">
      <summary>Inputs and fingerprints</summary>
      <dl className="details-list">
        <div><dt>Case set SHA-256</dt><dd>{dataset.sha256}</dd></div>
        {source && <div><dt>{`Revision ${source.number} SHA-256`}</dt><dd>{source.source_sha256}</dd></div>}
        {reports?.baseline && <div><dt>{`Revision ${reports.baseline.source.number} SHA-256`}</dt><dd>{reports.baseline.source.source_sha256}</dd></div>}
        {reports && <div><dt>Evaluator</dt><dd>{reports.current.engine_version}</dd></div>}
      </dl>
    </details>
  </div>
}
