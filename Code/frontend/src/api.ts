export type Outcome = 'eligible' | 'excluded' | 'invalid'
export type Check = 'pass' | 'fail' | 'unsupported' | 'not_run'
export type RuleOrigin = 'authored' | 'imported'
export const levels = ['informational', 'low', 'medium', 'high', 'critical'] as const
export type RuleLevel = (typeof levels)[number]
export const sorts = ['updated', 'oldest', 'title', 'title_desc', 'revisions'] as const
export type RuleSort = (typeof sorts)[number]

export type RuleQuery = {
  q?: string
  status?: Outcome
  origin?: RuleOrigin
  level?: RuleLevel
  high_severity?: boolean
  platform?: string
  sigma_status?: string
  attack_tag?: string
  sort?: RuleSort
  starred?: boolean
  needs_attention?: boolean
  created_on?: string
}

export interface Diagnostic {
  code: string
  message: string
  line: number | null
}

export interface Validation {
  status: Outcome
  yaml_check: Check
  sigma_check: Check
  profile_check: Check
  profile_version: string
  title: string | null
  sigma_id: string | null
  product: string | null
  category: string | null
  level: string | null
  condition: string | null
  diagnostics: Diagnostic[]
  review?: RuleReview
}

export type FieldMapping = {
  field: string
  selectors: string[]
  path: string | null
  suggested_field: string | null
}

export type AttackTag = {
  tag: string
  state: 'active' | 'revoked' | 'deprecated' | 'unknown' | 'invalid_format' | 'unchecked'
  kind: 'technique' | 'subtechnique' | 'tactic' | null
  name: string | null
  suggested_tag: string | null
}

export type RuleReview = {
  mapping: {
    mapping_id: string
    channel: string
    event_id: number
    fields: FieldMapping[]
    keyword_selectors: string[]
    reason: string | null
  }
  attack: {
    version: string | null
    tags: AttackTag[]
    reason: string | null
  }
}

export interface RevisionIdentity {
  id: string
  number: number
  saved_at: string
}

export interface RevisionSummary extends RevisionIdentity {
  filename: string
  sha256: string
  status: Outcome
}

export interface RuleSummary {
  id: string
  filename: string
  sha256: string
  imported_at: string
  origin: RuleOrigin
  starred: boolean
  revision: RevisionIdentity
  validation: Validation
  metadata?: { platform: string | null; sigma_status: string | null; attack_tags: string[] }
}

