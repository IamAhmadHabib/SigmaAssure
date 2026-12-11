import { FileCode2, FilePlus2, FileUp, LoaderCircle, Pencil, ScanLine, UploadCloud, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import starter from '../../fixtures/rules/lab-inventory-downloads.yml?raw'
import { ApiError, api } from './api'
import type { RuleDetail, Validation } from './api'
import { DraftRuleReview } from './RuleReview'
import { Diagnostics, OutcomeBadge, ValidationStages } from './Validation'
import { YamlEditor } from './YamlEditor'

const MAX_YAML_BYTES = 64 * 1024

export type EditorMode = { kind: 'import' | 'sample' | 'create' } | { kind: 'edit'; rule: RuleDetail }
type Draft = { filename: string; yaml: string }
type Preview = Draft & { validation: Validation }

function initialDraft(mode: EditorMode): Draft {
  if (mode.kind === 'edit') return { filename: mode.rule.filename, yaml: mode.rule.yaml }
  if (mode.kind === 'sample') return { filename: 'lab-inventory-downloads.yml', yaml: starter }
  if (mode.kind === 'import') return { filename: 'pasted-rule.yml', yaml: '' }
  return {
    filename: 'new-rule.yml',
    yaml: [
      "title: ''",
      'id: ' + crypto.randomUUID(),
      'status: experimental',
      'logsource:',
      '  product: windows',
      '  category: process_creation',
      'detection:',
      '  selection:',
      "    Image|endswith: '\\Example.exe'",
      '  condition: selection',
      'level: low',
      '',
    ].join('\n'),
  }
}

export default function RuleEditorDialog({ mode, onClose, onSaved, onConflict }: {
  mode: EditorMode
  onClose: () => void
  onSaved: (rule: RuleDetail, created: boolean) => void
  onConflict: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const requestId = useRef<string | undefined>(undefined)
  const label = useId()
  const heading = useId()
  const [baseline] = useState(() => initialDraft(mode))
  const [draft, setDraft] = useState(baseline)
  const [preview, setPreview] = useState<Preview>()
  const [pending, setPending] = useState<'validate' | 'save' | null>(null)
  const [reading, setReading] = useState(false)
  const [problem, setProblem] = useState('')
  const [dragging, setDragging] = useState(false)

  const importing = mode.kind === 'import' || mode.kind === 'sample'
  const busy = !!pending || reading
  const dirty = draft.filename !== baseline.filename || draft.yaml !== baseline.yaml
  const oversized = new TextEncoder().encode(draft.yaml).length > MAX_YAML_BYTES
  const canValidate = !busy && !oversized && !!draft.yaml.trim()
  const validation = preview?.filename === draft.filename && preview.yaml === draft.yaml ? preview.validation : undefined
  const checksPassed = validation?.yaml_check === 'pass' && validation.sigma_check === 'pass'
  const canSave = canValidate && (importing || (checksPassed && (mode.kind !== 'edit' || dirty)))
  const Mark = importing ? FileUp : mode.kind === 'create' ? FilePlus2 : Pencil
  const headingText = importing ? 'Import a Sigma rule' : mode.kind === 'create' ? 'Create a Sigma rule' : 'Edit Sigma rule'
  const buttonText = importing ? 'Import rule' : mode.kind === 'create' ? 'Save rule' : 'Save revision'
  const description = mode.kind === 'edit'
    ? (mode.rule.validation.title || mode.rule.filename) + ' · Revision ' + mode.rule.revision.number
    : importing ? 'Upload a YAML file or paste the source below.' : 'Write your detection in YAML and validate it before saving.'

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  function updateDraft(next: Draft) {
    setDraft(next)
    setPreview(undefined)
    setProblem('')
    requestId.current = undefined
  }

  async function readFile(file?: File) {
    if (!file || busy) return
    if (!/\.(yml|yaml)$/i.test(file.name)) {
      setProblem('Choose a .yml or .yaml file.')
      return
    }
    if (file.size > MAX_YAML_BYTES) {
      setProblem('Choose a rule no larger than 64 KiB.')
      return
    }
    setReading(true)
    try {
      const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer())
      updateDraft({ filename: file.name, yaml: text })
    } catch {
      setProblem('This file could not be read as UTF-8.')
    } finally {
      setReading(false)
    }
  }

  async function submit(action: 'validate' | 'save') {
    if ((action === 'validate' ? !canValidate : !canSave) || !form.current?.reportValidity()) return
    const snapshot = draft
    setPending(action)
    setProblem('')
    try {
      if (action === 'validate') {
        setPreview({ ...snapshot, validation: await api.validate(snapshot) })
        return
      }
      const result = mode.kind === 'edit'
        ? await api.reviseRule(mode.rule.id, { ...snapshot, base_revision_id: mode.rule.revision.id })
        : importing
          ? await api.importRule(snapshot)
          : await api.createRule({ ...snapshot, request_id: requestId.current ??= crypto.randomUUID() })
      onSaved(result.rule, result.created)
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.validation) setPreview({ ...snapshot, validation: error.validation })
        if (mode.kind === 'edit' && error.status === 409) onConflict()
      }
      setProblem(error instanceof Error ? error.message : 'SigmaAssure could not check this rule.')
    } finally {
      setPending(null)
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit('save')
  }

  const footerText = importing ? 'Imports retain the source and validation result.'
    : !validation ? 'Validate this draft to enable saving.'
      : !checksPassed ? 'Resolve YAML and Sigma errors before saving.'
        : mode.kind === 'edit' && !dirty ? 'Make a change to save a new revision.'
          : validation.status === 'excluded' ? 'This rule will be saved as Outside profile.'
            : 'YAML and Sigma checks passed.'

  return <dialog ref={dialog} className={'import-dialog' + (importing ? '' : ' author-dialog')} aria-labelledby={heading}
    onCancel={event => { event.preventDefault(); if (!busy && !dirty) onClose() }}
    onClick={event => { if (event.target === event.currentTarget && !busy && !dirty) onClose() }}>
    <form ref={form} onSubmit={onSubmit}>
      <header className="dialog-header">
        <span className="dialog-mark"><Mark size={20} /></span>
        <div><h2 id={heading}>{headingText}</h2><p>{description}</p></div>
        <button className="icon-button close" type="button" aria-label={importing ? 'Close import' : 'Close editor'}
          onClick={onClose} disabled={busy}><X size={20} /></button>
      </header>
      <div className="dialog-body">
        {importing && <>
          <input type="file" accept=".yaml,.yml" aria-label="Sigma YAML file" className="sr-only" tabIndex={-1}
            ref={input} onChange={event => { void readFile(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
          <button type="button" className={'dropzone' + (dragging ? ' dragging' : '')} disabled={busy}
            onClick={() => input.current?.click()}
            onDragOver={event => { event.preventDefault(); if (!busy) setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={event => { event.preventDefault(); setDragging(false); void readFile(event.dataTransfer.files[0]) }}>
            <UploadCloud size={21} />
            <span><strong>Choose a file</strong> or drop it here</span>
            <small>One .yml or .yaml up to 64 KiB</small>
          </button>
        </>}
        <div className={importing ? 'draft-columns import-columns' : 'draft-columns'}>
          <div className="draft-fields">
            <label className="form-field">Filename
              <input autoComplete="off" value={draft.filename} onChange={event => updateDraft({ ...draft, filename: event.target.value })}
                maxLength={180} required disabled={busy} />
            </label>
            <div className="form-field">
              <span className="editor-label" id={label}><FileCode2 size={14} /> YAML source</span>
              <YamlEditor labelledBy={label} value={draft.yaml} disabled={busy} onChange={yaml => updateDraft({ ...draft, yaml })} />
            </div>
          </div>
          {(!importing || validation) && <div className="validation-preview">
            <div className="validation-top"><strong>{validation ? 'Validation result' : 'Validation'}</strong>
              {validation && <OutcomeBadge status={validation.status} />}
            </div>
            <ValidationStages result={validation} />
            {validation && <div role="status"><Diagnostics result={validation} /></div>}
            {validation?.review && <DraftRuleReview review={validation.review} />}
          </div>}
        </div>
        {(problem || oversized) && <div className="alert" role="alert">{problem || 'Use YAML no larger than 64 KiB.'}</div>}
      </div>
      <footer className="dialog-footer">
        <span role="status">{footerText}</span>
        <div>
          <button type="button" className="button secondary" disabled={!canValidate} onClick={() => void submit('validate')}>
            {pending === 'validate' ? <LoaderCircle size={15} className="spin"/> : <ScanLine size={15}/>} Validate
          </button>
          <button type="submit" className="button primary" disabled={!canSave}>
            {pending === 'save' ? <LoaderCircle size={15} className="spin"/> : <Mark size={15}/>} {buttonText}
          </button>
        </div>
      </footer>
    </form>
  </dialog>
}
