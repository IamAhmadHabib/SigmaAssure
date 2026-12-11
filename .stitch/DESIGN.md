# SigmaAssure design system

Use [Linear's design refresh](https://linear.app/now/behind-the-latest-design-refresh) to study navigation hierarchy and compact controls. The original [Attio design reference](../design/references/attio/DESIGN.md) informed the typography and surfaces. SigmaAssure uses its own indigo–slate identity, design tokens, workspace layout and product language.

## Type and color

Use bundled Inter Variable with restrained negative title tracking and monospace for YAML, fingerprints and event identifiers. The canvas is #f8f9fc, panels are #ffffff and primary text is #171925. Borders use #e5e7f0 and the primary action uses #5140ba with white text. Soft indigo highlights identify active navigation and selected rows. Green, amber and red appear with text labels for meaningful states.

## Layout and behavior

Use a slim workspace rail, compact header, two library charts and a dense table with counts in the filter bar. The table fills the workspace until the user opens an inspector. Show current validation composition and 14 UTC days of new library rules. Provide labeled quantities and equivalent text for chart data. On narrow screens, move navigation to the top and stack charts and details. Preserve visible focus states.

Use an enclosed, keyboard-accessible import dialog. Move the filesystem input behind a labeled upload/drop zone and put filename, YAML and validation evidence on the same surface. Preserve source text and the three independent checks in the React flow.

## Editor and revision comparison

Use a wide Studio dialog with the YAML editor on the left and the three validation checks on the right. Keep Validate and Save visible in the sticky footer. The narrow layout stacks the editor and validation. A revision comparison uses read-only, aligned YAML panes with line numbers, labeled addition/removal colors and visible revision selectors. Horizontal scrolling stays contained within the comparison surface.

Use [Panther's replay workflow](https://docs.panther.com/detections/testing/data-replay) as a reference for showing inputs, run summaries and case evidence. Keep the selected revision, synthetic case-set label and profile result visible above the replay. Show real change counts as stacked bars, expected and observed values in the case table, and field checks next to the inspected event.
