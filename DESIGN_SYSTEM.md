# Cardia interface layout

Use the shared variables in `src/design-tokens.css`, imported by the site header. Keep clinical scales, SVG coordinates, canvas sizes, waveform grids and anatomy overlays independent of interface spacing.

| Element | Rule |
| --- | --- |
| Workspace | Align content with the header gutter, 16 px or 12 px at widths up to 640 px. |
| Spacing | Use `--ui-space-1` through `--ui-space-6` in 4 px steps. Group related controls at 8 px. Separate panels by 12–16 px. |
| Borders | Use `var(--ui-edge)` followed by the local border color. Reserve stronger boundaries for selection and keyboard focus. |
| Corners | Use 8 px for controls and 12 px for panels. Keep status pills and circular indicators distinct. |
| Pathophysiology | Station title 18 px, lesson heading 16 px, introduction 14 px. Keep the figure explanation visible. Put station context in the localized overview. |

Keep controls beside the figure they affect. Preserve focus outlines inside scrollable menus. Allow long labels to wrap. When a navigation strip scrolls, bring the selected item into view. Retain existing fonts, icons, light and dark palettes.

## Audit and verification

The initial review covered 100 tracked stylesheets in src. Repeated inset values, multiple nested borders, stacked introductory panels and large vertical gaps above the figures were the main targets. Shared layout and representative module styles were updated. Individual clinical drawings, all possible interactive states and the standalone home page retain their own styling.

In Chrome at 1280 × 850 with reduced motion, the Turkish Station 07 LV performance figure moved from y=654 to y=418 CSS pixels. Measure the top of the first `.lvf-scenes svg` at scroll position zero. Compare identical viewport, language and menu state.

Run `node scripts/test-pathophysiology-browser.cjs` to check heading sizes and overview disclosure. Run `APP_URL=http://localhost:5197 npm run test:mobile-layout` against a running development server using its actual port. Check both languages after changing text or breakpoints.

## Station layouts

Keep playback and case selection above the first scene. Use a labeled native disclosure for secondary explanations. On narrow screens, let related choices scroll within their own row. Keep the current selection visible when rebuilding the controls. Use the shared rules in `src/pathophysiology/compact-stations.css`.

Run `node scripts/test-station-layout.cjs` for every station's initial view in Turkish and English at 1280 × 800 and 390 × 800. The check allows no page-level horizontal overflow and requires the first large illustration to start by y=700. It measures the top edge only. Check animation playback and alternative topics separately.
