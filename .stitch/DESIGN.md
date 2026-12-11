# SigmaAssure design system

Use the Attio design reference as a study in close tracking, clear Inter typography, layered white surfaces and border-driven controls. The source is vendored in [design/references/attio/DESIGN.md](../design/references/attio/DESIGN.md) with its MIT license. SigmaAssure uses its own indigo–slate identity, design tokens, workspace layout and product language.

## Type and color

Use bundled Inter Variable with restrained negative title tracking and monospace for YAML, fingerprints and event identifiers. The canvas is #f8f9fc, raised panels are #ffffff and primary text is #15192c. Borders use #e4e7ef and the primary action uses #4e3cca with white text. Soft indigo highlights identify the working area and selected rows. Green, amber and red appear in labeled validation states.

## Layout and behavior

Use a slim workspace rail, breadcrumb toolbar, spacious rule title block, compact status summary and a table next to a contextual validation panel. The table is the main surface. Use modest corner radii, restrained shadows and readable text labels. On narrow screens, move the rail into a compact top navigation and stack the table and inspection content. Preserve visible focus states and indicate validation outcomes with both text and icons.

Use an enclosed, keyboard-accessible import dialog. Move the filesystem input behind a labeled upload/drop zone and put filename, YAML and validation evidence on the same surface. Preserve source text and the three independent checks in the React flow.

## Editor and revision comparison

Use a wide Studio dialog with the YAML editor on the left and the three validation checks on the right. Keep Validate and Save visible in the sticky footer. The narrow layout stacks the editor and validation. A revision comparison uses read-only, aligned YAML panes with line numbers, labeled addition/removal colors and visible revision selectors. Horizontal scrolling stays contained within the comparison surface.
