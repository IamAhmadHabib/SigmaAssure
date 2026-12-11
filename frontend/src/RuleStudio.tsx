import {
  ArrowLeft, ArrowUpRight, Check, CodeXml, Copy, Database, Download, FileCode2, FileUp, Fingerprint,
  GitCompareArrows, GitFork, History, LoaderCircle, Pencil, Plus, Search, ShieldCheck, Star,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from 'react'
import { api } from './api'
import type { LogicNode, RuleDetail, RuleLogic, RuleSummary } from './api'
import { CorpusSources } from './CorpusSources'
import { RuleHistory } from './RuleHistory'
import { RULE_PAGE_SIZE, RulePageControls, RuleTable } from './RuleLibrary'
import { SavedRuleReview } from './RuleReview'
import { Diagnostics, OutcomeBadge, ValidationStages } from './Validation'
import { downloadFile, studioHref } from './workspace'
import { useLibraryPage } from './useLibraryPage'

const ReadOnlyYaml = lazy(() => import('./YamlEditor').then(module => ({ default: module.YamlEditor })))
const tabs = [
  { id: 'source', label: 'YAML', icon: CodeXml },
  { id: 'validation', label: 'Validation', icon: ShieldCheck },
  { id: 'logic', label: 'Conditions', icon: GitFork },
  { id: 'history', label: 'History', icon: History },
] as const

type StudioProps = {
  ruleId?: string
  revision?: number
  refresh: number
  onNew: () => void
  onImport: () => void
  onSample: () => void
  onEdit: (rule: RuleDetail) => void
  onCompare: (rule: RuleDetail, before: number) => void
  onDuplicate: (rule: RuleDetail) => void
  onNotice: (notice: { message: string; error?: boolean }) => void
  onStar: (rule: RuleSummary) => void
  pendingStars: ReadonlySet<string>
  starOverrides: ReadonlyMap<string, boolean>
}

export default function RuleStudio(props: StudioProps) {
  return props.ruleId ? <OpenRule {...props} ruleId={props.ruleId} /> : <StudioStart {...props} />
}

function StudioStart({ refresh, onNew, onImport, onSample, onStar, pendingStars, starOverrides }: StudioProps) {
  const [retry, setRetry] = useState(0)
  const [search, setSearch] = useState('')
  const [offset, setOffset] = useState(0)
  const query = useMemo(() => ({ q: search.trim() }), [search])
  const { page, lastPage, problem, loading } = useLibraryPage(query, RULE_PAGE_SIZE, offset, refresh + retry)
  const records = (page ?? lastPage)?.items ?? []
  const matches = page?.matches ?? 0
  useEffect(() => {
    if (page && offset > 0 && offset >= page.matches) {
      setOffset(Math.max(0, Math.floor((page.matches - 1) / RULE_PAGE_SIZE) * RULE_PAGE_SIZE))
    }
  }, [page, offset])
  return <div className="page">
    <section className="page-title">
      <div><h1>Rule Studio</h1><p>Author Sigma YAML, inspect conditions, and compare saved revisions.</p></div>
      <div className="actions">
        <button className="button secondary" type="button" onClick={onImport}><FileUp size={15} /> Import</button>
        <button className="button primary" type="button" onClick={onNew}><Plus size={17} /> New rule</button>
      </div>
    </section>
    <section className="panel studio-picker" aria-label="Open a rule" aria-busy={loading}>
      <header className="section-head"><h2>Open a rule</h2><a className="button ghost small-button" href="#library">
        <Database size={15} /> Browse library
      </a></header>
      <div className="table-toolbar">
        <label className="search-field"><Search size={16} aria-hidden="true" />
          <span className="sr-only">Find a rule to open</span>
          <input type="search" value={search} maxLength={180} placeholder="Search by title, filename, or Sigma ID…"
            onChange={event => { setSearch(event.target.value); setOffset(0) }} />
        </label>
        <span className="studio-match-count" role="status">
          {loading ? 'Finding rules…' : problem ? 'Rules unavailable'
            : matches.toLocaleString() + (matches === 1 ? ' matching rule' : ' matching rules')}
        </span>
      </div>
      {problem ? <div className="empty-block"><p role="alert">{problem}</p>
        <button type="button" className="button secondary" onClick={() => setRetry(value => value + 1)}>Retry</button>
      </div> : <>
        {records.length > 0 && <RuleTable records={records} compact onStar={onStar} pendingStars={pendingStars} starOverrides={starOverrides} />}
        {!records.length && !loading && <div className="empty-block"><FileCode2 size={23} aria-hidden="true" />
          <p>{query.q ? 'No matching rules.' : 'Start with a local Sigma example.'}</p>
          {!query.q && <button className="button secondary" type="button" onClick={onSample}>Open sample rule</button>}
        </div>}
        <RulePageControls page={page} offset={offset} loading={loading} onPage={setOffset} />
      </>}
    </section>
  </div>
}

function OpenRule({ ruleId, revision, refresh, ...actions }: StudioProps & { ruleId: string }) {
  const [records, setRecords] = useState<{ latest: RuleDetail; rule: RuleDetail }>()
  const [problem, setProblem] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setProblem('')
    void Promise.all([api.rule(ruleId, controller.signal),
      revision ? api.revision(ruleId, revision, controller.signal) : undefined,
    ]).then(([latest, selected]) => {
      if (!controller.signal.aborted) setRecords({ latest, rule: selected ?? latest })
    }).catch(error => {
      if (!controller.signal.aborted) setProblem(error.message)
    })
    return () => controller.abort()
  }, [ruleId, revision, refresh, retry])

  if (problem || !records) return <div className="page">
    <h1>Rule Studio</h1>
    {problem ? <div className="panel empty-block studio-load">
      <p role="alert">{problem}</p>
      <div className="actions">
        <button type="button" className="button secondary" onClick={() => setRetry(value => value + 1)}>Retry</button>
        <a href="#library" className="button ghost">Rule Library</a>
      </div>
    </div> : <p className="status-line" role="status">Loading saved rule…</p>}
  </div>

  return <StudioRule key={records.rule.revision.id} {...records} {...actions} />
}

