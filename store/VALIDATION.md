# SmartTeacher 1.2.6 release verification

Verified locally on 19 December 2026 using Node.js 24.11.1, Puppeteer 26.3.0 and Chrome for Testing 160.0.8195.19 on Windows. The extension runtime has no third-party dependencies. Browser tooling is not packaged.

| Check | Result |
| --- | --- |
| `npm test` | 32 tests passed, including deduction scoring, zero/pending/completed states, legacy compatibility, converted results, imports, publication routing, boxplots, manifest/resources, icon dimensions and screenshot metadata |
| `node tests/browser.mjs` | Passed: question/deduction scoring, numeric entry, individual deduction removal/undo, conversions, persistence, imports/exports, class scope, charts/boxplots, responsive layout and feedback reader |
| Speech privacy regression | Remote-only, empty and local non-Dutch voice lists invoke no speech; local nl-BE selected ahead of local nl-NL and remote nl-BE; paused navigation and cancellation passed |
| `node tests/extension.mjs` | Passed with the real unpacked MV3 extension and intercepted school responses; confirmed evaluation/grade/report-comment flows and gray/orange/blue-border favicon states verified |
| `npm run store:assets` | Generated 4 extension icons, store icon, promo and 3 screenshots using only fictional demo data; no external page requests; privacy HTML loaded successfully |
| Visual review | Promo and all 3 screenshots inspected; actual completed example scores, class statistics and rendered feedback shown; no real school data used |
| `.\package.ps1` | Created ZIP with manifest at root and exactly 18 allowlisted files |
| `npm run release:verify` | Every ZIP entry's name, CRC and decompressed bytes verified against the working tree; no additional files |

Artifact: `SmartTeacher.zip`

SHA-256: `7841fdc811bde28619f538ea0906c989bdd61fb3f9d4d608538cdb79e2070ad5`

Rebuilt on 20 December 2026 after updating the teacher account and Skore access message. All 32 unit tests, the browser suite and unpacked extension tests passed, including an intercepted failed fetch, session expiry and reconnection. Verified all 18 packaged files against the working tree.

Repackaging can change ZIP metadata and therefore the archive hash; rerun verification and update this record after rebuilding.

This release includes the latest scoring and related features from the current source, replacing the older 1.2.5 submission snapshot. Full source comparison passed; archive-only mode was not used for release acceptance. Both manifest.json and package.json identify version 1.2.6. The privacy policy, submission listing/reviewer instructions and three screenshots were refreshed. No new permissions or scoring migration were introduced by this packaging task. Existing backwards-compatible scoring rules remain documented in AIGEN/SmartTeacher.md.

Exact archive contents:

```text
LICENSE
README.md
app.html
app.js
background.js
bridge.js
comments.js
core.js
excel.js
icon.js
icons/icon-128.png
icons/icon-16.png
icons/icon-32.png
icons/icon-48.png
manifest.json
privacy.html
styles.css
toolbar.js
```

Excluded: AIGEN, AGENTS.md, tests, tools, store copy/checklists, promotional assets/screenshots, node_modules, sample exams, HARs, school captures and exports. Packaging uses explicit file paths and does not recurse through the workspace.

No live school login or roster was used. No store upload, review submission or privacy-site deployment was performed. Publisher identity, support email, public policy/support URLs, distribution choices and authorized live integration testing remain the actions listed in SUBMISSION.md. Store approval is not established by automated tests.
