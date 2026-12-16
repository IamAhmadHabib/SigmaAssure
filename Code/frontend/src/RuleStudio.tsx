import {
  ArrowLeft, ArrowUpRight, Check, CodeXml, Copy, Database, Download, FileCode2, FileUp, Fingerprint,
  GitCompareArrows, GitFork, History, LoaderCircle, Pencil, Plus, Search, ShieldCheck, Star,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from 'react'
import { api } from './api'
import type { LogicNode, RuleDetail, RuleLogic, RuleSummary } from './api'
import { CorpusSources } from './CorpusSources'
import { RevisionMatcherLoad } from './MatcherLoad'
import { RuleHistory } from './RuleHistory'
import { RULE_PAGE_SIZE, RulePageControls, RuleTable } from './RuleLibrary'
import { SavedRuleReview } from './RuleReview'
import { Diagnostics, OutcomeBadge, SeverityBadge, ValidationStages } from './Validation'
import { attackTagLabel, downloadFile, libraryHref, studioHref } from './workspace'
import { useLibraryPage } from './useLibraryPage'

const ReadOnlyYaml = lazy(() => import('./YamlEditor').then(module => ({ default: module.YamlEditor })))
const FormalCompareDialog = lazy(() => import('./FormalCompareDialog'))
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
  const [formalCompare, setFormalCompare] = useState(false)
  const duplicateKey = useRef<string | undefined>(undefined)
  const duplicatePending = useRef(false)
  const mounted = useRef(false)
  const yamlLabel = useId()
  const isLatest = rule.revision.id === latest.revision.id
  const starred = starOverrides.get(rule.id) ?? latest.starred
  const canCopy = rule.validation.yaml_check === 'pass' && rule.validation.sigma_check === 'pass'
  const attackTags = rule.metadata?.attack_tags ?? []
  const platform = rule.metadata?.platform ?? rule.validation.product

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
      <div className="actions studio-actions">
        {!latest.deleted_at && <button type="button" className={'icon-button square star-button' + (starred ? ' starred' : '')}
          aria-label={starred ? 'Unstar rule' : 'Star rule'} aria-pressed={starred} disabled={pendingStars.has(rule.id)}
          onClick={() => onStar(latest)}><Star size={17} aria-hidden="true" /></button>}
        {!latest.deleted_at && canCopy && <button type="button" className="button secondary" disabled={copying} onClick={() => void duplicate()}>
          {copying ? <LoaderCircle size={15} className="spin" /> : <Copy size={15} />} {copying ? 'Duplicating…' : 'Duplicate'}
        </button>}
        {latest.revision.number > 1 && <button className="button secondary" type="button"
          onClick={() => onCompare(latest, isLatest ? rule.revision.number - 1 : rule.revision.number)}>
          <GitCompareArrows size={15} aria-hidden="true" /> Compare revisions
        </button>}
        {!latest.deleted_at && <button type="button" className="button primary" onClick={() => onEdit(latest)}>
          <Pencil size={15} />{isLatest ? 'Edit YAML' : 'Edit latest'}
        </button>}
      </div>
    </section>
    {copyError && <p className="alert studio-notice" role="alert">{copyError}</p>}
    {latest.deleted_at && <p className="deleted-notice">Deleted rule. Saved revisions are read-only.</p>}
    {!isLatest && <a className="older-notice" href={studioHref(rule.id)}><History size={16} /> Open latest revision <ArrowUpRight size={13} /></a>}
    <div className="studio-layout">
      <section className="studio-workbench" aria-label="Rule details">
        <div className="panel studio-tabs">
          <div className="tab-buttons" role="group" aria-label="Rule detail">
            {tabs.map(({ id, label, icon: Icon }) => <button type="button" key={id} aria-pressed={tab === id}
              onClick={() => setTab(id)}><Icon size={15} aria-hidden="true" />{label}</button>)}
          </div>
        </div>
        {tab === 'source' && <section className="panel studio-item" aria-labelledby={yamlLabel}>
          <header className="source-tools"><h2 id={yamlLabel}>YAML source</h2><div className="actions">
            <button type="button" className="button ghost small-button" onClick={() => void copy(rule.yaml, 'YAML')}><Copy size={14} /> Copy</button>
            <button type="button" className="button ghost small-button" onClick={() => downloadFile(rule.filename, rule.yaml, 'application/yaml')}>
              <Download size={15} /> Download YAML
            </button>
          </div></header>
          <Suspense fallback={<p className="status-line" role="status">Loading YAML…</p>}>
            <ReadOnlyYaml value={rule.yaml} disabled labelledBy={yamlLabel} />
          </Suspense>
        </section>}
        {tab === 'validation' && <div className="panel studio-tab-body"><h2>Validation checks</h2>
          <ValidationStages result={rule.validation} /><Diagnostics result={rule.validation} />
          {rule.saved_validation && <details className="validation-at-save">
            <summary>Validation at save · {rule.saved_validation.profile_version}</summary>
            <ValidationStages result={rule.saved_validation} /><Diagnostics result={rule.saved_validation} />
          </details>}
          <RevisionMatcherLoad rule={rule} />
          <SavedRuleReview rule={rule} />
        </div>}
        {tab === 'logic' && <div className="panel"><LogicPanel rule={rule} onFormalCompare={() => setFormalCompare(true)} /></div>}
        {tab === 'history' && <div className="panel studio-tab-body"><h2>Saved revisions</h2>
          <p className="muted">Badges show validation at the time of each save.</p>
          <RuleHistory rule={latest} onCompare={before => onCompare(latest, before)} openRevision={studioHref} />
        </div>}
      </section>
      <section className="panel properties" aria-labelledby="properties-heading">
        <header className="section-head"><h2 id="properties-heading">Properties</h2><Fingerprint size={17} aria-hidden="true" /></header>
        <dl className="property-list">
          <div><dt>Origin</dt><dd>{rule.origin === 'imported' ? 'Imported' : 'Authored'}</dd></div>
          <div><dt>Severity</dt><dd><SeverityBadge level={rule.validation.level} /></dd></div>
          <div><dt>Platform</dt><dd>
            {platform?.toLowerCase() === 'windows' ? <span className="platform-label">
              <span className="windows-mark" aria-hidden="true"><i /><i /><i /><i /></span>Windows
            </span> : platform ?? '—'}
          </dd></div>
          <div><dt>Category</dt><dd><code>{rule.validation.category ?? '—'}</code></dd></div>
          {rule.metadata?.sigma_status && <div><dt>Sigma status</dt><dd>{rule.metadata.sigma_status}</dd></div>}
          <div><dt>Profile</dt><dd><code className="tag-chip">{rule.validation.profile_version}</code></dd></div>
          {rule.validation.sigma_id && <div><dt>Sigma ID</dt><dd className="fingerprint-value">
            <code>{rule.validation.sigma_id}</code><button type="button" className="icon-button" aria-label="Copy Sigma ID"
              onClick={() => void copy(rule.validation.sigma_id!, 'Sigma ID')}><Copy size={14} aria-hidden="true" /></button>
          </dd></div>}
          <div><dt>SHA-256</dt><dd className="fingerprint-value hash-value">
            <code title={rule.sha256}>{rule.sha256}</code><button type="button" className="icon-button" aria-label="Copy SHA-256"
              onClick={() => void copy(rule.sha256, 'SHA-256')}><Copy size={14} aria-hidden="true" /></button>
          </dd></div>
          {rule.derived_from && <div><dt>Copied from</dt><dd><a href={studioHref(rule.derived_from.rule_id, rule.derived_from.revision_number)}>
            Source revision {rule.derived_from.revision_number} <ArrowUpRight size={12} aria-hidden="true" />
          </a></dd></div>}
        </dl>
        {attackTags.length > 0 && <div className="property-tags">
          <h3>MITRE ATT&amp;CK</h3>
          <div className="tag-list">{attackTags.map(tag => <a className="tag-chip" key={tag}
            title={tag} href={libraryHref({ attack_tag: tag })}>{attackTagLabel(tag)}</a>)}</div>
        </div>}
        {rule.origin === 'imported' && rule.revision.number === 1 && <CorpusSources ruleId={rule.id} revision={1} />}
      </section>
    </div>
    {formalCompare && <Suspense fallback={null}>
      <FormalCompareDialog left={rule} onClose={() => setFormalCompare(false)} />
    </Suspense>}
  </div>
}

