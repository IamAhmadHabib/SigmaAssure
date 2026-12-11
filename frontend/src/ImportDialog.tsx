import { FileCode2, FileUp, LoaderCircle, ScanLine, UploadCloud, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import starter from '../../fixtures/rules/lab-inventory-downloads.yml?raw'
import { api } from './api'
import type { RuleDetail, Validation } from './api'
import { Diagnostics, OutcomeBadge, ValidationStages } from './Validation'

export function ImportDialog({ sample, onClose, onImported }: {
  sample: boolean
  onClose: () => void
  onImported: (rule: RuleDetail, created: boolean) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [filename, setFilename] = useState(sample ? 'lab-inventory-downloads.yml' : 'pasted-rule.yml')
  const [source, setSource] = useState(sample ? starter : '')
  const [validation, setValidation] = useState<Validation>()
  const [mode, setMode] = useState<'validate' | 'import' | null>(null)
  const [problem, setProblem] = useState('')
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  function resetResults() {
    setValidation(undefined)
    setProblem('')
  }

  async function readFile(file?: File) {
    if (!file || mode) return
    if (!/\.(yml|yaml)$/i.test(file.name)) {
      setProblem('Choose a .yml or .yaml file.')
      return
    }
    if (file.size > 64 * 1024) {
      setProblem('Choose a rule no larger than 64 KiB.')
      return
    }
    try {
      const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer())
      setFilename(file.name)
      setSource(text)
      resetResults()
    } catch {
      setProblem('This file could not be read as UTF-8.')
    }
  }

  async function submit(action: 'validate' | 'import') {
    if (mode || !source.trim()) return
    setMode(action)
    setProblem('')
    try {
      const payload = { filename, yaml: source }
      if (action === 'validate') {
        setValidation(await api.validate(payload))
      } else {
        const answer = await api.importRule(payload)
        onImported(answer.rule, answer.created)
      }
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Something went wrong while reading the rule.')
    } finally {
      setMode(null)
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit('import')
  }

  return <dialog ref={dialog} className="import-dialog" aria-labelledby="import-title"
    onCancel={event => { event.preventDefault(); if (!mode) onClose() }}
    onClick={event => { if (event.target === event.currentTarget && !mode) onClose() }}>
    <form onSubmit={onSubmit}>
      <header className="dialog-header">
        <span className="dialog-mark"><FileUp size={20}/></span>
        <div><h2 id="import-title">Import a Sigma rule</h2><p>Upload a YAML file or paste the source below.</p></div>
        <button className="icon-button close" type="button" aria-label="Close import" onClick={onClose} disabled={!!mode}><X size={20} /></button>
      </header>
      <div className="dialog-body">
        <input type="file" accept=".yaml,.yml" aria-label="Sigma YAML file" className="sr-only" tabIndex={-1}
          ref={input} onChange={event => { void readFile(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
        <button type="button" className={'dropzone' + (dragging ? ' dragging' : '')} disabled={!!mode}
          onClick={() => input.current?.click()}
          onDragOver={event => { event.preventDefault(); if (!mode) setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={event => { event.preventDefault(); setDragging(false); void readFile(event.dataTransfer.files[0]) }}>
          <UploadCloud size={21} />
          <span><strong>Choose a file</strong> or drop it here</span>
          <small>One .yml or .yaml up to 64 KiB</small>
        </button>
        <label className="form-field">Filename
          <input autoComplete="off" value={filename} onChange={event => { setFilename(event.target.value); resetResults() }}
            maxLength={180} required disabled={!!mode} />
        </label>
        <label className="form-field"><span className="editor-label"><FileCode2 size={14} /> YAML source</span>
          <textarea value={source} rows={8} spellCheck={false} autoCapitalize="off" maxLength={65536} disabled={!!mode}
            onChange={event => { setSource(event.target.value); resetResults() }} placeholder="title: Your detection rule" />
        </label>
        {problem && <div className="alert" role="alert">{problem}</div>}
        {validation && <div className="validation-preview" role="status">
          <div className="validation-top"><strong>Validation result</strong><OutcomeBadge status={validation.status}/></div>
          <ValidationStages result={validation} />
          <Diagnostics result={validation} />
        </div>}
      </div>
      <footer className="dialog-footer">
        <span>Imports retain the source and the validation result.</span>
        <div>
          <button type="button" className="button secondary" disabled={!!mode || !source.trim()}
            onClick={() => void submit('validate')}>
            {mode === 'validate' ? <LoaderCircle size={15} className="spin"/> : <ScanLine size={15}/>} Validate
          </button>
          <button type="submit" className="button primary" disabled={!!mode || !source.trim()}>
            {mode === 'import' ? <LoaderCircle size={15} className="spin"/> : <FileUp size={15}/>} Import rule
          </button>
        </div>
      </footer>
    </form>
  </dialog>
}
