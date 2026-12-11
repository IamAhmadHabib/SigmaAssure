# SigmaAssure design system

The workspace pairs cool light surfaces and charcoal dark surfaces with a cobalt accent. Compact controls and understated navigation take cues from [Linear’s refresh](https://linear.app/now/behind-the-latest-design-refresh).

## Palette and layout

Light uses canvas #f7f9fd, sidebar #edf2fa and white panels. Dark uses canvas #111114, sidebar #090909 and panel #18181c. Primary actions use white text on #2854d1 in Light and #365fc9 in Dark. Profile-ready coverage, selected activity, focus and YAML additions use blues tuned for each theme. The active navigation row uses a neutral fill and stronger text. Muted red identifies errors and removed lines, with status labels and icons to distinguish outcomes. Use Inter for the interface and monospace for YAML, IDs and evidence fingerprints.

The header switches between themes. Light is the starting theme when a browser has no valid saved choice. Apply the browser's saved preference before rendering the workspace. Use shared theme tokens across native inputs, charts, dialogs, YAML syntax and revision diffs.

A slim rail leads to Overview, Rule Library, Rule Studio and saved views. Overview holds source-backed metrics, 7- and 14-day activity, validation coverage and recently updated rules. The Library uses compact filters and a dense rule table. The Studio gives YAML, validation, conditions and history the primary space, with a secondary properties panel. Narrow screens move navigation to the top and stack content. Visible focus, keyboard controls and text chart labels are part of the interaction design.

In Studio validation, show field coverage as a labeled count and progress bar. Pair each field with its selector and XML path or an explicit unresolved status. Show ATT&CK tag labels and states alongside the catalog release. In the editor, keep those details behind a keyboard-accessible disclosure with an advisory count when there are findings.

Fill selected stars yellow in both themes and expose their pressed state. Show the Delete action beside Export when Library rows are checked. The confirmation identifies each selected rule, displays its filename when it differs from the title and focuses Cancel first.

Keep the folder importer in the Library. Use a labeled progress bar, four compact outcome filters with counts and a paged result list. Keep diagnostics collapsed until opened, and put Download report in the footer. Rows show their saved-source link and relative path. Stack the folder picker and the reported-commit field on narrow screens.

Keep the processed count, percentage and progress bar at the top of the import dialog throughout the run. Use Overview for metrics and navigation. Give Studio a searchable and paginated rule picker. Put a remove icon beside each custom saved view. In the unfiltered Library, extend a page selection to all active rules and reuse the same Delete control for either selection size. The confirmation displays the scope and focuses Cancel.
