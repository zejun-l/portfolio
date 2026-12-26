Google Drive-inspired portfolio

This is a static HTML/CSS/JavaScript site. No framework or server is required.

Edit `data.json` for profile details, project summaries, tags, skills, and search metadata. Edit `index.html` for the main layout and `projects/<slug>/index.html` for case-study content. Shared browser helpers live in `js/shared.js`.

After editing data or the main layout, run:

```sh
node scripts/build-data.mjs
node scripts/build-data.mjs --check
node scripts/check-links.mjs
```

Commit the generated `js/data.js` and route pages (`projects/index.html`, `about/index.html`, and `resume/index.html`) alongside the source changes. The generated data works over HTTP and when opening local files, without maintaining separate fallback content. GitHub Actions checks that these files stay synchronized and local links exist.

The resume is stored at `assets/Li, Zejun Resume.pdf`; replacing that file updates the preview, open link, and download. Keep `profile.resumeUrl` synchronized if renaming it.

Optional browser checks use Playwright, pngjs, and pixelmatch (available in the Codex runtime). With these packages on `NODE_PATH`, run `node scripts/browser-check.cjs`. To compare appearance and visible text, first capture baselines with `node scripts/browser-check.cjs /absolute/path/to/baselines --record`, then run the same command without `--record`. Baselines belong outside the repository. The checks cover desktop/mobile, both themes, direct routes, and resume downloads. External fonts are blocked for reproducible comparisons; bitmap images and PDF viewers are masked to avoid image-decoding and animation noise while still comparing their layout bounds. Image assets are unchanged by this refactor.

The Snap Finance password screen is a client-side gate on a static site. Actual access control would require authenticated hosting or a backend that withholds the protected HTML and assets.

## Pages CMS editing

Use https://app.pagescms.org/github/zejun-l/portfolio/main after the CMS setup has been merged and publishing has been enabled.

- Open **Case studies** and choose an existing project. Its overview has fixed title/cover/metadata controls. Its sections are reorderable and removable. Within existing custom layouts, content blocks can be added, moved and removed in the editable regions. Specialized grids and cards retain their authored HTML and their image/content fields.
- Use **New flexible section** to add sections containing any mixture of standard blocks. Drag handles reorder items, trash removes them. Collapse sections while navigating.
- In **Case studies → Manage case studies**, create an entry to publish a new standard-layout portfolio case study. Enter its title and any optional project card description, cover, or metadata, then build its sections with the same blocks. A project card, search entry, and page are generated automatically. Projects are ordered newest first by their Date field (use month and year, e.g. Dec 2026); the home page shows up to four projects with **Show on Home page** enabled, newest first. Set this toggle under **Profile and project cards → Projects** for existing projects or **Case studies → Manage case studies** for newer case studies. Disabling the toggle hides a project from Home but does not remove it from Projects or search. Missing or unrecognized dates sort last. Every changed project-data payload receives a new cache version automatically when the site builds. The project card description is not displayed in the case study itself; add introduction text using an editable content section. The filename determines its stable URL; renaming is disabled deliberately. The title alone is required. All images, including covers, are optional; clearing an image removes its figure, and cards without cover images use a folder icon.
- Open a section using its editable heading summary. The heading and optional label are direct fields at the top, and ordinary prose is in a unified Body editor. Use Enter for more paragraphs or type / to insert headings, lists, quotes, images, and shortcuts. Expand Additional blocks only when you need separate drag-and-drop positioning. The hosted Pages CMS block-type picker itself is not configurable. Use image pickers and meaningful alt text.
- Use **Additional blocks → Subsection** for a smaller heading and body within a main section. Subsections can contain any standard content block, including images and cards. Drag to reorder items within their own list; the hosted editor does not offer cross-list dragging. For moving a block between sections, recreate it in the destination, check the contents, and remove the original. For content in the rich-text Body editor, cut and paste is also possible.
- Add a **Card grid** under a section's **Additional blocks**. Choose 2, 3 or 4 desktop columns; add, reorder or remove cards. Enable **Number cards automatically** for the outlined MotiMuse style with sequential blue numbers that follow the card order. Each has an optional heading, formatted text, icon picker, image (takes priority over the icon), alt text and link. Grids adapt to smaller screens and both site themes.
- Use **Additional blocks → Side-by-side comparison** for before/after designs or two alternatives. Each image has an optional label above it, alt text and a visible caption below it, with an optional heading and shared caption for the entire comparison. Images use the full gallery width and spacing, without an enclosing frame. The panels align on desktop, preserve uncropped images, stack on mobile, support both themes and open images in the existing lightbox. The comparison can be reordered as a single block.
- Use **Additional blocks → Image + text grid** for visual inspiration, design principles or other image-led content. Add an optional grid heading, choose 2–4 columns, and add or reorder items with an optional image, alt text, heading and formatted description. Equal-size 4:3 previews are the default; choose Original proportions for uncropped images. Grid images are static and do not open the lightbox. The grid wraps responsively and has no enclosing card or border.
- Use **Additional blocks → Text + image** for a MotiMuse-style layout pairing an optional heading and formatted text with an image. Choose the image side, compact/balanced/wide column width, optional alt text and caption. The image remains uncropped and opens in the lightbox; mobile displays text first. The block can be moved as one unit within sections and subsections.
- When renaming a used image, upload the new filename first, update and save all references, then remove the old file. Deleting it before the references are updated can temporarily fail publishing checks.
- Save commits to the selected GitHub branch. On main, the Publish portfolio workflow builds and deploys the site. There is no direct in-page preview; open the published case study after the build completes. Review changes on a separate branch when necessary.

### Custom designs and maintenance

Current case studies retain individual authored layouts. CMS content is in cms/case-studies; layout templates, registered original element variants and editor definitions are in cms/templates. Shared reusable field components are in cms/config-base.json. Run node scripts/sync-cms-config.mjs after editing these schemas.

For a future fully custom HTML layout (not necessary for standard case studies), add its metadata to data.json, create projects/<slug>/index.html with an article and a .case-study-content container, then run:

```sh
node scripts/add-case-study.mjs <slug>
python scripts/convert-case-study.py <slug>
python scripts/simplify-cms-editor.py <slug>
node scripts/sync-cms-config.mjs
node scripts/build-data.mjs
node scripts/check-links.mjs
```

The converters refuse to overwrite an already registered layout. Existing special layouts retain their individual styling and some fixed structural fields. To alter their fundamental grid or interactive markup, edit the custom template; this CMS is not a drag-and-drop canvas designer.

Before publishing, select **GitHub Actions** as Source in GitHub Settings > Pages. The workflow publishes only the built static site files. The Snap Finance client-side password gate is unchanged and is not real access control; the public repository still exposes its source.

## Analytics

Google Analytics 4 and Microsoft Clarity are installed via `js/analytics.js`. Both tags load only after a visitor selects Allow cookies; advertising storage and personalization are denied. Visitors can decline or change their choice using Cookie preferences in the footer. The preference is remembered for up to 180 days. Neither tag is injected into the Snap Finance case study. The build adds analytics to new public case studies automatically. Navigation within the main portfolio records Clarity `portfolio_view_*` custom events and manual GA4 page views, without search query strings. In GA4, under Admin → Data streams → Web stream → Enhanced measurement, leave Page views enabled but turn off Page changes based on browser history events (to avoid duplicate page views), and disable Site search (to avoid collecting typed search terms). Enable Consent Mode and review masking settings in the Clarity dashboard.
