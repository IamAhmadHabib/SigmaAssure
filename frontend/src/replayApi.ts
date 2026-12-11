import { request } from './api'
import type { RuleDetail, Validation } from './api'

export type Match = 'match' | 'no_match'
export type Verdict = 'passed' | 'failed' | 'inconclusive'

export type ReplayCase = {
  id: string
  title: string
  expected: Match
  event: {
    record_id: string
    timestamp: string
    provider: string
    event_id: number
    fields: Record<string, string>
  }
}

export type ReplayDataset = { id: string; title: string; sha256: string; cases: ReplayCase[] }

export type RevisionSource = {
  revision_id: string
  number: number
  filename: string
  source_sha256: string
  yaml: string
  validation: Validation
}

export type DemoRevision = RevisionSource & { label: string }
export type ReplayDemo = { dataset: ReplayDataset; revisions: DemoRevision[] }

export type CaseResult = {
  case_id: string
  observed: Match | null
  verdict: Verdict
  checks: Array<{ field: string; operator: string; expected: string; observed: string; matched: boolean }>
  reason: string | null
}

export type ReplayRun = {
  revision_id: string
  revision_number: number
  source_sha256: string
  dataset_id: string
  dataset_sha256: string
  engine_version: string
  verdict: Verdict
  cases: CaseResult[]
}

export function revisionSource(rule: RuleDetail): RevisionSource {
  return {
    revision_id: rule.revision.id,
    number: rule.revision.number,
    filename: rule.filename,
    source_sha256: rule.sha256,
    yaml: rule.yaml,
    validation: rule.validation,
  }
}

export const replayApi = {
  demo: (signal: AbortSignal) => request<ReplayDemo>('/replay/demo', { signal }),
  run(number: number, signal: AbortSignal, ruleId?: string) {
    const path = ruleId ? `/rules/${ruleId}/revisions/${number}/replay` : `/replay/demo/${number}`
    return request<ReplayRun>(path, { method: 'POST', signal })
  },
}
