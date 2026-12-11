# SigmaAssure design system

The workspace follows the team’s December 11 Light and Dark references for Overview, Library, Studio and revision comparison. Use restrained surfaces, compact controls and a cobalt accent. See [the frontend architecture](<../Project-Knowledge-Base/03 - Architecture/Frontend Architecture.md>).

## Palette and layout

| Surface | Light | Dark |
| --- | --- | --- |
| Canvas | `#f6f7f9` | `#101114` |
| Navigation | `#fbfcfe` | `#0c0d0f` |
| Panel and raised surface | `#ffffff` and `#f4f6f9` | `#18191d` and `#202126` |
| Panel border | `#d9dfe8` | `#373a44` |
| Primary action | `#2859dd` | `#315cd8` |

Use Inter for the interface and monospace for YAML, identifiers and hashes. Cobalt marks primary actions, coverage and the activity line. Green marks ready checks and additions, amber marks exclusions, and red marks errors and removals. Use labels with semantic colors. Use the accent fill for the current Light navigation item and raised graphite with a cobalt edge in Dark.

The header exposes segmented Light and Dark controls. Light is the initial theme. Apply the current browser's saved choice before rendering. Use shared theme tokens across native inputs, charts, dialogs, YAML syntax and revision diffs.

A slim rail leads to Overview, Rule Library, Rule Studio and saved views. Overview shows actionable totals, daily bars and a cumulative line for 7, 14 or 30 days, a validation donut, severity distribution and recently updated rules. Use amounts from the saved library and label the date range in UTC.

The Library uses compact search and metadata filters, color-coded validation and severity, ATT&CK pills and numbered pages. Keep the sorting and selection controls close to their table. In a saved rule, give YAML the main pane and Properties the right column. Use the Windows logo with the text label Windows for that platform. Use the dedicated Conditions tab for the branching tree and let selector nodes open the matching fields. Show validation stages, Sysmon mapping and ATT&CK findings in the dedicated Validation tab.

Put immutable revisions side by side with line numbers, insertion and removal colors and an `Only changed lines` switch. Show a changed severity when detected. Stack content and move navigation to the top on narrow screens. Keep controls keyboard accessible and preserve visible focus.

Fill selected stars yellow in both themes and expose their pressed state. Show the Delete action beside Export when Library rows are checked. The confirmation identifies each selected rule, displays its filename when it differs from the title and focuses Cancel first.

Keep the folder importer in the Library. Use a labeled progress bar, four compact outcome filters with counts and a paged result list. Keep diagnostics collapsed until opened, and put Download report in the footer. Rows show their saved-source link and relative path. Stack the folder picker and the reported-commit field on narrow screens.

Keep the processed count, percentage and progress bar at the top of the import dialog throughout the run. Use Overview for metrics and navigation. Give Studio a searchable and paginated rule picker. Put a remove icon beside each custom saved view. In the unfiltered Library, extend a page selection to all active rules and reuse the same Delete control for either selection size. The confirmation displays the scope and focuses Cancel.
