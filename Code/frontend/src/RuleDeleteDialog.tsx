import { LoaderCircle, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { ApiError, api } from './api'
import type { LibraryDeletionSnapshot, RuleSummary } from './api'

export type DeleteTarget = { type: 'selection'; rules: RuleSummary[] } | { type: 'library'; total: number }

export function RuleDeleteDialog({ target, onClose, onDeleted, onConflict }: {
  target: DeleteTarget
  onClose: () => void
  onDeleted: (target: DeleteTarget) => void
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
  const [snapshot, setSnapshot] = useState<LibraryDeletionSnapshot>()
  const library = target.type === 'library'
  const mismatch = library && !!snapshot && snapshot.total !== target.total
  const blocked = pending || conflict || (library && (!snapshot || mismatch))

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    cancel.current?.focus()
    return () => element?.close()
  }, [])

  useEffect(() => {
    if (!library) return
    const request = new AbortController()
    void api.libraryDeletionSnapshot(request.signal).then(result => {
      if (!request.signal.aborted) setSnapshot(result)
    }).catch(error => {
      if (!request.signal.aborted) setProblem(error.message)
    })
    return () => request.abort()
  }, [library])

  useEffect(() => {
    if (conflict || mismatch) cancel.current?.focus()
  }, [conflict, mismatch])

  function cancelDeletion() {
    if (inFlight.current) return
    if (mismatch) onConflict()
    onClose()
  }

  async function remove() {
    if (inFlight.current || blocked) return
    inFlight.current = true
    setPending(true)
    setProblem('')
    try {
      if (target.type === 'selection') await api.deleteRules(target.rules)
      else if (snapshot) await api.deleteLibrary(snapshot.fingerprint)
      onDeleted(target)
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Could not delete the selected rules.')
      if (error instanceof ApiError && error.status === 409) {
        setConflict(true)
        onConflict()
      }
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  const count = library ? target.total : target.rules.length
  const action = library ? 'Delete all ' + count.toLocaleString() + ' rules'
    : count === 1 ? 'Delete rule' : 'Delete ' + count.toLocaleString() + ' rules'
  return <dialog ref={dialog} className="import-dialog delete-dialog" aria-labelledby={heading} aria-describedby={description}
    onCancel={event => { event.preventDefault(); cancelDeletion() }}>
    <header className="dialog-header">
      <span className="dialog-mark"><Trash2 size={19} aria-hidden="true" /></span>
      <h2 id={heading}>{action}?</h2>
    </header>
    <div className="dialog-body">
      <p id={description}>{library ? 'All active rules' : 'Selected rules'} will leave the Library, Starred rules, and search. Existing revision links open read-only history.</p>
      {target.type === 'selection' && <ul className="delete-selection" aria-label="Rules selected for deletion">
        {target.rules.map(rule => <li key={rule.id}>
          <strong>{rule.validation.title || rule.filename}</strong>
          {rule.validation.title && rule.validation.title !== rule.filename && <code>{rule.filename}</code>}
        </li>)}
      </ul>}
      {library && !snapshot && !problem && <p role="status">Checking the active library…</p>}
      {mismatch && <p className="alert" role="alert">The rule count changed. Close this dialog and select the library again.</p>}
      {problem && <p className="alert" role="alert">{problem}</p>}
    </div>
    <footer className="dialog-footer">
      <div>
        <button ref={cancel} type="button" className="button secondary" onClick={cancelDeletion} disabled={pending}>Cancel</button>
        <button type="button" className="button danger" onClick={() => void remove()} disabled={blocked}>
          {pending && <LoaderCircle size={15} className="spin" aria-hidden="true" />}
          {pending ? 'Deleting…' : action}
        </button>
      </div>
    </footer>
  </dialog>
}
