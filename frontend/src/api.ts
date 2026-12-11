export type Outcome = 'eligible' | 'excluded' | 'invalid'
export type Check = 'pass' | 'fail' | 'unsupported' | 'not_run'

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
  origin: 'authored' | 'imported'
  revision: RevisionIdentity
  validation: Validation
}

export type RuleDetail = RuleSummary & { yaml: string }
export type Counts = Record<Outcome | 'total', number>
export type RulePage = { items: RuleSummary[]; counts: Counts; matches: number; activity: { date: string; count: number }[] }
type RevisionPage = { items: RevisionSummary[]; total: number }
type RuleInput = { filename: string; yaml: string }
type RuleWrite = { created: boolean; rule: RuleDetail }

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly validation?: Validation) {
    super(message)
  }
}

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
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
  return response.json() as Promise<T>
}

function post(payload: RuleInput): RequestInit {
  return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
}

export const api = {
  list(query: string, status: Outcome | 'all', limit: number, offset: number, signal: AbortSignal) {
    const params = new URLSearchParams({ q: query, limit: String(limit), offset: String(offset) })
    if (status !== 'all') params.set('status', status)
    return request<RulePage>('/rules?' + params, { signal })
  },
  rule: (id: string, signal: AbortSignal) => request<RuleDetail>('/rules/' + id, { signal }),
  validate: (input: RuleInput) => request<Validation>('/rules/validate', post(input)),
  importRule: (input: RuleInput) => request<RuleWrite>('/rules', post(input)),
  createRule: (input: RuleInput & { request_id: string }) => request<RuleWrite>('/rules/create', post(input)),
  reviseRule: (id: string, input: RuleInput & { base_revision_id: string }) =>
    request<RuleWrite>('/rules/' + id + '/revisions', post(input)),
  history: (id: string, limit: number, offset: number, signal: AbortSignal) =>
    request<RevisionPage>('/rules/' + id + '/revisions?' + new URLSearchParams({
      limit: String(limit), offset: String(offset),
    }), { signal }),
  revision: (id: string, number: number, signal: AbortSignal) =>
    request<RuleDetail>('/rules/' + id + '/revisions/' + number, { signal }),
}
