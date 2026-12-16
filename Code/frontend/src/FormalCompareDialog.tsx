import { ArrowDownToLine, ArrowLeftRight, FileCode2, Search, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from './api'
import type { FormalComparison, FormalQuery, FormalRegion, FormalRelation, RuleDetail, RuleSummary } from './api'
import { useLibraryPage } from './useLibraryPage'
import { downloadFile } from './workspace'
import './formal-compare.css'

const resultLabels: Record<FormalRelation, string> = {
  equivalent: 'Equivalent',
  left_contains_right: 'Left contains right',
  right_contains_left: 'Right contains left',
  overlap: 'Overlap',
  disjoint: 'Disjoint',
  left_empty: 'Left rule is empty in this domain',
  right_empty: 'Right rule is empty in this domain',
  both_empty: 'Both rules are empty in this domain',
  unknown: 'Unresolved',
  unsupported: 'Unsupported',
}
const regions: Record<FormalRegion, string> = {
  left: 'Left rule', right: 'Right rule', shared: 'Both rules', left_only: 'Left only', right_only: 'Right only',
}
const queryLabels: Record<FormalQuery['status'], string> = {
  sat: 'Has a model', unsat: 'Empty', timeout: 'Timed out', unknown: 'Unknown',
}
const vennRegions = ['left_only', 'shared', 'right_only'] as const

export default function FormalCompareDialog({ left, onClose }: { left: RuleDetail; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const [search, setSearch] = useState('')
  const [right, setRight] = useState<RuleSummary>()
  const [number, setNumber] = useState(1)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [evidence, setEvidence] = useState<FormalComparison>()
  const query = useMemo(() => ({ q: search.trim() }), [search])
  const matches = useLibraryPage(query, 6, 0, 0)

  useEffect(() => {
    const panel = dialog.current
    panel?.showModal()
    return () => panel?.close()
  }, [])

  async function compare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!right || busy || !Number.isInteger(number) || number < 1 || number > right.revision.number) return
    setProblem('')
    setBusy(true)
    try {
      const revision = number === right.revision.number ? right.revision
        : (await api.revision(right.id, number, new AbortController().signal)).revision
      setEvidence(await api.compareRuleLogic(left.revision.id, revision.id))
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Could not compare rule logic.')
    } finally {
      setBusy(false)
    }
  }

  function choose(rule: RuleSummary) {
    setRight(rule)
    setNumber(rule.revision.number)
    setEvidence(undefined)
    setProblem('')
  }

  return <dialog ref={dialog} className="import-dialog formal-dialog" aria-labelledby={heading}
    onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
    <form onSubmit={event => void compare(event)}>
      <header className="dialog-header">
        <span className="dialog-mark"><ArrowLeftRight size={19} aria-hidden="true" /></span>
        <div>
          <h2 id={heading}>Compare rule logic</h2>
          <p>Compare two saved revisions with Z3 in the shared Windows process-creation domain.</p>
        </div>
        <button className="icon-button close" type="button" aria-label="Close rule comparison" disabled={busy} onClick={onClose}>
          <X size={19} aria-hidden="true" />
        </button>
      </header>
      <div className="dialog-body formal-body">
        <div className="formal-sources">
          <section className="formal-source">
            <h3>Left rule</h3>
            <strong>{left.validation.title || left.filename}</strong>
            <code>{left.filename}</code>
            <span>Revision {left.revision.number}</span>
          </section>
          <section className="formal-source">
            <h3>Right rule</h3>
            {right ? <>
              <strong>{right.validation.title || right.filename}</strong>
              <code>{right.filename}</code>
              <div className="actions">
                <label className="formal-revision">Revision
                  <input type="number" aria-label="Right revision" min={1} max={right.revision.number} required
                    value={Number.isNaN(number) ? '' : number} disabled={busy}
                    onChange={event => { setNumber(event.target.valueAsNumber); setEvidence(undefined); setProblem('') }} />
                </label>
                <button className="button ghost small-button" type="button" disabled={busy}
                  onClick={() => { setRight(undefined); setEvidence(undefined); setProblem('') }}>Change rule</button>
              </div>
            </> : <p>Choose a rule from the Library below.</p>}
          </section>
        </div>
        {!right && <div className="formal-picker">
          <label className="search-field">
            <Search size={16} aria-hidden="true" />
            <input type="search" aria-label="Find a comparison rule" placeholder="Search by title, filename or Sigma ID…"
              value={search} autoFocus onChange={event => setSearch(event.target.value)} />
          </label>
          {matches.problem ? <p role="alert">{matches.problem}</p> : <ul aria-label="Matching revisions" aria-busy={matches.loading}>
            {(matches.page?.items ?? matches.lastPage?.items ?? []).map(rule => <li key={rule.id}>
              <button type="button" className="formal-choice" onClick={() => choose(rule)}>
                <FileCode2 size={16} aria-hidden="true" />
                <span><strong>{rule.validation.title || rule.filename}</strong><code>{rule.filename}</code></span>
                <small>v{rule.revision.number}</small>
              </button>
            </li>)}
          </ul>}
          {!matches.loading && !matches.problem && !matches.page?.items.length && <p>No saved rules match this search.</p>}
        </div>}
        {problem && <p role="alert" className="alert">{problem}</p>}
        {evidence && <ComparisonEvidence evidence={evidence} />}
      </div>
      <footer className="dialog-footer">
        {evidence && <button className="button secondary" type="button"
          onClick={() => downloadFile('sigmaassure-formal-comparison.json', JSON.stringify(evidence, null, 2) + '\n', 'application/json')}>
          <ArrowDownToLine size={15} aria-hidden="true" /> Download evidence
        </button>}
        <div>
          <button className="button secondary" type="button" onClick={onClose} disabled={busy}>Close</button>
          <button className="button primary" type="submit" disabled={!right || busy}>
            {busy ? 'Comparing… up to 15 s per check' : 'Compare'}
          </button>
        </div>
      </footer>
    </form>
  </dialog>
}