function LogicPanel({ rule, onFormalCompare }: { rule: RuleDetail; onFormalCompare: () => void }) {
  const [logic, setLogic] = useState<RuleLogic>()
  const [problem, setProblem] = useState('')
  const [retry, setRetry] = useState(0)
  const selectorElements = useRef(new Map<string, HTMLDetailsElement>())
  useEffect(() => {
    const controller = new AbortController()
    setProblem('')
    void api.logic(rule.id, rule.revision.number, controller.signal)
      .then(result => { if (!controller.signal.aborted) setLogic(result) })
      .catch(error => { if (!controller.signal.aborted) setProblem(error.message) })
    return () => controller.abort()
  }, [rule.id, rule.revision.number, retry])

  function openSelector(name: string) {
    const target = selectorElements.current.get(name)
    if (!target) return
    target.open = true
    target.querySelector('summary')?.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'nearest' })
  }

  return <div className="studio-tab-body logic-panel">
    <header className="condition-toolbar">
      <h2>Detection condition</h2>
      <button className="button secondary small-button" type="button" onClick={onFormalCompare}>
        <GitCompareArrows size={15} aria-hidden="true" /> Compare rule logic
      </button>
    </header>
    {problem ? <><p className="alert" role="alert">{problem}</p>
      <button type="button" className="button secondary small-button" onClick={() => setRetry(value => value + 1)}>Retry</button></>
      : !logic ? <p role="status" className="muted">Reading the saved condition…</p> : <>
        {logic.condition && <ConditionExpression expression={logic.condition} />}
        {logic.tree ? <>
          <h3>Detection logic tree</h3>
          <div className="logic-graph">
            <ul className="logic-tree" aria-label="Boolean condition tree">
              <LogicBranch node={logic.tree} onSelect={openSelector} />
            </ul>
          </div>
        </>
          : <p className="muted">{logic.reason}</p>}
        {logic.selectors.length > 0 && <div className="selector-list"><h3>Selectors</h3>
          {logic.selectors.map((selector, index) => <details key={selector.name} open={index === 0} ref={element => {
            if (element) selectorElements.current.set(selector.name, element)
            else selectorElements.current.delete(selector.name)
          }}>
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

function ConditionExpression({ expression }: { expression: string }) {
  const parts = expression.split(/(\b(?:and|or|not|all|of|them|\d+)\b)/gi)
  return <code className="condition-expression">{parts.map((part, index) =>
    <span key={index} className={index % 2 ? (/^\d+$/.test(part) ? 'condition-number' : 'condition-keyword') : undefined}>{part}</span>
  )}</code>
}

function LogicBranch({ node, onSelect }: { node: LogicNode; onSelect: (name: string) => void }) {
  return <li>
    {node.kind === 'selector' ? <button type="button" className="logic-node selector"
      aria-label={'Open selector ' + node.label} onClick={() => onSelect(node.label)}>
      <Check size={13} aria-hidden="true" />{node.label}
    </button> : <span className={'logic-node ' + node.kind}>{node.label}</span>}
    {!!node.children.length && <ul>{node.children.map((child, index) => <LogicBranch key={index} node={child} onSelect={onSelect} />)}</ul>}
  </li>
}
