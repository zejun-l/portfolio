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

Open https://app.pagescms.org/ and select the repository and branch. The root .pages.yml configures the profile, project cards, existing case study text, image paths and captions. The CMS changes data.json and cms/case-studies/*.json; the HTML templates live in cms/templates and the build script renders them. Do not edit generated case-study index.html files directly. To change a layout, edit its template. To add or delete a project, update the layout/template and field configuration as well as project data.

Before publishing, in GitHub Settings > Pages select GitHub Actions as the source. The Publish portfolio workflow builds and checks the site on each main-branch push and deploys the artifact. The existing client-side Snap Finance password gate is unchanged and is not true access control. The public repository still exposes its source.

### Add a future case study

Keep the site's custom layouts. Add a project entry to data.json and create projects/<slug>/index.html using an article element, semantic headings and paragraphs, and image paths like ../assets/images/<slug>/cover.webp. Then run:

```sh
node scripts/add-case-study.mjs <slug>
node scripts/build-data.mjs
node scripts/check-links.mjs
```

The onboarding script registers the page's actual headings and images as ordered, collapsible editing sections, with rich-text paragraph editors; it does not force a Community Radio layout. It refuses to overwrite an already registered case study. When changing an existing layout, update its template and corresponding field metadata/content as necessary; run node scripts/sync-cms-config.mjs to regenerate .pages.yml from cms/config-base.json and each project's editor schema. The templates' per-element identifiers must remain unique. Custom interactive elements and CTA markup remain in templates, not in the rich-text editor. Case study section groups are fixed containers for the custom layout, not a drag-and-drop page builder.
