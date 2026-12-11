import { useEffect, useState } from 'react'
import { api } from './api'
import type { CorpusSource } from './api'

export function CorpusSources({ ruleId, revision }: { ruleId: string; revision: number }) {
  const [expanded, setExpanded] = useState(false)
  const [offset, setOffset] = useState(0)
  const [retry, setRetry] = useState(0)
  const [result, setResult] = useState<{ items: CorpusSource[]; total: number }>()
  const [problem, setProblem] = useState('')

  useEffect(() => {
    if (!expanded) return
    const controller = new AbortController()
    setProblem('')
    setResult(undefined)
    void api.corpusSources(ruleId, revision, offset, controller.signal)
      .then(data => { if (!controller.signal.aborted) setResult(data) })
      .catch(error => { if (!controller.signal.aborted) setProblem(error.message) })
    return () => controller.abort()
  }, [expanded, ruleId, revision, offset, retry])

  return <details className="corpus-sources" onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary>Folder provenance</summary>
    {problem ? <>
      <p role="alert">{problem}</p>
      <button type="button" className="button secondary small-button" onClick={() => setRetry(value => value + 1)}>Retry</button>
    </> : result ? <>
      {result.total ? <ul>
        {result.items.map(source => <li key={JSON.stringify([source.path, source.reported_commit])}>
          <strong>{source.path}</strong>
          <span className={source.verified_manifest_sha256 ? 'verified-source' : undefined}>
            {source.verified_manifest_sha256 ? 'Verified SigmaHQ commit' : 'Reported commit'}
          </span>
          {source.reported_commit ? <code>{source.reported_commit}</code> : <span>Unspecified</span>}
          {source.verified_manifest_sha256 && <span title={source.verified_manifest_sha256}>
            Manifest · <code>{source.verified_manifest_sha256.slice(0, 16)}</code>
          </span>}
          {source.metadata.rule_status && <span>Sigma status · {source.metadata.rule_status}</span>}
          {Object.keys(source.metadata.logsource).length > 0 && <span>Log source · {Object.entries(source.metadata.logsource)
            .map(([key, value]) => key + '=' + value).join(', ')}</span>}
          {source.metadata.tags.length > 0 && <span>Tags · {source.metadata.tags.join(', ')}</span>}
        </li>)}
      </ul> : <p>No folder sources recorded for this revision.</p>}
      {result.total > 5 && <div className="actions">
        <button type="button" className="button secondary small-button" disabled={!offset}
          onClick={() => setOffset(value => value - 5)}>Previous</button>
        <button type="button" className="button secondary small-button" disabled={offset + result.items.length >= result.total}
          onClick={() => setOffset(value => value + 5)}>Next</button>
      </div>}
    </> : <p role="status">Loading folder sources…</p>}
  </details>
}
