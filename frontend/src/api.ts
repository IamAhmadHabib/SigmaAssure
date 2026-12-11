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

export interface RuleSummary {
  id: string
  filename: string
  sha256: string
  imported_at: string
  validation: Validation
}

export type RuleDetail = RuleSummary & { yaml: string }
export type Counts = Record<Outcome | 'total', number>
export type RulePage = { items: RuleSummary[]; counts: Counts; matches: number }
type RuleInput = { filename: string; yaml: string }
type ImportedRule = { created: boolean; rule: RuleDetail }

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
    const message = typeof detail === 'string' ? detail : Array.isArray(detail)
      ? detail.map(item => item.msg).join(' ') : ''
    throw new Error(message || 'SigmaAssure could not complete the request.')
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
  importRule: (input: RuleInput) => request<ImportedRule>('/rules', post(input)),
}
