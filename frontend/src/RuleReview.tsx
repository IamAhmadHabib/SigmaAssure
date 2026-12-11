import { Braces, Tags } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ApiError, api } from './api'
import type { AttackTag, RuleDetail, RuleReview } from './api'
import './rule-review.css'

const attackStates: Record<AttackTag['state'], string> = {
  active: 'Active',
  revoked: 'Revoked',
  deprecated: 'Deprecated',
  unknown: 'Unknown ID',
  invalid_format: 'Invalid format',
  unchecked: 'Outside catalog scope',
}

export function SavedRuleReview({ rule }: { rule: RuleDetail }) {
  const [review, setReview] = useState<RuleReview>()
  const [problem, setProblem] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    void api.review(rule.id, rule.revision.number, controller.signal)
      .then(result => { if (!controller.signal.aborted) setReview(result) })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setProblem(error instanceof ApiError && error.status === 404
          ? 'Review is unavailable. Check that the local server is up to date and the revision still exists.'
          : error instanceof Error ? error.message : 'Could not load the rule review.')
      })
    return () => controller.abort()
  }, [rule.id, rule.revision.number, retry])

  if (problem) return <div className="review-error">
    <p className="alert" role="alert">{problem}</p>
    <button className="button secondary small-button" type="button" onClick={() => { setProblem(''); setRetry(retry + 1) }}>
      Retry review
    </button>
  </div>
  if (!review) return <p className="status-line" role="status">Checking fields and ATT&CK tags…</p>
  return <ReviewDetails review={review} />
}

export function DraftRuleReview({ review }: { review: RuleReview }) {
  const findings = review.mapping.fields.filter(field => !field.path).length
    + review.mapping.keyword_selectors.length
    + review.attack.tags.filter(tag => tag.state !== 'active' && tag.state !== 'unchecked').length
  return <details className="draft-review">
    <summary><span>Field mapping and ATT&CK</span>
      {findings > 0 && <span className="review-status advisory">{findings} to review</span>}
    </summary>
    <ReviewDetails review={review} />
  </details>
}

function ReviewDetails({ review }: { review: RuleReview }) {
  return <div className="rule-review">
    <MappingDetails mapping={review.mapping} />
    <AttackDetails attack={review.attack} />
  </div>
}

function MappingDetails({ mapping }: { mapping: RuleReview['mapping'] }) {
  const mapped = mapping.fields.filter(field => field.path).length
  const total = mapping.fields.length
  return <section className="review-section" aria-label="Field mapping">
    <header><Braces size={16} aria-hidden="true" /><h3>Field mapping</h3><code>Sysmon · Event {mapping.event_id}</code></header>
    {mapping.reason ? <p>{mapping.reason}</p> : <>
      <p className="review-channel">{mapping.channel}</p>
      {total > 0 ? <>
        <div className="mapping-coverage">
          <strong>{mapped} of {total} fields mapped</strong>
          <progress value={mapped} max={total} aria-label="Mapped selector fields" />
        </div>
        <ul className="review-list">
          {mapping.fields.map(field => <li key={field.field}>
            <div><code>{field.field}</code><small>{field.selectors.join(', ')}</small></div>
            {field.path ? <code>{field.path}</code> : <div>
              <span className="review-status advisory">Unmapped</span>
              {field.suggested_field && <small>Use <code>{field.suggested_field}</code> for this schema.</small>}
            </div>}
          </li>)}
        </ul>
      </> : <p>No named selector fields.</p>}
      {!!mapping.keyword_selectors.length && <p>Keyword selectors have no field path. <code>{mapping.keyword_selectors.join(', ')}</code></p>}
      <p>Field availability depends on the collected events. Mapping <code>{mapping.mapping_id}</code>.</p>
    </>}
  </section>
}

function AttackDetails({ attack }: { attack: RuleReview['attack'] }) {
  return <section className="review-section" aria-label="ATT&CK tags">
    <header><Tags size={16} aria-hidden="true" /><h3>ATT&CK tags</h3>
      {attack.version && <code>Enterprise {attack.version}</code>}
    </header>
    {attack.reason ? <p>{attack.reason}</p> : attack.tags.length ? <>
      <ul className="review-list">
        {attack.tags.map(tag => <li key={tag.tag}>
          <div><code>{tag.tag}</code>{tag.name && <small>{tag.name}</small>}</div>
          <div>
            <span className={`review-status ${tag.state === 'active' ? 'active' : tag.state === 'unchecked' ? '' : 'advisory'}`}>
              {attackStates[tag.state]}
            </span>
            {tag.suggested_tag && <small>Use <code>{tag.suggested_tag}</code>.</small>}
          </div>
        </li>)}
      </ul>
      <p>Catalog checks cover techniques, subtechniques and listed tactics. Review tag relevance to the detection.</p>
    </> : <p>No ATT&CK tags in this rule.</p>}
  </section>
}
