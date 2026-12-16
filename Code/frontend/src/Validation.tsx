import { Check, CircleAlert, CircleSlash, CodeXml, Fingerprint, ScanLine, ShieldCheck } from 'lucide-react'
import type { Check as CheckState, Outcome, Validation } from './api'

export const outcomes: Record<Outcome, string> = {
  eligible: 'Profile ready',
  excluded: 'Outside profile',
  invalid: 'Invalid',
}

export function OutcomeBadge({ status, label = outcomes[status] }: { status: Outcome; label?: string }) {
  const Icon = status === 'eligible' ? Check : status === 'excluded' ? CircleSlash : CircleAlert
  return <span className={'outcome outcome-' + status}><Icon size={12} aria-hidden="true" />{label}</span>
}

export function SeverityBadge({ level }: { level?: string | null }) {
  return level ? <span className={'severity ' + level}>{level}</span> : <span className="muted">—</span>
}

const stages = [
  { key: 'yaml_check', label: 'YAML syntax', icon: CodeXml, detail: 'A single, well-formed YAML document' },
  { key: 'sigma_check', label: 'Sigma structure', icon: Fingerprint, detail: 'Rule metadata and detection condition' },
  { key: 'profile_check', label: 'Profile eligibility', icon: ScanLine, detail: 'Windows process creation' },
] as const

const checks: Record<CheckState, { label: string; icon: typeof Check }> = {
  pass: { label: 'Passed', icon: Check },
  fail: { label: 'Failed', icon: CircleAlert },
  unsupported: { label: 'Outside scope', icon: CircleSlash },
  not_run: { label: 'Not run', icon: CircleSlash },
}

export function ValidationStages({ result }: { result?: Validation }) {
  return <ol className="stages">
    {stages.map(({ key, label, detail, icon: Icon }) => {
      const state = result?.[key]
      const stateInfo = state ? checks[state] : null
      return <li key={key}>
        <span className="stage-icon"><Icon size={16} /></span>
        <span className="stage-copy"><strong>{label}</strong><small>{detail}</small></span>
        {state && stateInfo && <span className={'stage-state ' + state}>
          <stateInfo.icon size={13} /> {stateInfo.label}
        </span>}
      </li>
    })}
  </ol>
}

export function Diagnostics({ result }: { result: Validation }) {
  if (!result.diagnostics.length) {
    return <div className="diagnostic-ok"><ShieldCheck size={17} /> Ready for profile-based analysis.</div>
  }
  return <ul className="diagnostics">
    {result.diagnostics.map((entry, index) => <li key={entry.code + index}>
      <CircleAlert size={15} aria-hidden="true" />
      <span>{entry.line && <b>Line {entry.line} · </b>}{entry.message}</span>
    </li>)}
  </ul>
}
