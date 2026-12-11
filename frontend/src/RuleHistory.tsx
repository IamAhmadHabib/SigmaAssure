import { ArrowLeft, ArrowRight, GitCompareArrows, History } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from './api'
import type { RevisionSummary, RuleDetail } from './api'
import { OutcomeBadge } from './Validation'

const PAGE_SIZE = 12
const savedTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function RuleHistory({ rule, onCompare, openRevision }: {
  rule: RuleDetail
  onCompare: (number: number) => void
  openRevision: (id: string, revision?: number) => string
}) {
  const [offset, setOffset] = useState(0)
  const [revisions, setRevisions] = useState<RevisionSummary[]>()
  const [total, setTotal] = useState(0)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setRevisions(undefined)
    setProblem('')
    void api.history(rule.id, PAGE_SIZE, offset, controller.signal)
      .then(page => {
        if (controller.signal.aborted) return
        setRevisions(page.items)
        setTotal(page.total)
      })
      .catch(error => { if (!controller.signal.aborted) setProblem(error.message) })
    return () => controller.abort()
  }, [rule.id, rule.revision.id, offset])

  if (problem) return <p className="alert" role="alert">{problem}</p>
  if (!revisions) return <p className="history-loading" role="status">Loading revision history…</p>

  return <>
    <ol className="history-list" aria-label="Saved revisions">
      {revisions.map(revision => <li key={revision.id}>
        <span className="stage-icon"><History size={15} /></span>
        <div className="history-copy">
          <div><a href={openRevision(rule.id, revision.id === rule.revision.id ? undefined : revision.number)}>
            <strong>Revision {revision.number}</strong>
          </a>
            {revision.id === rule.revision.id && <span className="history-latest">Latest</span>}
          </div>
          <time dateTime={revision.saved_at}>{savedTime.format(new Date(revision.saved_at))}</time>
          <OutcomeBadge status={revision.status} />
        </div>
        {revision.number < rule.revision.number && <button
          className="icon-button" type="button" title="Compare with latest"
          aria-label={'Compare revision ' + revision.number + ' with latest'}
          onClick={() => onCompare(revision.number)}><GitCompareArrows size={16} /></button>}
      </li>)}
    </ol>
    {total > PAGE_SIZE && <div className="history-pagination">
      <small>{offset + 1}–{offset + revisions.length} of {total}</small>
      <button type="button" className="icon-button" aria-label="Newer revisions" disabled={!offset}
        onClick={() => setOffset(current => Math.max(0, current - PAGE_SIZE))}><ArrowLeft size={14} /></button>
      <button type="button" className="icon-button" aria-label="Older revisions" disabled={offset + PAGE_SIZE >= total}
        onClick={() => setOffset(current => current + PAGE_SIZE)}><ArrowRight size={14} /></button>
    </div>}
  </>
}
