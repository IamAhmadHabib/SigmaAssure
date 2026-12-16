import { ArrowRight, ArrowUpRight, CircleAlert, FileCheck2, FileText, Flame } from 'lucide-react'
import { useState } from 'react'
import type { ActivityDay, Counts, RuleLevel, RuleSummary } from './api'
import { outcomes } from './Validation'
import { libraryHref } from './workspace'
import { RuleTable } from './RuleLibrary'
import { useLibraryPage } from './useLibraryPage'

const noFilters = {}
const statuses = ['eligible', 'excluded', 'invalid'] as const
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const number = new Intl.NumberFormat()
const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 2 })
const ranges = [7, 14, 30] as const
const severityOrder = ['critical', 'high', 'medium', 'low', 'informational'] as const

function dateLabel(day: ActivityDay) {
  return shortDate.format(new Date(day.date))
}

function coverageLabel(counts: Counts) {
  const coverage = counts.eligible / counts.total
  return percent.format(coverage > 0 && coverage < 1 ? Math.min(.9999, Math.max(.0001, coverage)) : coverage)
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

export function Dashboard({ refresh, onStar, pendingStars, starOverrides }: {
  refresh: number
  onStar: (rule: RuleSummary) => void
  pendingStars: ReadonlySet<string>
  starOverrides: ReadonlyMap<string, boolean>
}) {
  const [retry, setRetry] = useState(0)
  const { page, lastPage, problem, loading } = useLibraryPage(noFilters, 5, 0, refresh + retry, 30)
  const visible = page ?? lastPage
  const counts = visible?.counts
  const attention = counts ? counts.invalid + counts.excluded : undefined
  const high = visible?.severities ? visible.severities.high + visible.severities.critical : undefined
  const recent = visible?.activity.slice(-14) ?? []

  return <div className="page overview-page">
    <section className="page-title">
      <div><h1>Overview</h1><p>Track your Sigma rule library and recent activity.</p></div>
    </section>
    {problem ? <div className="panel empty-block overview-error"><p role="alert">{problem}</p>
      <button className="button secondary" type="button" onClick={() => setRetry(value => value + 1)}>Retry</button>
    </div> : <>
      <section className="stats" aria-label="Rule totals" aria-busy={loading}>
        <Metric label="Saved rules" value={counts?.total} detail="Active library rules" icon={FileText} href="#library"
          tone="saved" series={recent.map(day => day.count)} />
        <Metric label="Profile ready" value={counts?.eligible} detail="Passed all three checks" icon={FileCheck2}
          href={libraryHref({ status: 'eligible' })} tone="ready" series={recent.map(day => day.eligible ?? 0)}
          ratio={counts?.total ? coverageLabel(counts) : undefined} />
        <Metric label="Needs attention" value={attention} detail="Outside profile or invalid" icon={CircleAlert}
          href={libraryHref({ needs_attention: true })} tone="attention" series={recent.map(day => day.needs_attention ?? 0)} />
        <Metric label="High / Critical" value={high} detail="High and critical severity" icon={Flame}
          href={libraryHref({ high_severity: true })} tone="high" series={recent.map(day => day.high_severity ?? 0)} />
      </section>
      <div className="dashboard-grid">
        <ActivityChart activity={visible?.activity} loading={loading} />
        <CoverageChart counts={counts} severities={visible?.severities} />
      </div>
      <section className="panel recent-panel" aria-labelledby="recent-rules">
        <header className="section-head"><div className="section-title"><h2 id="recent-rules">Recent rules</h2>
          {counts && <span>{number.format(visible?.items.length ?? 0)} of {number.format(counts.total)}</span>}</div>
          <a className="button ghost small-button" href="#library">View library <ArrowRight size={14} aria-hidden="true" /></a>
        </header>
        {visible?.items.length ? <RuleTable records={visible.items} onStar={onStar} pendingStars={pendingStars} starOverrides={starOverrides} />
          : <div className="empty-block"><p>{loading ? 'Loading rules…' : 'Your saved rules will appear here.'}</p></div>}
      </section>
    </>}
  </div>
}

function Metric({ label, value, detail, icon: Icon, href, tone, series, ratio }: {
  label: string; value?: number; detail: string; icon: typeof FileText; href: string
  tone: string; series: number[]; ratio?: string
}) {
  return <a className={'panel metric ' + tone} href={href}>
    <span className="metric-label"><Icon size={16} aria-hidden="true" />{label}</span>
    <div className="metric-value"><strong>{value === undefined ? '—' : number.format(value)}</strong>{ratio && <span>{ratio}</span>}</div>
    <div className="metric-bottom"><span className="metric-detail">{detail}</span>
      <div className="metric-spark"><CumulativePlot values={series} /></div>
    </div>
    <ArrowUpRight className="metric-link" size={15} aria-hidden="true" />
  </a>
}

function CoverageChart({ counts, severities }: { counts?: Counts; severities?: Record<RuleLevel, number> }) {
  const severityTotal = severityOrder.reduce((sum, level) => sum + (severities?.[level] ?? 0), 0)
  return <section className="panel chart-card coverage-card" aria-labelledby="validation-chart-title">
    <header className="chart-heading"><h2 id="validation-chart-title">Validation &amp; severity</h2></header>
    <div className="breakdown-body">
      <div className="validation-donut" style={counts ? { background: breakdown(counts) } : undefined}>
        <div><strong>{counts?.total ? coverageLabel(counts) : '—'}</strong><span>Profile ready</span></div>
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
    <div className="severity-distribution">
      <div className="severity-bar" aria-hidden="true">
        {severityTotal > 0 && severityOrder.map(level => <span key={level} className={'severity-' + level}
          style={{ flexGrow: severities?.[level] ?? 0 }} />)}
      </div>
      <ul aria-label="Rules by severity">
        {severityOrder.map(level => <li key={level}>
          <a href={libraryHref({ level })}><i className={'chart-dot severity-' + level} aria-hidden="true" />
            <span>{level}</span> <b>{severities ? number.format(severities[level]) : '—'}</b>
          </a>
        </li>)}
      </ul>
    </div>
  </section>
}

function CumulativePlot({ values, ceiling, selected }: { values: number[]; ceiling?: number; selected?: number }) {
  const total = values.reduce((sum, value) => sum + value, 0)
  if (!total) return null
  const scale = ceiling ?? total
  let sum = 0
  const points = values.map((value, index) => {
    sum += value
    return [(index + .5) * 100 / values.length, Math.min(99, Math.max(1, 100 - sum / scale * 100))]
  })
  const polygon = (coordinates: number[][]) => 'polygon(' + coordinates.map(([x, y]) => x + '% ' + y + '%').join(', ') + ')'
  const line = [...points.map(([x, y]) => [x, y - 1]), ...points.slice().reverse().map(([x, y]) => [x, y + 1])]
  const point = selected === undefined ? undefined : points[selected]
  return <div className="cumulative-plot" aria-hidden="true">
    <div className="cumulative-fill" style={{ clipPath: polygon([[points[0][0], 100], ...points, [points.at(-1)![0], 100]]) }} />
    <div className="cumulative-line" style={{ clipPath: polygon(line) }} />
    {point && <i className="cumulative-marker" style={{ left: point[0] + '%', top: point[1] + '%' }} />}
  </div>
}

function ActivityChart({ activity, loading }: { activity?: ActivityDay[]; loading: boolean }) {
  const [range, setRange] = useState<(typeof ranges)[number]>(14)
  const [selected, setSelected] = useState<string>()
  const days = activity?.slice(-range) ?? []
  const active = days.find(day => day.date === selected) ?? days.at(-1)
  const total = days.reduce((sum, day) => sum + day.count, 0)
  const tick = Math.max(1, Math.ceil(total / 2))
  const labels = days.filter((_, index) => index === 0 || index === Math.floor(days.length / 2) || index === days.length - 1)

  return <section className="panel chart-card activity-card" aria-labelledby="activity-chart-title">
    <header className="chart-heading">
      <h2 id="activity-chart-title">Library activity</h2>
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
        <CumulativePlot values={days.map(day => day.count)} ceiling={tick * 2} selected={days.indexOf(active)} />
      </div>
      <div className="activity-dates" aria-hidden="true">
        {labels.map(day => <time key={day.date} dateTime={day.date}>{dateLabel(day)}</time>)}
      </div>
    </div> : <p className="chart-empty" role="status">{loading ? 'Loading activity…' : 'Activity unavailable.'}</p>}
    {active && <div className="activity-key"><span><i className="daily-key" /> Daily additions</span>
      <span><i className="cumulative-key" /> Period total</span></div>}
  </section>
}