function StudioRule({ rule, latest, onEdit, onCompare, onDuplicate, onNotice, onStar, pendingStars, starOverrides }: {
  rule: RuleDetail
  latest: RuleDetail
} & Omit<StudioProps, 'ruleId' | 'revision' | 'refresh'>) {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('source')
  const [copying, setCopying] = useState(false)
  const [copyError, setCopyError] = useState('')
  const duplicateKey = useRef<string | undefined>(undefined)
  const duplicatePending = useRef(false)
  const mounted = useRef(false)
  const yamlLabel = useId()
  const isLatest = rule.revision.id === latest.revision.id
  const starred = starOverrides.get(rule.id) ?? latest.starred
  const canCopy = rule.validation.yaml_check === 'pass' && rule.validation.sigma_check === 'pass'

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  async function duplicate() {
    if (duplicatePending.current) return
    duplicatePending.current = true
    setCopying(true)
    setCopyError('')
    try {
      const result = await api.duplicate(rule.id, rule.revision.number, duplicateKey.current ??= crypto.randomUUID())
      if (mounted.current) onDuplicate(result.rule)
    } catch (error) {
      if (mounted.current) setCopyError(error instanceof Error ? error.message : 'Could not duplicate this rule.')
    } finally {
      duplicatePending.current = false
      if (mounted.current) setCopying(false)
    }
  }

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text)
      onNotice({ message: label + ' copied.' })
    } catch {
      onNotice({ message: 'Clipboard access is unavailable.', error: true })
    }
  }

  return <div className="page studio-page">
    <a href="#library" className="back-link"><ArrowLeft size={14} aria-hidden="true" /> Rule Library</a>
    <section className="page-title studio-title">
      <div><h1>{rule.validation.title || rule.filename}</h1>
        <div className="studio-meta"><OutcomeBadge status={rule.validation.status} /><code>{rule.filename}</code>
          <span>Revision {rule.revision.number}{isLatest ? '' : ' of ' + latest.revision.number}</span>
        </div>
      </div>
      {!latest.deleted_at && <div className="actions">
        <button type="button" className={'icon-button square star-button' + (starred ? ' starred' : '')}
          aria-label={starred ? 'Unstar rule' : 'Star rule'} aria-pressed={starred} disabled={pendingStars.has(rule.id)}
          onClick={() => onStar(latest)}><Star size={17} aria-hidden="true" /></button>
        {canCopy && <button type="button" className="button secondary" disabled={copying} onClick={() => void duplicate()}>
          {copying ? <LoaderCircle size={15} className="spin" /> : <Copy size={15} />} {copying ? 'Duplicating…' : 'Duplicate'}
        </button>}
        <button type="button" className="button primary" onClick={() => onEdit(latest)}><Pencil size={15} />{isLatest ? 'Edit YAML' : 'Edit latest'}</button>
      </div>}
    </section>
    {copyError && <p className="alert studio-notice" role="alert">{copyError}</p>}
    {latest.deleted_at && <p className="deleted-notice">Deleted rule. Saved revisions are read-only.</p>}
    {!isLatest && <a className="older-notice" href={studioHref(rule.id)}><History size={16} /> Open latest revision <ArrowUpRight size={13} /></a>}
    <div className="studio-layout">
      <section className="panel studio-item" aria-label="Rule source and validation">
        <div className="studio-tabs">
          <div className="tab-buttons" role="group" aria-label="Rule detail">
            {tabs.map(({ id, label, icon: Icon }) => <button type="button" key={id} aria-pressed={tab === id}
              onClick={() => setTab(id)}><Icon size={15} aria-hidden="true" />{label}</button>)}
          </div>
          {latest.revision.number > 1 && <button className="button ghost small-button compare-button" type="button"
            onClick={() => onCompare(latest, isLatest ? rule.revision.number - 1 : rule.revision.number)}>
            <GitCompareArrows size={15} aria-hidden="true" /> Compare revisions
          </button>}
        </div>
        {tab === 'source' && <>
          <div className="source-tools"><strong id={yamlLabel}>YAML source</strong><div className="actions">
            <button type="button" className="button ghost small-button" onClick={() => void copy(rule.yaml, 'YAML')}><Copy size={14} /> Copy</button>
            <button type="button" className="button ghost small-button" onClick={() => downloadFile(rule.filename, rule.yaml, 'application/yaml')}>
              <Download size={15} /> Download YAML
            </button>
          </div></div>
          <Suspense fallback={<p className="status-line" role="status">Loading YAML…</p>}>
            <ReadOnlyYaml value={rule.yaml} disabled labelledBy={yamlLabel} />
          </Suspense>
        </>}
        {tab === 'validation' && <div className="studio-tab-body"><h2>Validation checks</h2>
          <ValidationStages result={rule.validation} /><Diagnostics result={rule.validation} />
          {rule.saved_validation && <details className="validation-at-save">
            <summary>Validation at save · {rule.saved_validation.profile_version}</summary>
            <ValidationStages result={rule.saved_validation} /><Diagnostics result={rule.saved_validation} />
          </details>}
          <SavedRuleReview rule={rule} />
        </div>}
        {tab === 'logic' && <LogicPanel rule={rule} />}
        {tab === 'history' && <div className="studio-tab-body"><h2>Saved revisions</h2>
          <p className="muted">Badges show validation at the time of each save.</p>
          <RuleHistory rule={latest} onCompare={before => onCompare(latest, before)} openRevision={studioHref} />
        </div>}
      </section>
      <section className="panel properties" aria-labelledby="properties-heading">
        <header className="section-head"><h2 id="properties-heading">Properties</h2><Fingerprint size={17} aria-hidden="true" /></header>
        <dl className="property-list">
          <div><dt>Origin</dt><dd>{rule.origin === 'imported' ? 'Imported' : 'Authored'}</dd></div>
          <div><dt>Severity</dt><dd className="severity">{rule.validation.level ?? '—'}</dd></div>
          <div><dt>Platform</dt><dd>{rule.validation.product ?? '—'}</dd></div>
          <div><dt>Category</dt><dd>{rule.validation.category ?? '—'}</dd></div>
          <div><dt>Profile</dt><dd className="mono">{rule.validation.profile_version}</dd></div>
          {rule.validation.sigma_id && <div><dt>Sigma ID</dt><dd className="mono">{rule.validation.sigma_id}</dd></div>}
          {rule.derived_from && <div><dt>Copied from</dt><dd><a href={studioHref(rule.derived_from.rule_id, rule.derived_from.revision_number)}>
            Source revision {rule.derived_from.revision_number} <ArrowUpRight size={12} aria-hidden="true" />
          </a></dd></div>}
        </dl>
        <div className="fingerprint">
          <button className="button ghost small-button" type="button" onClick={() => void copy(rule.sha256, 'SHA-256')}>
            <Copy size={14} aria-hidden="true" /> Copy SHA-256
          </button>
          <code title={rule.sha256}>{rule.sha256}</code>
        </div>
        {rule.origin === 'imported' && rule.revision.number === 1 && <CorpusSources ruleId={rule.id} revision={1} />}
      </section>
    </div>
  </div>
}