export type RuleDetail = RuleSummary & {
  yaml: string
  saved_validation: Validation | null
  derived_from: { rule_id: string; revision_id: string; revision_number: number } | null
  deleted_at: string | null
}
export type Counts = Record<Outcome | 'total', number>
export type ActivityDay = { date: string; count: number; eligible: number; needs_attention: number; high_severity: number }
export type RulePage = {
  items: RuleSummary[]
  counts: Counts
  matches: number
  activity: ActivityDay[]
  severities?: Record<RuleLevel, number>
  facets?: { platforms: string[]; sigma_statuses: string[]; attack_tags: string[] }
}
export type LibraryDeletionSnapshot = { total: number; fingerprint: string }
export type CorpusMetadata = {
  sigma_id: string | null
  rule_status: string | null
  logsource: Record<string, string>
  tags: string[]
}
export type CorpusOutcome = {
  path: string
  status: Outcome
  title: string | null
  diagnostics: Diagnostic[]
  metadata: CorpusMetadata | null
  sha256: string | null
  verified_manifest_sha256: string | null
  rule_id: string | null
  revision_id: string | null
  disposition: 'imported' | 'existing' | 'restored' | 'skipped'
}
export type CorpusSnapshot = {
  id: string
  name: string
  repository: string
  commit: string
  subtree: string
  git_tree: string
  file_count: number
  manifest_sha256: string
}
export type CorpusVerification = {
  snapshot: CorpusSnapshot
  verified: boolean
  matching_files: number
  missing: string[]
  unexpected: string[]
  changed: { path: string; expected_sha256: string; actual_sha256: string }[]
}
type CorpusReport = {
  profile_version: string
  reported_commit: string | null
  snapshot: CorpusSnapshot | null
  items: CorpusOutcome[]
}
export type CorpusSource = {
  path: string
  reported_commit: string | null
  recorded_at: string
  metadata: CorpusMetadata
  verified_manifest_sha256: string | null
  verified_at: string | null
}
type CorpusSourcePage = { items: CorpusSource[]; total: number }
export type MatcherLoadState = 'loaded' | 'skipped' | 'error'
export type MatcherProfile = {
  version: string
  fingerprint: string
  binary_sha256: string
  mapping_sha256: string
  fixture_sha256: string
}
export type MatcherAvailability = { profile: MatcherProfile; available: boolean; reason: string | null }
export type MatcherSummary = { loaded: number; adapted: number; skipped: number; error: number; unchecked: number }
type MatcherAdaptation = { version: string; input_sha256: string; original_rejection: string }
export type MatcherAssessment = {
  revision_id: string
  source_sha256: string
  profile: MatcherProfile
  checked_at: string
  state: MatcherLoadState
  code: string
  message: string
  loaded_rules: number | null
  probe_matches: number | null
  adaptation: MatcherAdaptation | null
}
type MatcherReport = { profile: MatcherProfile; items: MatcherAssessment[] }
export type RevisionMatcherStatus = { matcher: MatcherAvailability; assessment: MatcherAssessment | null }
export type FormalRelation = 'equivalent' | 'left_contains_right' | 'right_contains_left' | 'overlap' | 'disjoint'
  | 'left_empty' | 'right_empty' | 'both_empty' | 'unknown' | 'unsupported'
