import { ArrowRight, ArrowUpRight, ChartNoAxesColumnIncreasing, CircleAlert, Database, FileUp, Plus, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import type { ActivityDay, Counts, RuleSummary } from './api'
import { outcomes } from './Validation'
import { libraryHref } from './workspace'
import { RuleTable } from './RuleLibrary'
import { useLibraryPage } from './useLibraryPage'

const noFilters = {}
const statuses = ['eligible', 'excluded', 'invalid'] as const
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const number = new Intl.NumberFormat()
const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 0 })
const ranges = [7, 14] as const

function dateLabel(day: ActivityDay) {
  return shortDate.format(new Date(day.date))
}

function breakdown(counts: Counts) {
  if (!counts.total) return undefined
  let start = 0
  const segments = statuses.map(status => {
    const end = start + counts[status] / counts.total * 100
    const segment = 'var(--chart-' + status + ') ' + start + '% ' + end + '%'
    start = end
    return segment
  })
  return 'conic-gradient(' + segments.join(', ') + ')'
}

export function Dashboard({ refresh, onNew, onImport, onSample, onStar, pendingStars, starOverrides }: {
  refresh: number
  onNew: () => void
  onImport: () => void
  onSample: () => void
  onStar: (rule: RuleSummary) => void
  pendingStars: ReadonlySet<string>
  starOverrides: ReadonlyMap<string, boolean>
}) {
  const [retry, setRetry] = useState(0)
  const { page, lastPage, problem, loading } = useLibraryPage(noFilters, 5, 0, refresh + retry)
  const visible = page ?? lastPage
  const counts = visible?.counts
  const attention = counts ? counts.invalid + counts.excluded : undefined

  return <div className="page overview-page">
    <section className="page-title">
      <div><h1>Overview</h1><p>Track your Sigma rule library and recent activity.</p></div>
      <div className="actions">
        <button type="button" className="button secondary" onClick={onImport}><FileUp size={15} aria-hidden="true" /> Import</button>
        <button type="button" className="button primary" onClick={onNew}><Plus size={16} aria-hidden="true" /> New rule</button>
      </div>
    </section>
    {problem ? <div className="panel empty-block overview-error"><p role="alert">{problem}</p>
      <button className="button secondary" type="button" onClick={() => setRetry(value => value + 1)}>Retry</button>
    </div> : <>
      <section className="stats panel" aria-label="Rule totals" aria-busy={loading}>
        <Metric label="Saved rules" value={counts?.total} detail="Active library rules" icon={Database} href="#library" />
        <Metric label="Profile ready" value={counts?.eligible} detail="Passed all three checks" icon={ShieldCheck}
          href={libraryHref({ status: 'eligible' })} />
        <Metric label="Needs attention" value={attention} detail="Invalid or outside profile" icon={CircleAlert}
          href={libraryHref({ needs_attention: true })} />
      </section>
      <div className="dashboard-grid">
        <ActivityChart activity={visible?.activity} loading={loading} />
        <CoverageChart counts={counts} />
      </div>
      <section className="panel recent-panel" aria-labelledby="recent-rules">
        <header className="section-head"><h2 id="recent-rules">Recent rules</h2>
          <a className="button ghost small-button" href="#library">View library <ArrowRight size={14} aria-hidden="true" /></a>
        </header>
        {visible?.items.length ? <RuleTable records={visible.items} compact onStar={onStar} pendingStars={pendingStars} starOverrides={starOverrides} />
          : <div className="empty-block"><p>{loading ? 'Loading rules…' : 'Your saved rules will appear here.'}</p>
            {!loading && <button type="button" className="button secondary" onClick={onSample}>Open sample rule</button>}
          </div>}
      </section>
    </>}
  </div>
}

function Metric({ label, value, detail, icon: Icon, href }: {
  label: string; value?: number; detail: string; icon: typeof Database; href: string
}) {
  return <a className="metric" href={href}>
    <span className="metric-label"><Icon size={16} aria-hidden="true" />{label}</span>
    <strong>{value === undefined ? '—' : number.format(value)}</strong>
    <span className="metric-detail">{detail}</span>
    <ArrowUpRight className="metric-link" size={15} aria-hidden="true" />
  </a>
}