function ComparisonEvidence({ evidence }: { evidence: FormalComparison }) {
  return <section className="formal-evidence" aria-label="Relationship result">
    <div className="formal-verdict" aria-live="polite">
      <div><h3>{resultLabels[evidence.relation]}</h3>
        <p>{evidence.profile.id} · Z3 {evidence.profile.solver_version}</p></div>
      <code title={evidence.id}>{evidence.id.slice(0, 8)}</code>
    </div>
    {!!evidence.issues.length && <ul className="diagnostics">
      {evidence.issues.map(issue => <li key={issue.side + issue.code}>
        <span><strong>{issue.side === 'left' ? 'Left rule' : 'Right rule'}</strong> · {issue.message}</span>
      </li>)}
    </ul>}
    <MatchRegions queries={evidence.queries} />
    {!!evidence.queries.length && <ul className="formal-queries" aria-label="Solver queries">
      {evidence.queries.map(query => <li key={query.region}>
        <div><strong>{regions[query.region]}</strong>
          <span className={'formal-query-state ' + query.status}>{queryLabels[query.status]}</span>
          <small>{query.elapsed_ms} ms</small></div>
        {query.reason && <p>{query.reason}</p>}
        {query.witness && <details><summary>Abstract event fields</summary>
          <dl>{Object.entries(query.witness.fields).map(([field, value]) => <div key={field}>
            <dt>{field}</dt><dd><code>{JSON.stringify(value)}</code></dd>
          </div>)}</dl>
          {!!query.witness.absent_fields.length && <p>Absent · {query.witness.absent_fields.join(', ')}</p>}
        </details>}
      </li>)}
    </ul>}
    <details className="formal-domain">
      <summary>Formal domain</summary>
      <p>Solver budget · {evidence.budget_ms / 1000} s {evidence.budget_scope === 'per_query' ? 'per check' : 'total'}</p>
      <p>{evidence.profile.alphabet}, with up to {evidence.profile.max_length} characters per field.
        {' '}{evidence.profile.case_policy}. {evidence.profile.presence_policy}</p>
    </details>
  </section>
}

function MatchRegions({ queries }: { queries: FormalQuery[] }) {
  const heading = useId()
  const left = queries.find(query => query.region === 'left')?.status
  const right = queries.find(query => query.region === 'right')?.status
  // If one set is proven empty, the opposite exclusive region equals the other set.
  const fromEmptyRule = left === 'unsat' ? { left_only: left, shared: left, right_only: right }
    : right === 'unsat' ? { left_only: left, shared: right, right_only: right } : undefined
  const matches = vennRegions.map(region => ({
    region,
    status: queries.find(query => query.region === region)?.status ?? fromEmptyRule?.[region],
  }))
  if (!matches.some(match => match.status)) return null

  return <figure className="formal-venn" aria-labelledby={heading}>
    <figcaption id={heading}>Match regions</figcaption>
    <div className="formal-venn-content">
      <div className="formal-venn-plot" aria-hidden="true">
        {matches.map(({ region, status }) => <span key={region} className="formal-venn-fill"
          data-region={region} data-status={status ?? 'unchecked'} />)}
        <span className="formal-venn-outline left" />
        <span className="formal-venn-outline right" />
        {matches.map(({ region }) => <span key={region} className="formal-venn-label" data-region={region}>
          {regions[region]}
        </span>)}
      </div>
      <dl className="formal-venn-results">
        {matches.map(({ region, status }) => <div key={region} data-region={region}>
          <dt>{regions[region]}</dt>
          <dd className="formal-venn-state" data-status={status ?? 'unchecked'}>
            {status ? queryLabels[status] : 'Not checked'}
          </dd>
        </div>)}
      </dl>
    </div>
  </figure>
}
