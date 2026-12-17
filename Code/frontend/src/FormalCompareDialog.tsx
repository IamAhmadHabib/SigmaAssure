import { ArrowDownToLine, ArrowLeftRight, FileCode2, Search, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from './api'
import type { FormalComparison, FormalConditionCheck, FormalQuery, FormalRelation, RuleDetail, RuleSummary } from './api'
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
const vennRegions = ['left_only', 'shared', 'right_only'] as const
type MatchRegion = typeof vennRegions[number]
const regions: Record<MatchRegion, { label: string; description: string; left: boolean; right: boolean }> = {
  left_only: { label: 'Left only', description: 'matches the left rule only', left: true, right: false },
  shared: { label: 'Both rules', description: 'matches both rules', left: true, right: true },
  right_only: { label: 'Right only', description: 'matches the right rule only', left: false, right: true },
}
const queryLabels: Record<FormalQuery['status'], string> = {
  sat: 'Example found', unsat: 'No possible match', timeout: 'Timed out', unknown: 'Unresolved',
}
const verdictSummaries: Record<FormalRelation, string> = {
  equivalent: 'The rules match the same events in this domain. Both exclusive regions were proven empty.',
  left_contains_right: 'Every right-rule match also matches the left rule. At least one possible event matches the left rule alone.',
  right_contains_left: 'Every left-rule match also matches the right rule. At least one possible event matches the right rule alone.',
  overlap: 'Some possible events match both rules. Each rule also has matches of its own.',
  disjoint: 'Each rule can match on its own. No possible event matches both.',
  left_empty: 'The left rule cannot match an event in this domain. The right rule can.',
  right_empty: 'The right rule cannot match an event in this domain. The left rule can.',
  both_empty: 'Neither rule can match an event in this domain.',
  unknown: 'One or more checks could not be resolved. The results below show what was established.',
  unsupported: 'The affected rule uses logic outside the formal comparison profile. See the diagnostic below.',
}
const conditionVerbs: Record<FormalConditionCheck['operator'], string> = {
  equals: 'equals', starts_with: 'starts with', ends_with: 'ends with', contains: 'contains',
  wildcard: 'matches pattern', regex: 'matches regex', missing: 'is absent', field_equals: 'equals the field',
}
type RegionCheck = { region: MatchRegion; query?: FormalQuery; derived?: 'left' | 'right' }

function regionChecks(evidence: FormalComparison): RegionCheck[] {
  const emptySide = evidence.relation === 'right_empty' ? 'right'
    : evidence.relation === 'left_empty' || evidence.relation === 'both_empty' ? 'left' : undefined
  const exclusive = emptySide === 'left' ? 'right_only' : 'left_only'
  return vennRegions.map(region => {
    const query = evidence.queries.find(check => check.region === region)
    if (query || !emptySide) return { region, query }
    const basis = region === exclusive ? (emptySide === 'left' ? 'right' : 'left') : emptySide
    return { region, query: evidence.queries.find(check => check.region === basis), derived: emptySide }
  })
}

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
  const matchRegions = regionChecks(evidence)
  const stoppedEarly = evidence.relation === 'unknown' && matchRegions.every(({ query }) => !query)
  const summary = stoppedEarly && evidence.queries.some(query => query.status === 'timeout')
    ? 'The time limit expired before Z3 could check the shared and exclusive regions.'
    : verdictSummaries[evidence.relation]
  return <section className="formal-evidence" aria-label="Relationship result">
    <div className="formal-verdict" aria-live="polite">
      <div><h3>{resultLabels[evidence.relation]}</h3>
        <p className="formal-verdict-summary">{summary}</p>
        <p className="formal-verdict-profile">{evidence.profile.id} · Z3 {evidence.profile.solver_version}</p></div>
      <code title={evidence.id}>{evidence.id.slice(0, 8)}</code>
    </div>
    {!!evidence.issues.length && <ul className="diagnostics">
      {evidence.issues.map(issue => <li key={issue.side + issue.code}>
        <span><strong>{issue.side === 'left' ? 'Left rule' : 'Right rule'}</strong> · {issue.message}</span>
      </li>)}
    </ul>}
    <MatchRegions matches={matchRegions} />
    {!!evidence.queries.length && <section className="formal-checks" aria-label="How the two rules match">
      <header><h4>How the two rules match</h4><p>Each hypothetical event below is tested against both rules.</p></header>
      <ul className="formal-queries">{matchRegions.map(check => <QueryResult key={check.region} check={check} />)}</ul>
    </section>}
    <details className="formal-domain">
      <summary>Formal domain</summary>
      <p>Solver budget · {evidence.budget_ms / 1000} s {evidence.budget_scope === 'per_query' ? 'per check' : 'total'}</p>
      <p>{evidence.profile.alphabet}, with up to {evidence.profile.max_length} characters per field.
        {' '}{evidence.profile.case_policy}. {evidence.profile.presence_policy}</p>
    </details>
  </section>
}

