import { BarChart3, ChartPie } from 'lucide-react'
import type { Counts, Outcome, RulePage } from './api'
import { outcomes } from './Validation'

const statuses = ['eligible', 'excluded', 'invalid'] as const
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const number = new Intl.NumberFormat()

function breakdown(counts: Counts) {
  if (!counts.total) return undefined
  let start = 0
  const segments = statuses.map(status => {
    const end = start + (counts[status] / counts.total) * 100
    const segment = `var(--chart-${status}) ${start}% ${end}%`
    start = end
    return segment
  })
  return `conic-gradient(${segments.join(', ')})`
}

export function LibraryOverview({ page, filter, onFilter, failed }: {
  page?: RulePage
  filter: Outcome | 'all'
  onFilter: (filter: Outcome | 'all') => void
  failed: boolean
}) {
  const counts = page?.counts
  const days = page?.activity ?? []
  const peak = Math.max(1, ...days.map(day => day.count))
  const total = days.reduce((sum, day) => sum + day.count, 0)

  return <div className="library-overview" aria-label="Library charts">
    <section className="panel chart-card" aria-labelledby="validation-chart-title">
      <div className="chart-heading">
        <ChartPie size={16} aria-hidden="true" />
        <h2 id="validation-chart-title">Validation breakdown</h2>
      </div>
      <div className="breakdown-body">
        <div className="validation-donut" style={counts ? { background: breakdown(counts) } : undefined} aria-hidden="true">
          <div><strong>{counts ? number.format(counts.total) : '—'}</strong><span>Total rules</span></div>
        </div>
        <ul className="chart-legend">
          {statuses.map(status => <li key={status}>
            <button type="button" aria-pressed={filter === status} disabled={!counts || failed}
              onClick={() => onFilter(filter === status ? 'all' : status)}>
              <span className={'chart-dot ' + status} aria-hidden="true" />
              <span>{outcomes[status]}</span>
              <strong>{counts ? number.format(counts[status]) : '—'}</strong>
            </button>
          </li>)}
        </ul>
      </div>
    </section>
    <section className="panel chart-card" aria-labelledby="activity-chart-title">
      <div className="chart-heading">
        <BarChart3 size={16} aria-hidden="true" />
        <h2 id="activity-chart-title">Library activity</h2>
        <span className="chart-meta">14 days · UTC</span>
      </div>
      <p className="activity-label">
        <strong>{days.length ? number.format(total) : '—'}</strong> new {total === 1 ? 'rule' : 'rules'}
      </p>
      {days.length ? <div className="activity-content">
        <div className="activity-plot" aria-hidden="true">
          <div className="activity-y"><span>{number.format(peak)}</span><span>0</span></div>
          <div className="activity-grid">
            {days.map((day, index) => <div className="activity-cell" key={day.date}
              title={`${shortDate.format(new Date(day.date))} · ${day.count} new ${day.count === 1 ? 'rule' : 'rules'}`}>
              <span className={index === days.length - 1 ? 'activity-bar current' : 'activity-bar'}
                style={{ height: (day.count / peak) * 100 + '%' }} />
            </div>)}
          </div>
          <div className="activity-dates">
            {[days[0], days[Math.floor(days.length / 2)], days[days.length - 1]].map(day =>
              <time key={day.date} dateTime={day.date}>{shortDate.format(new Date(day.date))}</time>)}
          </div>
        </div>
        <dl className="sr-only" aria-label="New rules by day">
          {days.map(day => <div key={day.date}><dt>{shortDate.format(new Date(day.date))}</dt><dd>{day.count}</dd></div>)}
        </dl>
      </div> : <p className="chart-empty">{failed ? 'Activity unavailable' : 'Loading activity…'}</p>}
    </section>
  </div>
}
