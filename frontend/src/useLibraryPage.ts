import { useEffect, useState } from 'react'
import { api, ruleParams } from './api'
import type { RulePage, RuleQuery } from './api'

export function useLibraryPage(query: RuleQuery, limit: number, offset: number, refresh: number) {
  const key = ruleParams(query).toString()
  const [result, setResult] = useState<{ key: string; page?: RulePage; problem?: string }>()
  const identity = key + '|' + offset + '|' + refresh
  useEffect(() => {
    const request = new AbortController()
    const timer = window.setTimeout(() => {
      void api.list(query, limit, offset, request.signal)
        .then(page => { if (!request.signal.aborted) setResult({ key: identity, page }) })
        .catch(error => { if (!request.signal.aborted) setResult({ key: identity, problem: error.message }) })
    }, query.q ? 160 : 0)
    return () => { window.clearTimeout(timer); request.abort() }
  }, [identity, limit, offset, query])

  const current = result?.key === identity ? result : undefined
  // Keep rows visible while searching to preserve focus and layout. Writes show new results once committed.
  return { page: current?.page, lastPage: result?.page, loading: !current, problem: current?.problem }
}