function QueryResult({ check: { region, query, derived } }: { check: RegionCheck }) {
  const status = query?.status
  const match = regions[region].description
  const summary = status === 'sat' ? `An example was recorded that ${match}.`
    : status === 'unsat' ? `No event in the supported domain ${match}.`
    : status === 'timeout' ? `The time limit expired while checking whether an event ${match}.`
    : status === 'unknown' ? `The solver could not establish whether an event ${match}.`
    : `The comparison ended before checking whether an event ${match}.`
  const derivedFromOther = (derived === 'left' && region === 'right_only') || (derived === 'right' && region === 'left_only')
  return <li>
    <div className="formal-query-heading">
      <strong>{regions[region].label}</strong>
      <span className={'formal-query-state ' + (status ?? '')}>{status ? queryLabels[status] : 'Not checked'}</span>
      {query && !derived && <small>{query.elapsed_ms} ms</small>}
    </div>
    {query?.witness ? <EventMatch region={region} query={query} witness={query.witness} emptySide={derived} /> : <p>{summary}{derived && (derivedFromOther
      ? <> With the {derived} rule empty, this region follows the other rule’s result.</>
      : <> The {derived} rule is empty, so this region is empty too.</>)}</p>}
    {status === 'unknown' && query?.reason && <p>{query.reason}</p>}
  </li>
}

function EventMatch({ region, query, witness, emptySide }: {
  region: MatchRegion; query: FormalQuery; witness: NonNullable<FormalQuery['witness']>; emptySide?: 'left' | 'right'
}) {
  const checks = query.witness_checks ?? []
  const decisiveFields = [...new Set(checks.flatMap(({ conditions }) => conditions.flatMap(({ field, operator, expected }) =>
    operator === 'field_equals' && expected ? [field, expected] : [field],
  )))]
  const allFields = [...Object.keys(witness.fields), ...witness.absent_fields]
  const visibleFields = (decisiveFields.length ? decisiveFields : allFields).slice(0, 4)
  const otherFields = allFields.filter(field => !visibleFields.includes(field))

  return <>
    <div className="formal-example">
      <strong>Example event</strong>
      {visibleFields.length ? <EventFields names={visibleFields} values={witness.fields} />
        : <p>The example has no populated fields referenced by these checks.</p>}
      {!!otherFields.length && <details><summary>Show other generated fields</summary>
        <EventFields names={otherFields} values={witness.fields} />
      </details>}
    </div>
    <div className="formal-witness-rules">
      {(['left', 'right'] as const).map(side => {
        const matched = regions[region][side]
        const conditions = checks.find(check => check.side === side)?.conditions ?? []
        return <div className="formal-witness-rule" key={side}>
          <div className="formal-witness-heading">
            <strong>{side === 'left' ? 'Left rule' : 'Right rule'}</strong>
            <span className={'formal-query-state ' + (matched ? 'sat' : 'unsat')}>{matched ? 'Matches' : 'Does not match'}</span>
          </div>
          {side === emptySide && <p>This rule cannot match an event in the supported domain.</p>}
          {!!conditions.length && <WitnessConditions conditions={conditions.slice(0, 3)} absentFields={witness.absent_fields} />}
          {conditions.length > 3 && <details><summary>Show {conditions.length - 3} more checks</summary>
            <WitnessConditions conditions={conditions.slice(3)} absentFields={witness.absent_fields} />
          </details>}
        </div>
      })}
    </div>
  </>
}

function EventFields({ names, values }: { names: string[]; values: Record<string, string> }) {
  return <dl>{names.map(field => <div key={field}>
    <dt>{field}</dt>
    <dd>{Object.hasOwn(values, field) ? <code>{values[field] || '""'}</code> : <span>Absent</span>}</dd>
  </div>)}</dl>
}

function WitnessConditions({ conditions, absentFields }: { conditions: FormalConditionCheck[]; absentFields?: string[] }) {
  return <ul className="formal-witness-conditions">{conditions.map(({ field, operator, expected, met }, index) => <li key={index}>
    <span><code>{field}</code> {conditionVerbs[operator]}
      {expected !== null && <> <code>{expected || '""'}</code></>}</span>
    <span data-met={met}>{met ? 'Met' : absentFields?.includes(field) ? 'Field absent' : 'Not met'}</span>
  </li>)}</ul>
}

function MatchRegions({ matches }: { matches: RegionCheck[] }) {
  const heading = useId()
  if (!matches.some(match => match.query)) return null

  return <figure className="formal-venn" aria-labelledby={heading}>
    <figcaption id={heading}>Match regions</figcaption>
    <div className="formal-venn-content">
      <div className="formal-venn-plot" aria-hidden="true">
        {matches.map(({ region, query }) => <span key={region} className="formal-venn-fill"
          data-region={region} data-status={query?.status ?? 'unchecked'} />)}
        <span className="formal-venn-outline left" />
        <span className="formal-venn-outline right" />
        {matches.map(({ region }) => <span key={region} className="formal-venn-label" data-region={region}>
          {regions[region].label}
        </span>)}
      </div>
      <dl className="formal-venn-results">
        {matches.map(({ region, query }) => <div key={region} data-region={region}>
          <dt>{regions[region].label}</dt>
          <dd className="formal-venn-state" data-status={query?.status ?? 'unchecked'}>
            {query ? queryLabels[query.status] : 'Not checked'}
          </dd>
        </div>)}
      </dl>
    </div>
  </figure>
}
