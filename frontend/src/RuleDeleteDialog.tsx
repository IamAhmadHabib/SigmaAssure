import { LoaderCircle, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { ApiError, api } from './api'
import type { RuleSummary } from './api'

export function RuleDeleteDialog({ rules, onClose, onDeleted, onConflict }: {
  rules: RuleSummary[]
  onClose: () => void
  onDeleted: (ids: string[]) => void
  onConflict: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const inFlight = useRef(false)
  const heading = useId()
  const description = useId()
  const [pending, setPending] = useState(false)
  const [conflict, setConflict] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    cancel.current?.focus()
    return () => element?.close()
  }, [])

  useEffect(() => {
    if (conflict) cancel.current?.focus()
  }, [conflict])

  async function remove() {
    if (inFlight.current || conflict) return
    inFlight.current = true
    setPending(true)
    setProblem('')
    try {
      await api.deleteRules(rules)
      onDeleted(rules.map(rule => rule.id))
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Could not delete this rule.')
      if (error instanceof ApiError && error.status === 409) {
        setConflict(true)
        onConflict()
      }
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  const singular = rules.length === 1
  const action = singular ? 'Delete rule' : 'Delete ' + rules.length + ' rules'
  return <dialog ref={dialog} className="import-dialog delete-dialog" aria-labelledby={heading} aria-describedby={description}
    onCancel={event => { event.preventDefault(); if (!inFlight.current) onClose() }}>
    <header className="dialog-header">
      <span className="dialog-mark"><Trash2 size={19} aria-hidden="true" /></span>
      <h2 id={heading}>{action}?</h2>
    </header>
    <div className="dialog-body">
      <p id={description}>Selected rules will leave the Library, Starred rules, and search. Existing revision links open read-only history.</p>
      <ul className="delete-selection" aria-label="Rules selected for deletion">
        {rules.map(rule => <li key={rule.id}>
          <strong>{rule.validation.title || rule.filename}</strong>
          {rule.validation.title && rule.validation.title !== rule.filename && <code>{rule.filename}</code>}
        </li>)}
      </ul>
      {problem && <p className="alert" role="alert">{problem}</p>}
    </div>
    <footer className="dialog-footer">
      <div>
        <button ref={cancel} type="button" className="button secondary" onClick={onClose} disabled={pending}>Cancel</button>
        <button type="button" className="button danger" onClick={() => void remove()} disabled={pending || conflict}>
          {pending && <LoaderCircle size={15} className="spin" aria-hidden="true" />}
          {pending ? 'Deleting…' : action}
        </button>
      </div>
    </footer>
  </dialog>
}