export type FormalRegion = 'left' | 'right' | 'shared' | 'left_only' | 'right_only'
export type FormalConditionCheck = {
  field: string
  operator: 'equals' | 'starts_with' | 'ends_with' | 'contains' | 'wildcard' | 'regex' | 'missing' | 'field_equals'
  expected: string | null
  met: boolean
}
export type FormalQuery = {
  region: FormalRegion
  status: 'sat' | 'unsat' | 'unknown' | 'timeout'
  elapsed_ms: number
  witness: { fields: Record<string, string>; absent_fields: string[] } | null
  witness_checks?: { side: 'left' | 'right'; matched: boolean; conditions: FormalConditionCheck[] }[]
  reason: string | null
}
export type FormalRuleRef = {
  rule_id: string
  revision_id: string
  revision_number: number
  title: string
  sha256: string
  static_profile: string
}
export type FormalComparison = {
  id: string
  recorded_at: string
  profile: {
    id: string
    solver_version: string
    product: string
    category: string
    field_type: string
    fields: string[]
    max_length: number
    max_predicates: number
    alphabet: string
    case_policy: string
    presence_policy: string
  }
  left: FormalRuleRef
  right: FormalRuleRef
  relation: FormalRelation
  queries: FormalQuery[]
  issues: { side: 'left' | 'right'; code: string; message: string }[]
  budget_ms: number
  budget_scope: 'total' | 'per_query'
}
export type DetectionEvent = {
  row: number
  computer: string
  channel: string
  record_id: string
  timestamp: string
}
export type DetectionRevision = {
  role: 'baseline' | 'candidate'
  rule_id: string
  revision_id: string
  revision_number: number
  filename: string
  title: string
  sha256: string
}
type DetectionResult = {
  state: 'completed' | 'skipped' | 'failed'
  code: string
  message: string
  loaded_rules: number | null
  exit_code: number | null
  commands: string[][]
  stdout_sha256: string | null
  matches: DetectionEvent[] | null
  adaptation: MatcherAdaptation | null
}
export type DetectionRunSummary = {
  id: string
  state: 'running' | 'finished' | 'interrupted'
  created_at: string
  finished_at: string | null
  inputs: {
    filename: string
    sha256: string
    byte_count: number
    event_count: number
    attribution: 'unattributed'
  }
  baseline: DetectionRevision
  candidate: DetectionRevision | null
}
export type DetectionRun = DetectionRunSummary & {
  contract: string
  matcher: {
    version: string
    binary_sha256: string
    mapping_sha256: string
    expected_mapping_sha256: string
    compatibility_version: string | null
  }
  revisions: (DetectionRevision & { result: DetectionResult | null })[]
  difference: { retained: number[]; gained: number[]; lost: number[] } | null
}
export type DetectionRunPage = { items: DetectionRunSummary[]; total: number }
export type LabRun = {
  run_id: string
  imported_at: string
  status: 'COMPLETED' | 'TIMED_OUT' | 'PREFLIGHT_FAILED' | 'CANCELLED' | 'INFRA_ERROR'
  manifest_id: string
  environment: { hypervisor: string; snapshot: string; guest_runner_sha256: string }
  reset_before: boolean | null
  reset_after: boolean | null
  preflight: boolean | null
  checks: Record<string, boolean>
  config_sha256: string | null
  window: { start: string; end: string; flush_sec: number } | null
  root_process_id: number | null
  event_count: number | null
  evtx_bytes: number
  report_sha256: string
  evtx_sha256: string | null
  issues: string[]
}
export type LabRunPage = { items: LabRun[]; total: number }
type DetectionRunInput = {
  request_id: string
  baseline_revision_id: string
  candidate_revision_id: string | null
  filename: string
  events_base64: string
}
export type LogicNode = { kind: 'and' | 'or' | 'not' | 'selector' | 'quantifier'; label: string; children: LogicNode[] }
export type RuleLogic = {
  condition: string | null
  tree: LogicNode | null
  selectors: { name: string; alternatives: Record<string, string | string[] | null>[] }[]
  reason: string | null
}
type RevisionPage = { items: RevisionSummary[]; total: number }
type RuleInput = { filename: string; yaml: string }
export type RuleWrite = { created: boolean; restored: boolean; rule: RuleDetail }

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly validation?: Validation) {
    super(message)
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch('/api' + path, options)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new Error('Could not reach SigmaAssure. Check that the local API is running.')
  }
  if (!response.ok) {
    const result = await response.json().catch(() => ({}))
    const detail = result.detail
    if (detail && typeof detail.message === 'string') {
      throw new ApiError(detail.message, response.status, detail.validation)
    }
    const message = typeof detail === 'string' ? detail : Array.isArray(detail)
      ? detail.map(item => item.msg).join(' ') : ''
    throw new ApiError(message || 'SigmaAssure could not complete the request.', response.status)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

function json(payload: object, method = 'POST'): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
}

export function ruleParams(filters: RuleQuery) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, String(value))
  }
  return params
}