function LogicPanel({ rule }: { rule: RuleDetail }) {
  const [logic, setLogic] = useState<RuleLogic>()
  const [problem, setProblem] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setProblem('')
    void api.logic(rule.id, rule.revision.number, controller.signal)
      .then(result => { if (!controller.signal.aborted) setLogic(result) })
      .catch(error => { if (!controller.signal.aborted) setProblem(error.message) })
    return () => controller.abort()
  }, [rule.id, rule.revision.number, retry])

  return <div className="studio-tab-body logic-panel">
    <h2>Detection condition</h2>
    {problem ? <><p className="alert" role="alert">{problem}</p>
      <button type="button" className="button secondary small-button" onClick={() => setRetry(value => value + 1)}>Retry</button></>
      : !logic ? <p role="status" className="muted">Reading the saved condition…</p> : <>
        {logic.condition && <code className="condition-expression">{logic.condition}</code>}
        {logic.tree ? <ul className="logic-tree" aria-label="Boolean condition tree"><LogicBranch node={logic.tree} /></ul>
          : <p className="muted">{logic.reason}</p>}
        {logic.selectors.length > 0 && <div className="selector-list"><h3>Selectors</h3>
          {logic.selectors.map((selector, index) => <details key={selector.name} open={index === 0}>
            <summary>{selector.name}</summary>
            {selector.alternatives.map((alternative, choice) => <dl key={choice}>
              {Object.entries(alternative).map(([field, value]) => <div key={field}><dt>{field}</dt>
                <dd>{JSON.stringify(value)}</dd></div>)}
            </dl>)}
          </details>)}
        </div>}
      </>}
  </div>
}

function LogicBranch({ node }: { node: LogicNode }) {
  return <li><span className={'logic-node ' + node.kind}>{node.kind === 'selector' && <Check size={13} aria-hidden="true" />}
    {node.label}</span>
    {!!node.children.length && <ul>{node.children.map((child, index) => <LogicBranch key={index} node={child} />)}</ul>}
  </li>
}
