import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { yaml } from '@codemirror/lang-yaml'
import { bracketMatching, HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { Annotation, Compartment, EditorState, Transaction } from '@codemirror/state'
import { EditorView, highlightActiveLine, keymap, lineNumbers, placeholder } from '@codemirror/view'
import { tags } from '@lezer/highlight'
import { useEffect, useRef } from 'react'

const externalUpdate = Annotation.define<boolean>()
const yamlColors = HighlightStyle.define([
  { tag: [tags.propertyName, tags.attributeName], color: 'var(--accent-ink)' },
  { tag: [tags.string, tags.special(tags.string)], color: 'var(--code-string)' },
  { tag: [tags.number, tags.bool, tags.null], color: 'var(--code-number)' },
  { tag: [tags.comment, tags.meta], color: 'var(--muted)' },
  { tag: [tags.invalid], color: 'var(--error-ink)', textDecoration: 'underline' },
])
const editorTheme = EditorView.theme({
  '&': { color: 'var(--ink)' },
  '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--accent-ink)' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { backgroundColor: 'var(--editor-selection)' },
  '.cm-matchingBracket': { backgroundColor: 'var(--accent-soft)', outline: '1px solid var(--accent-line)' },
})

export const yamlPresentation = [
  yaml(), lineNumbers(), syntaxHighlighting(yamlColors), EditorView.lineWrapping, editorTheme,
]

export function normalizeYaml(source: string) {
  return source.replace(/\r\n?/g, '\n')
}

function lineEnding(source: string) {
  return source.includes('\r\n') && !/[\r\n]/.test(source.replaceAll('\r\n', '')) ? '\r\n' : '\n'
}

export function YamlEditor({ value, disabled, onChange, labelledBy }: {
  value: string
  disabled: boolean
  onChange?: (source: string) => void
  labelledBy: string
}) {
  const parent = useRef<HTMLDivElement>(null)
  const editor = useRef<EditorView | null>(null)
  const permissions = useRef(new Compartment())
  const initial = useRef({ value, disabled, labelledBy })
  const callback = useRef(onChange)
  const ending = useRef(lineEnding(value))

  useEffect(() => { callback.current = onChange }, [onChange])

  useEffect(() => {
    const node = parent.current
    if (!node) return
    const view = new EditorView({
      parent: node,
      doc: normalizeYaml(initial.current.value),
      extensions: [
        ...yamlPresentation,
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        indentUnit.of('  '),
        highlightActiveLine(),
        bracketMatching(),
        placeholder('title: Your detection rule'),
        EditorView.contentAttributes.of({
          'aria-labelledby': initial.current.labelledBy,
          spellcheck: 'false',
          autocapitalize: 'off',
        }),
        permissions.current.of(editorPermissions(initial.current.disabled)),
        EditorView.updateListener.of(update => {
          if (update.docChanged && !update.transactions.some(transaction => transaction.annotation(externalUpdate))) {
            callback.current?.(update.state.doc.toString().replaceAll('\n', ending.current))
          }
        }),
      ],
    })
    editor.current = view
    return () => { editor.current = null; view.destroy() }
  }, [])

  useEffect(() => {
    const view = editor.current
    if (!view) return
    ending.current = lineEnding(value)
    const next = normalizeYaml(value)
    if (view.state.doc.toString() === next) return
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: next },
      annotations: [externalUpdate.of(true), Transaction.addToHistory.of(false)],
    })
  }, [value])

  useEffect(() => {
    editor.current?.dispatch({
      effects: permissions.current.reconfigure(editorPermissions(disabled)),
    })
  }, [disabled])

  return <div ref={parent} className="yaml-editor" />
}

function editorPermissions(readonly: boolean) {
  return [EditorState.readOnly.of(readonly), EditorView.editable.of(!readonly),
    EditorView.contentAttributes.of(readonly ? { tabindex: '0', 'aria-readonly': 'true' } : {})]
}
