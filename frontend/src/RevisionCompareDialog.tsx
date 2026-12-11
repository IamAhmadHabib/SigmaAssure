import { MergeView } from '@codemirror/merge'
import { EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { GitCompareArrows, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { api } from './api'
import type { RuleDetail } from './api'
import { OutcomeBadge } from './Validation'
import { normalizeYaml, yamlPresentation } from './YamlEditor'

type RevisionPair = { before: RuleDetail; after: RuleDetail }

export default function RevisionCompareDialog({ rule, initialBefore, onClose }: {
  rule: RuleDetail
  initialBefore: number
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()
  const [before, setBefore] = useState(String(initialBefore))
  const [after, setAfter] = useState(String(rule.revision.number))
  const [pair, setPair] = useState<RevisionPair>()
  const [problem, setProblem] = useState('')
  const max = rule.revision.number
  const first = Number(before)
  const second = Number(after)
  const comparable = [first, second].every(number => Number.isInteger(number) && number >= 1 && number <= max) && first !== second
  const visible = comparable && pair?.before.revision.number === first && pair.after.revision.number === second ? pair : undefined

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  useEffect(() => {
    setProblem('')
    if (!comparable) return
    const controller = new AbortController()
    void Promise.all([api.revision(rule.id, first, controller.signal), api.revision(rule.id, second, controller.signal)])
      .then(([before, after]) => { if (!controller.signal.aborted) setPair({ before, after }) })
      .catch(error => { if (!controller.signal.aborted) setProblem(error.message) })
    return () => controller.abort()
  }, [rule.id, first, second, comparable])

  return <dialog ref={dialog} aria-labelledby={heading} className="import-dialog comparison-dialog"
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.currentTarget === event.target) onClose() }}>
    <header className="dialog-header">
      <span className="dialog-mark"><GitCompareArrows size={21} /></span>
      <div><h2 id={heading}>Compare revisions</h2><p>{rule.validation.title || rule.filename}</p></div>
      <button className="icon-button close" type="button" aria-label="Close comparison" onClick={onClose}><X size={20} /></button>
    </header>
    <div className="dialog-body">
      <div className="compare-controls">
        <RevisionChoice label="Before revision" value={before} max={max} onChange={setBefore} selected={visible?.before} />
        <RevisionChoice label="After revision" value={after} max={max} onChange={setAfter} selected={visible?.after} />
      </div>
      {!comparable ? <p className="compare-message">Choose two different revision numbers from 1 to {max}.</p>
        : problem ? <p className="alert" role="alert">{problem}</p>
          : !visible ? <p className="compare-message" role="status">Loading revisions…</p>
            : <>
              <div className="compare-legend">
                <span><i className="removed-key" />Removed</span>
                <span><i className="added-key" />Added</span>
              </div>
              <p className="compare-scroll-hint">Scroll sideways to see both revisions.</p>
              <RevisionDiff before={visible.before.yaml} after={visible.after.yaml} />
            </>}
    </div>
  </dialog>
}

function RevisionChoice({ label, value, max, onChange, selected }: {
  label: string
  value: string
  max: number
  onChange: (value: string) => void
  selected?: RuleDetail
}) {
  const validation = selected?.saved_validation ?? selected?.validation
  return <div className="compare-choice">
    <label className="form-field">{label}
      <input type="number" min={1} max={max} step={1} value={value} onChange={event => onChange(event.target.value)} />
    </label>
    {selected && <div className="compare-file">
      <span title={selected.filename}>{selected.filename}</span>
      {validation && <span title={'Validation at save · ' + validation.profile_version}><OutcomeBadge status={validation.status} /></span>}
    </div>}
  </div>
}

export function RevisionDiff({ before, after }: { before: string; after: string }) {
  const mount = useRef<HTMLDivElement>(null)
  const left = normalizeYaml(before)
  const right = normalizeYaml(after)

  useEffect(() => {
    const node = mount.current
    if (!node) return
    function pane(doc: string, label: string) {
      return {
        doc,
        extensions: [
          ...yamlPresentation,
          EditorState.readOnly.of(true),
          EditorView.editable.of(false),
          EditorView.contentAttributes.of({ 'aria-label': label, tabindex: '0' }),
        ],
      }
    }
    const view = new MergeView({ parent: node, a: pane(left, 'Before YAML'), b: pane(right, 'After YAML') })
    return () => view.destroy()
  }, [left, right])

  return <>
    {left === right && <p className="compare-identical">
      {before === after ? 'The YAML source is identical in these revisions.' : 'The YAML differs only in line endings.'}
    </p>}
    <div ref={mount} className="compare-scroll" tabIndex={0} role="region" aria-label="Side-by-side YAML differences" />
  </>
}
