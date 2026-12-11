import { ArrowRight, Check, CircleAlert, CircleHelp, CircleMinus, FileSearch, FlaskConical, ListChecks } from 'lucide-react'
import { useState } from 'react'
import type { CaseResult, Match, ReplayCase, ReplayDataset, ReplayRun, Verdict } from './replayApi'

const matchLabels: Record<Match, string> = { match: 'Match', no_match: 'No match' }
const verdicts = ['passed', 'failed', 'inconclusive'] as const
const verdictLabels: Record<Verdict, string> = { passed: 'Passed', failed: 'Failed', inconclusive: 'Inconclusive' }
const verdictIcons = { passed: Check, failed: CircleAlert, inconclusive: CircleHelp }
const caseClock = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'UTC', hourCycle: 'h23' })

function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const Icon = verdictIcons[verdict]
  return <span className={'verdict-badge ' + verdict}><Icon size={13} aria-hidden="true" />{verdictLabels[verdict]}</span>
}

function MatchLabel({ match }: { match: Match | null }) {
  return match ? <span className={'match-label ' + match}>{matchLabels[match]}</span> : <span className="match-na">Unavailable</span>
}

function ReplayBars({ run, baseline }: { run: ReplayRun; baseline?: ReplayRun }) {
  const reports = baseline ? [baseline, run] : [run]
  return <div className="replay-bars" aria-label="Case outcomes by revision">
    {reports.map(report => {
      const counts = verdicts.map(verdict => report.cases.filter(row => row.verdict === verdict).length)
      return <div key={report.revision_id} className="replay-bar-row">
        <span>Rev {report.revision_number}</span>
        <div className="replay-bar" role="img"
          aria-label={verdicts.map((verdict, index) => `${counts[index]} ${verdict}`).join(', ')}>
          {verdicts.map((verdict, index) => <span key={verdict} className={verdict} style={{ flexGrow: counts[index] }} />)}
        </div>
        <strong>{counts[0]}/{report.cases.length}</strong>
      </div>
    })}
    <ul className="replay-legend">
      {verdicts.map(verdict => <li key={verdict}><i className={verdict} aria-hidden="true" />{verdictLabels[verdict]}</li>)}
    </ul>
  </div>
}

export function ReplaySummary({ dataset, run, baseline, pending, problem }: {
  dataset: ReplayDataset
  run?: ReplayRun
  baseline?: ReplayRun
  pending: boolean
  problem: string
}) {
  const status = pending ? 'Running replay…' : run ? `Replay ${run.verdict}` : 'Ready to replay'
  const Icon = !pending && run ? verdictIcons[run.verdict] : FlaskConical
  const count = run?.cases.filter(row => row.verdict === 'passed').length ?? 0

  return <section className="panel studio-summary" aria-labelledby="replay-summary-heading" aria-busy={pending}>
    <header className="studio-panel-head"><ListChecks size={16} aria-hidden="true" />
      <h2 id="replay-summary-heading">Replay results</h2>
    </header>
    <div className="studio-summary-body" aria-live="polite">
      <div className={'replay-status ' + (!pending && run ? run.verdict : '')}>
        <span className="replay-status-icon"><Icon size={19} aria-hidden="true" /></span>
        <div><strong>{status}</strong>
          <p>{pending ? 'Evaluating the selected rule on the fixture events.' : run
            ? `${count} of ${run.cases.length} cases met their expected outcome.`
            : `${dataset.cases.length} labeled events with expected outcomes.`}</p>
        </div>
      </div>
      {problem && <p className="alert replay-error" role="alert">{problem}</p>}
      {run && <ReplayBars run={run} baseline={baseline} />}
      {!run && <ul className="case-preview">
        {dataset.cases.map(testCase => <li key={testCase.id}>
          <span><CircleMinus size={14} aria-hidden="true" />{testCase.title}</span>
          <MatchLabel match={testCase.expected} />
        </li>)}
      </ul>}
    </div>
  </section>
}

export function ReplayCaseTable({ dataset, run, baseline }: {
  dataset: ReplayDataset
  run?: ReplayRun
  baseline?: ReplayRun
}) {
  const [caseId, setCaseId] = useState<string>()
  const selected = dataset.cases.find(testCase => testCase.id === caseId)
  const selectedResult = run?.cases.find(row => row.case_id === caseId)

  return <section className="panel replay-cases" aria-labelledby="cases-heading">
    <header className="studio-panel-head"><FileSearch size={16} aria-hidden="true" />
      <h2 id="cases-heading">Case evidence</h2>
      <span className="chart-meta">Sysmon process creation</span>
    </header>
    <table className="case-table">
      <thead><tr><th scope="col">Case</th><th scope="col">Expected</th>
        {baseline && <th scope="col" className="case-baseline">Rev {baseline.revision_number}</th>}
        <th scope="col">{baseline && run ? `Rev ${run.revision_number}` : 'Observed'}</th><th scope="col">Verdict</th>
      </tr></thead>
      <tbody>{dataset.cases.map(testCase => {
        const previous = baseline?.cases.find(row => row.case_id === testCase.id)
        const result = run?.cases.find(row => row.case_id === testCase.id)
        return <tr key={testCase.id} className={caseId === testCase.id ? 'selected' : undefined}>
          <td><button type="button" className="case-button" aria-pressed={caseId === testCase.id}
            onClick={() => setCaseId(current => current === testCase.id ? undefined : testCase.id)}>
            <span><strong>{testCase.title}</strong><small>{caseClock.format(new Date(testCase.event.timestamp))} UTC</small></span>
            <ArrowRight size={14} aria-hidden="true" />
          </button></td>
          <td><MatchLabel match={testCase.expected} /></td>
          {baseline && <td className="case-baseline"><MatchLabel match={previous?.observed ?? null} /></td>}
          <td>{result ? <MatchLabel match={result.observed} /> : <span className="match-na">Pending</span>}</td>
          <td>{result ? <VerdictBadge verdict={result.verdict} /> : <span className="match-na">Not run</span>}</td>
        </tr>
      })}</tbody>
    </table>
    {selected && <EventEvidence testCase={selected} result={selectedResult} />}
  </section>
}

function EventEvidence({ testCase, result }: { testCase: ReplayCase; result?: CaseResult }) {
  const { event } = testCase
  return <div className="event-evidence" role="region" aria-label={testCase.title + ' evidence'}>
    <div className="event-header">
      <div><h3>{testCase.title}</h3><p>{event.provider} · Event {event.event_id}</p></div>
      <span className="event-record">{event.record_id}</span>
    </div>
    {result?.reason && <p className="case-reason">{result.reason}</p>}
    <dl className="event-fields">
      <div><dt>Timestamp</dt><dd>{event.timestamp}</dd></div>
      {Object.entries(event.fields).map(([field, value]) => <div key={field} className={field === 'Image' ? 'primary-field' : undefined}>
        <dt>{field}</dt><dd>{value}</dd>
      </div>)}
    </dl>
    {!!result?.checks.length && <div className="event-checks">
      <h4>Field checks</h4>
      <ul>{result.checks.map((check, index) => <li key={index}>
        <span><code>{check.field}</code> {check.operator} <code>{check.expected}</code></span>
        <MatchLabel match={check.matched ? 'match' : 'no_match'} />
      </li>)}</ul>
    </div>}
  </div>
}
