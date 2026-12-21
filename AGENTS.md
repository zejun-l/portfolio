# Portfolio case studies

Apply these instructions to every new case study.

## Before editing

Read the Pages CMS section of README.md, .pages.yml, cms/config-base.json,
scripts/build-data.mjs, scripts/render-cms.mjs, cms/templates/new-case-study.html.txt
and the relevant site scripts and styles. Review cms/case-studies/community-radio.json,
its templates and rendered page for writing, typography, spacing, navigation and
responsive behavior. Its numbered fields and custom layouts belong to that project.

Use the supplied brief, designs, images and research. Ask for missing essentials
before creating a public entry. Never publish placeholders or invent findings,
metrics, responsibilities, dates, status or outcomes. Check the build's default
Completed status against the brief. Write concise, scannable copy that connects
the problem, the author's contributions, evidence, design decisions and supported
outcomes. Choose the order and emphasis that best explain this project.

## One editable source

- Create cms/new-case-studies/<slug>.json with a unique, stable lowercase
  hyphenated filename. Use the shared Create case studies collection. The build
  generates the project card, search data and projects/<slug>/ page. Do not
  duplicate the entry in data.json, hand-edit generated files, register a custom
  layout or add per-project CMS configuration.
- Follow the collection schema for title, description, cover, coverAlt, tags
  and project metadata. Store images under the configured media path. Keep all
  project titles, labels, headings, prose, images, alt text, captions and link
  text and destinations in CMS fields. Never embed project copy in HTML or JS.
- Use a sections array with _block set to "section" on each item. Give each
  section a descriptive name that works as both its heading and collapsed
  preview. Use sectionLabel when helpful, body for rich text and blocks for
  independently movable content. Use the existing _block types and field names.
  Write meaningful gallery alt text for image previews. Check collapsed entries
  for clarity and preserve add, edit, remove and reorder controls.
- Reuse the shared template, styles and navigation. If a capability is missing,
  extend the shared schema and renderer together, preserve existing layouts and
  regenerate .pages.yml with node scripts/sync-cms-config.mjs.

## Verify before committing

Run these commands from the repository root.

```sh
node scripts/sync-cms-config.mjs --check
node scripts/build-data.mjs
node scripts/build-data.mjs --check
node scripts/check-links.mjs
node --check js/app.js && node --check js/case-study.js && node --check js/shared.js && node --check js/data.js
node scripts/browser-check.cjs
```

Check every field against Pages CMS. Test adding, editing, removing and moving
sections and blocks on a disposable copy, rebuild and inspect the output.
Distinguish local schema checks from hosted editor verification in the report.
On desktop and mobile, open the card from the portfolio, confirm the destination
and direct route, and inspect both themes, text wrapping, media, captions, links,
navigation and overflow. Check search, existing case studies including Community
Radio and other site routes for regressions. Review the diff, include required
generated outputs and report any checks that could not run.
