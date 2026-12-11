import { ArrowUpRight, FileCode2, Search, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { RuleQuery, RuleSummary } from './api'
import { useLibraryPage } from './useLibraryPage'

export type CommandItem = { label: string; detail?: string; icon: LucideIcon; action: () => void }

export function CommandPalette({ items, onOpenRule, onClose }: {
  items: CommandItem[]
  onOpenRule: (rule: RuleSummary) => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const listbox = useId()
  const title = useId()
  const [query, setQuery] = useState<RuleQuery>({})
  const [active, setActive] = useState(0)
  const { page, loading, problem } = useLibraryPage(query, 6, 0, 0)
  const needle = query.q?.trim().toLowerCase() ?? ''
  const commands = items.filter(item => item.label.toLowerCase().includes(needle)).slice(0, 7)
  const rules = page?.items ?? []
  const options: CommandItem[] = [...commands, ...rules.map(rule => ({
    label: rule.validation.title || rule.filename, detail: rule.filename, icon: FileCode2, action: () => onOpenRule(rule),
  }))]
  const chosen = Math.min(active, options.length - 1)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  useEffect(() => {
    if (chosen >= 0) document.getElementById(listbox + '-' + chosen)?.scrollIntoView({ block: 'nearest' })
  }, [chosen, listbox])

  function open(item: CommandItem) {
    onClose()
    item.action()
  }

  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    if (!options.length) return
    if (event.key === 'Enter') {
      event.preventDefault()
      open(options[chosen])
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const change = event.key === 'ArrowDown' ? 1 : -1
      setActive((chosen + change + options.length) % options.length)
    }
  }

  return <dialog className="command-dialog" ref={dialog} aria-labelledby={title}
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <h2 className="sr-only" id={title}>Workspace commands</h2>
    <div className="command-input"><Search size={20} aria-hidden="true" />
      <input aria-label="Search workspace" role="combobox" aria-controls={listbox} aria-autocomplete="list"
        aria-expanded="true" aria-activedescendant={chosen >= 0 ? listbox + '-' + chosen : undefined}
        autoFocus placeholder="Find a rule or run a command…" maxLength={180} value={query.q ?? ''}
        onChange={event => { setQuery({ q: event.target.value }); setActive(0) }} onKeyDown={navigate} />
      <button type="button" className="icon-button" onClick={onClose} aria-label="Close commands"><X size={17} /></button>
    </div>
    <ul className="command-options" role="listbox" aria-label="Workspace results" id={listbox}>
      {options.map((item, index) => <li key={index} role="option" aria-selected={index === chosen} id={listbox + '-' + index}>
        <button type="button" tabIndex={-1} onClick={() => open(item)} onMouseEnter={() => setActive(index)}>
          <item.icon size={17} aria-hidden="true" /><span>{item.label}{item.detail && <small>{item.detail}</small>}</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </button>
      </li>)}
    </ul>
    {!options.length && <p className="command-empty" role="status">{loading ? 'Searching…' : problem ?? 'No matching rules or commands.'}</p>}
    <footer className="command-footer"><span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span><span><kbd>Enter</kbd> Open</span></footer>
  </dialog>
}