export const api = {
  importLabRun: (report: File, evtx?: File) => {
    const body = new FormData()
    body.append('report', report)
    if (evtx) body.append('evtx', evtx)
    return request<LabRun>('/lab-runs', { method: 'POST', body })
  },
  labRuns: (offset: number, signal: AbortSignal) => request<LabRunPage>('/lab-runs?offset=' + offset, { signal }),
  labRun: (id: string, signal: AbortSignal) => request<LabRun>('/lab-runs/' + id, { signal }),
  list(filters: RuleQuery, limit: number, offset: number, signal: AbortSignal, activityDays = 14) {
    const params = ruleParams(filters)
    params.set('limit', String(limit))
    params.set('offset', String(offset))
    if (activityDays !== 14) params.set('activity_days', String(activityDays))
    return request<RulePage>('/rules?' + params, { signal })
  },
  rule: (id: string, signal: AbortSignal) => request<RuleDetail>('/rules/' + id, { signal }),
  deleteRules: (selection: RuleSummary[]) => request<void>('/rules/delete', json({
    base_revisions: Object.fromEntries(selection.map(rule => [rule.id, rule.revision.id])),
  })),
  libraryDeletionSnapshot: (signal: AbortSignal) => request<LibraryDeletionSnapshot>('/rules/delete-all', { signal }),
  deleteLibrary: (fingerprint: string) => request<void>('/rules/delete-all', json({ fingerprint })),
  star: (id: string, starred: boolean) => request<{ starred: boolean }>('/rules/' + id + '/star', json({ starred }, 'PUT')),
  validate: (input: RuleInput) => request<Validation>('/rules/validate', json(input)),
  importRule: (input: RuleInput) => request<RuleWrite>('/rules', json(input)),
  importFolderBatch: (files: Record<string, string>, reported_commit: string | null, snapshot_id?: string) =>
    request<CorpusReport>('/rules/import-folder', json({ files, reported_commit, snapshot_id })),
  corpusSnapshots: (signal: AbortSignal) => request<CorpusSnapshot[]>('/rules/corpus-snapshots', { signal }),
  verifyCorpus: (snapshot: string, files: Record<string, string>) =>
    request<CorpusVerification>('/rules/corpus-snapshots/' + encodeURIComponent(snapshot) + '/verify', json({ files })),
  matcherAvailability: (signal: AbortSignal) => request<MatcherAvailability>('/rules/matcher', { signal }),
  matcherSummary: (signal: AbortSignal) => request<MatcherSummary>('/rules/matcher-summary', { signal }),
  matcherLoad: (revision_ids: string[]) => request<MatcherReport>('/rules/matcher-load', json({ revision_ids })),
  compareRuleLogic: (left_revision_id: string, right_revision_id: string) =>
    request<FormalComparison>('/rules/formal-comparisons', json({
      left_revision_id, right_revision_id, budget_ms: 15000, budget_scope: 'per_query',
    })),
  startDetectionRun: (input: DetectionRunInput) => request<DetectionRun>('/detection-runs', json(input)),
  detectionRuns: (offset: number, signal: AbortSignal) =>
    request<DetectionRunPage>('/detection-runs?limit=12&offset=' + offset, { signal }),
  detectionRun: (id: string, signal: AbortSignal) => request<DetectionRun>('/detection-runs/' + id, { signal }),
  createRule: (input: RuleInput & { request_id: string }) => request<RuleWrite>('/rules/create', json(input)),
  reviseRule: (id: string, input: RuleInput & { base_revision_id: string }) =>
    request<RuleWrite>('/rules/' + id + '/revisions', json(input)),
  history: (id: string, limit: number, offset: number, signal: AbortSignal) =>
    request<RevisionPage>('/rules/' + id + '/revisions?' + new URLSearchParams({
      limit: String(limit), offset: String(offset),
    }), { signal }),
  revision: (id: string, number: number, signal: AbortSignal) =>
    request<RuleDetail>('/rules/' + id + '/revisions/' + number, { signal }),
  corpusSources: (id: string, number: number, offset: number, signal: AbortSignal) =>
    request<CorpusSourcePage>('/rules/' + id + '/revisions/' + number + '/sources?limit=5&offset=' + offset, { signal }),
  logic: (id: string, number: number, signal: AbortSignal) =>
    request<RuleLogic>('/rules/' + id + '/revisions/' + number + '/logic', { signal }),
  review: (id: string, number: number, signal: AbortSignal) =>
    request<RuleReview>('/rules/' + id + '/revisions/' + number + '/review', { signal }),
  revisionMatcherLoad: (id: string, number: number, signal: AbortSignal) =>
    request<RevisionMatcherStatus>('/rules/' + id + '/revisions/' + number + '/matcher-load', { signal }),
  duplicate: (id: string, number: number, requestId: string) =>
    request<RuleWrite>('/rules/' + id + '/revisions/' + number + '/duplicate', json({ request_id: requestId })),
}