function CoverageChart({ counts }: { counts?: Counts }) {
  return <section className="panel chart-card coverage-card" aria-labelledby="validation-chart-title">
    <header className="chart-heading"><h2 id="validation-chart-title">Validation coverage</h2></header>
    <div className="breakdown-body">
      <div className="validation-donut" style={counts ? { background: breakdown(counts) } : undefined}>
        <div><strong>{counts?.total ? percent.format(counts.eligible / counts.total) : '—'}</strong><span>Profile ready</span></div>
      </div>
      <ul className="chart-legend">
        {statuses.map(status => <li key={status}>
          <a href={libraryHref({ status })}>
            <i className={'chart-dot ' + status} aria-hidden="true" />
            <span>{outcomes[status]}</span>
            <strong>{counts ? number.format(counts[status]) : '—'}</strong>
          </a>
        </li>)}
      </ul>
    </div>
  </section>
}

function ActivityChart({ activity, loading }: { activity?: ActivityDay[]; loading: boolean }) {
  const [range, setRange] = useState<(typeof ranges)[number]>(14)
  const [selected, setSelected] = useState<string>()
  const days = activity?.slice(-range) ?? []
  const active = days.find(day => day.date === selected) ?? days.at(-1)
  const total = days.reduce((sum, day) => sum + day.count, 0)
  const tick = Math.max(1, Math.ceil(Math.max(0, ...days.map(day => day.count)) / 2))
  const labels = days.filter((_, index) => index === 0 || index === Math.floor(days.length / 2) || index === days.length - 1)

  return <section className="panel chart-card activity-card" aria-labelledby="activity-chart-title">
    <header className="chart-heading">
      <h2 id="activity-chart-title"><ChartNoAxesColumnIncreasing size={16} aria-hidden="true" /> Library activity</h2>
      <div className="chart-range" role="group" aria-label="Activity period">
        {ranges.map(period => <button type="button" key={period} aria-pressed={range === period}
          disabled={!days.length} onClick={() => setRange(period)}>{period}d</button>)}
      </div>
    </header>
    <div className="activity-overview">
      <p className="activity-label"><strong>{active ? number.format(total) : '—'}</strong> {total === 1 ? 'rule added' : 'rules added'}</p>
      {active && <a className="activity-selection" href={libraryHref({ created_on: active.date })}
        aria-label={'View rules created on ' + dateLabel(active) + ' UTC'}>
        <time dateTime={active.date}>{dateLabel(active)} UTC</time><b>{number.format(active.count)}</b><ArrowUpRight size={12} aria-hidden="true" />
      </a>}
    </div>
    {active ? <div className="activity-plot">
      <div className="activity-y" aria-hidden="true"><span>{number.format(tick * 2)}</span><span>{number.format(tick)}</span><span>0</span></div>
      <div className="activity-grid" role="group" aria-label="New rules per day, UTC"
        style={{ gridTemplateColumns: 'repeat(' + days.length + ', minmax(0, 1fr))' }}>
        {days.map(day => <button type="button" key={day.date} className="activity-cell"
          aria-label={dateLabel(day) + ': ' + number.format(day.count) + (day.count === 1 ? ' rule added' : ' rules added')}
          aria-pressed={active.date === day.date} onClick={() => setSelected(day.date)}>
          <span aria-hidden="true" className={day.count ? 'activity-bar' : 'activity-zero'}
            style={day.count ? { height: day.count / (tick * 2) * 100 + '%' } : undefined} />
        </button>)}
      </div>
      <div className="activity-dates" aria-hidden="true">
        {labels.map(day => <time key={day.date} dateTime={day.date}>{dateLabel(day)}</time>)}
      </div>
    </div> : <p className="chart-empty" role="status">{loading ? 'Loading activity…' : 'Activity unavailable.'}</p>}
  </section>
}
