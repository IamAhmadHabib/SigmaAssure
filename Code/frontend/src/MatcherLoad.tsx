import { ArrowUpRight, Check, CircleAlert, CircleSlash } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { api } from './api'
import type { MatcherAssessment, MatcherLoadState, MatcherSummary, RevisionMatcherStatus, RuleDetail } from './api'
import { newDetectionRunHref } from './workspace'

export const matcherLabels: Record<MatcherLoadState, string> = {
  loaded: 'Loaded',
  skipped: 'Skipped',
  error: 'Matcher error',
}

export function MatcherLoadBadge({ assessment }: { assessment: MatcherAssessment }) {
  const { tone, Icon } = {
    loaded: { tone: 'eligible', Icon: Check },
    skipped: { tone: 'excluded', Icon: CircleSlash },
    error: { tone: 'invalid', Icon: CircleAlert },
  }[assessment.state]
  const label = assessment.state === 'loaded' && assessment.adaptation
    ? 'Loaded via compatibility'
    : matcherLabels[assessment.state]
  return <span className={'outcome outcome-' + tone}><Icon size={12} aria-hidden="true" />{label}</span>
}

export function LibraryMatcherSummary({ refresh }: { refresh: number }) {
  const [summary, setSummary] = useState<MatcherSummary>()
  const [problem, setProblem] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setProblem(false)
    void api.matcherSummary(signal).then(result => {
      if (!signal.aborted) setSummary(result)
    }).catch(() => {
      if (!signal.aborted) { setSummary(undefined); setProblem(true) }
    })
    return () => controller.abort()
  }, [refresh, retry])

  if (problem) return <button type="button" className="button ghost small-button"
    onClick={() => setRetry(value => value + 1)}>Retry Chainsaw counts</button>
  if (!summary) return null
  const { loaded, adapted, skipped, error, unchecked } = summary
  return <details className="library-matcher-summary">
    <summary>Chainsaw · {loaded.toLocaleString()} loaded</summary>
    <p>{(loaded + skipped + error).toLocaleString()} checked · {unchecked.toLocaleString()} unchecked</p>
    <p>{(loaded - adapted).toLocaleString()} direct · {adapted.toLocaleString()} via compatibility · {skipped.toLocaleString()} skipped · {error.toLocaleString()} errors</p>
    <p>Counts cover the latest active revisions. Use Import folder → Check matcher load for a selected corpus.</p>
  </details>
}

export function RevisionMatcherLoad({ rule }: { rule: RuleDetail }) {
  const heading = useId()
  const [status, setStatus] = useState<RevisionMatcherStatus>()
  const [problem, setProblem] = useState('')
  const [retry, setRetry] = useState(0)
  const [checking, setChecking] = useState(false)
  const { id, revision } = rule
  useEffect(() => {
    const controller = new AbortController()
    void api.revisionMatcherLoad(id, revision.number, controller.signal).then(setStatus).catch(error => {
      if (!controller.signal.aborted) setProblem(error.message)
    })
    return () => controller.abort()
  }, [id, revision.number, retry])

  async function check() {
    if (!status?.matcher.available || checking) return
    setChecking(true)
    setProblem('')
    try {
      const report = await api.matcherLoad([revision.id])
      const assessment = report.items.find(item => item.revision_id === revision.id)
      if (!assessment) throw new Error('The matcher returned no result for this revision.')
      setStatus({ matcher: { ...status.matcher, profile: report.profile }, assessment })
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Could not check matcher load.')
    } finally {
      setChecking(false)
    }
  }

  const assessment = status?.assessment
  return <section className="revision-matcher" aria-labelledby={heading} aria-busy={checking}>
    <header>
      <h3 id={heading}>Chainsaw load</h3>
      {status && <code>v{status.matcher.profile.version}</code>}
    </header>
    {assessment && <div className="actions"><MatcherLoadBadge assessment={assessment} /><span>{assessment.message}</span></div>}
    {assessment?.probe_matches != null && <small>{assessment.loaded_rules} loaded · {assessment.probe_matches} synthetic probe matches</small>}
    {!assessment && <p role="status">{status ? 'This revision has no recorded load result.' : 'Checking matcher availability…'}</p>}
    {status?.matcher.reason && <p>{status.matcher.reason}</p>}
    {problem && <p className="error-text" role="alert">{problem}</p>}
    <div className="actions">
      {status?.matcher.available && (!assessment || assessment.state === 'error') &&
        <button className="button secondary small-button" type="button" disabled={checking} onClick={() => void check()}>
          {checking ? 'Checking…' : assessment ? 'Retry matcher check' : 'Check matcher load'}
        </button>}
      {(!status?.matcher.available && (status || problem)) &&
        <button className="button ghost small-button" type="button" onClick={() => { setProblem(''); setRetry(value => value + 1) }}>
          Refresh matcher availability
        </button>}
      <a className="button ghost small-button" href={newDetectionRunHref(id, revision.number)}>
        Run against events <ArrowUpRight size={13} aria-hidden="true" />
      </a>
    </div>
  </section>
}
