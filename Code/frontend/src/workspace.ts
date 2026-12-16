import { levels, ruleParams, sorts } from './api'
import type { RuleQuery } from './api'

const STORE_KEY = 'sigmaassure.views.v1'
const THEME_KEY = 'sigmaassure.theme'
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i

export type Theme = 'dark' | 'light'
export type SavedView = { id: string; name: string; query: RuleQuery }
export type Route =
  | { page: 'overview' }
  | { page: 'library'; query: RuleQuery; savedId?: string; starred: boolean }
  | { page: 'studio'; ruleId?: string; revision?: number }
  | { page: 'runs'; runId?: string; ruleId?: string; revision?: number }
  | { page: 'lab'; runId?: string }

function parseQuery(params: URLSearchParams): RuleQuery {
  const status = params.get('status')
  const origin = params.get('origin')
  const date = params.get('created_on') ?? ''
  const timestamp = new Date(date)
  return {
    q: params.get('q')?.slice(0, 180) || undefined,
    status: status === 'eligible' || status === 'excluded' || status === 'invalid' ? status : undefined,
    origin: origin === 'authored' || origin === 'imported' ? origin : undefined,
    level: levels.find(level => level === params.get('level')),
    high_severity: params.get('high_severity') === 'true' || undefined,
    platform: params.get('platform')?.slice(0, 64).trim().toLowerCase() || undefined,
    sigma_status: params.get('sigma_status')?.slice(0, 64).trim().toLowerCase() || undefined,
    attack_tag: params.get('attack_tag')?.slice(0, 80).trim().toLowerCase() || undefined,
    sort: sorts.find(sort => sort === params.get('sort')),
    starred: params.get('starred') === 'true' || undefined,
    needs_attention: params.get('needs_attention') === 'true' || undefined,
    created_on: /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(+timestamp)
      && timestamp.toISOString().slice(0, 10) === date ? date : undefined,
  }
}

export function parseRoute(hash: string): Route {
  const [path, search] = hash.slice(1).split('?', 2)
  if (path === 'library' || path === 'starred') {
    const params = new URLSearchParams(search)
    const savedId = params.get('view') ?? ''
    return {
      page: 'library', query: parseQuery(params), starred: path === 'starred',
      savedId: uuid.test(savedId) ? savedId : undefined,
    }
  }
  if (path.split('/')[0] === 'studio') {
    const [, id = '', revision = '', extra] = path.split('/')
    const number = Number(revision)
    if (uuid.test(id) && !extra && (!revision || (/^[1-9]\d{0,9}$/.test(revision) && number <= 2147483647))) {
      return { page: 'studio', ruleId: id, revision: number || undefined }
    }
    return { page: 'studio' }
  }
  if (path === 'runs') {
    const params = new URLSearchParams(search)
    const id = params.get('rule') ?? ''
    const revision = Number(params.get('revision'))
    return { page: 'runs', ruleId: uuid.test(id) ? id : undefined,
      revision: Number.isInteger(revision) && revision > 0 && revision <= 2147483647 ? revision : undefined }
  }
  if (path.startsWith('runs/')) {
    const id = path.slice(5)
    return { page: 'runs', runId: uuid.test(id) ? id : undefined }
  }
  if (path === 'lab' || path.startsWith('lab/')) {
    const id = path.slice(4)
    return { page: 'lab', runId: /^RUN-[0-9]{8}-[0-9]{6}-[0-9a-f]{6}$/.test(id) ? id : undefined }
  }
  return { page: 'overview' }
}

export function libraryHref(filters: RuleQuery = {}, savedId?: string) {
  const params = ruleParams(filters)
  if (savedId) params.set('view', savedId)
  return params.size ? '#library?' + params : '#library'
}

export function studioHref(id: string, revision?: number) {
  return revision ? '#studio/' + id + '/' + revision : '#studio/' + id
}

export function detectionRunHref(id: string) {
  return '#runs/' + id
}

export function newDetectionRunHref(ruleId: string, revision: number) {
  return '#runs?' + new URLSearchParams({ rule: ruleId, revision: String(revision) })
}

export function attackTagLabel(tag: string) {
  const name = tag.replace(/^attack\./, '')
  return /^t\d/.test(name) ? name.toUpperCase() : name.replaceAll('-', ' ')
}

export function readViews(): SavedView[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(STORE_KEY) || '[]')
    if (!Array.isArray(data)) return []
    return data.flatMap((item: Partial<SavedView> | null) => {
      if (!item || typeof item.id !== 'string' || !uuid.test(item.id) || typeof item.name !== 'string'
        || !item.name.trim() || !item.query || typeof item.query !== 'object') return []
      return [{ id: item.id, name: item.name.trim().slice(0, 40), query: parseQuery(ruleParams(item.query)) }]
    }).slice(0, 20)
  } catch {
    return []
  }
}

export function writeViews(views: SavedView[]) {
  localStorage.setItem(STORE_KEY, JSON.stringify(views))
}

export function readTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function applyTheme(theme: Theme, remember = false) {
  const root = document.documentElement
  root.dataset.theme = theme
  const canvas = getComputedStyle(root).getPropertyValue('--canvas').trim()
  if (canvas) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', canvas)
  if (remember) {
    try { localStorage.setItem(THEME_KEY, theme) } catch { /* The theme still applies to this page. */ }
  }
}

export function downloadFile(filename: string, data: string, mime: string) {
  const url = URL.createObjectURL(new Blob([data], { type: mime }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 500)
}
