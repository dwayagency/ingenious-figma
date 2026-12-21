# Deployment pipeline: `hyper/` → `tema-mc-installabile` (analysis + local simulation)

Date: 2026-12-21. Analysis and simulation only. Nothing was pushed to any remote of `/home/user/ingenious-figma`,
no workflow was triggered and the repository working tree was not modified.
The simulation runs on local bare repositories under this folder
(`seed.git` = `origin/template-shopify-mistercucina` @ `68803f5` + `origin/tema-mc-installabile` @ `335282c`,
copied from the repository's local remote-tracking refs; they were **not** re-fetched from GitHub, so they are only as fresh as the
last fetch in the repository).

Files in this folder:

| File | What it is |
|---|---|
| `lib.sh` | harness: fresh fake remote per scenario, dev clone, "Shopify" editor clone, runner that mimics `actions/checkout` (fetch-depth 0, detached at `GITHUB_SHA`) and runs the **unchanged** repository script |
| `scen_1_6.sh`, `scen_7_11.sh`, `scen_10_11.sh`, `scen_11.sh` | scenarios against the current script; outputs `results_1_6.txt`, `results_7_9.txt`, `results_10_11.txt`, `results_11.txt` |
| `scen_proposed.sh` → `results_proposed.txt` | the same scenarios against the proposed script |
| `jedit.py`, `jget.py` | edit/read a key in a Shopify JSON file (keeps the `/* auto-generated */` header) |
| `proposed/sync-hyper-installable.sh` | proposed replacement of the sync script |
| `proposed/theme_sync_merge.py` | 3-way (base = hyper/ last delivered, ours = hyper/ now, theirs = target tip) tree + JSON key merge |
| `proposed/theme_preflight.py` | static checks of an installable theme tree |
| `proposed/run-theme-check.cjs` | runs `@shopify/theme-check-node` 4.2.0 (same engine as `shopify theme check`) |
| `proposed/check-editor-drift.sh` | dry-run of the merge for a candidate commit (for PR CI) |
| `proposed/workflows/theme-ci.yml`, `proposed/workflows/sync-hyper-installable.yml` | proposed workflows |
| `theme-check-hyper.txt` | theme-check result on the current `hyper/` |

## Scenario matrix (current script, unchanged)

| # | Scenario | Expected | Observed (simulation) | Risk | Recommendation |
|---|---|---|---|---|---|
| 1 | CSS-only change | only `assets/mc-hyper.css` changes on target | exit 0, 1 file changed, content deployed | P3 | ok |
| 2 | JS-only change | only `assets/mistercucina.js` changes | exit 0, 1 file changed | P3 | ok |
| 3 | Liquid change | only `snippets/price.liquid` changes | exit 0, 1 file changed | P3 | ok |
| 4 | New section file | file created on target | exit 0, `sections/mc-sim-new.liquid` created | P3 | ok |
| 5 | New setting in `config/settings_schema.json` | schema updated, `settings_data.json` untouched | exit 0, schema updated, `settings_data.json` unchanged (the default applies until someone saves in the editor) | P3 | ok |
| 6 | Template JSON change, no editor change | template replaced | exit 0, `templates/product.json` updated | P3 | ok |
| 7 | Editor commit (`templates/index.json`, `config/settings_data.json`) before an unrelated sync | editor versions kept | **kept** on sync #1 ("Keeping the theme-editor version of …") | — | — |
| 7b | **Second** unrelated sync after #7 (no new editor commit) | editor versions still kept | **REVERTED**: `slide_height` back to `large`, the settings_data key removed. The script only looks at files changed *since the last sync commit*; the kept editor version is now part of that commit, so on the next sync `read-tree` puts back hyper/'s version | **P0** | Merge against the hyper/ tree **delivered** by the last sync (proposed script), not against the last sync commit. **Happened in production**: editor commit `6506fd9` (2026-12-09 15:00, "by Dway Srl", homepage link set with the collection picker) was kept by sync `6100771` (15:14) and reverted by sync `43c03d9` (15:18); source commit `92cec32` did not touch `index.json` |
| 7c | Editor changes `locales/it.json` ("Edit default theme content") and a `.liquid` in the code editor | kept, or the sync stops | both **silently overwritten**: `locales/*.json` is missing from the allow-list (script line 42); non-JSON files are never protected | **P1** | add `locales/*.json`; stop the sync on code drift (proposed). On 2026-12-21, 56 `shopify[bot]` commits (no "by <staff>" suffix, i.e. API/CLI writes) changed 24 code files (39 css, 35 liquid, 2 js changes) on the theme behind `tema-mc-installabile`; they are all in hyper/ now (target tree = hyper tree `7180557`), but only because they were copied back by hand |
| 8 | Intentional deletion in hyper/ | file deleted on target | exit 0, `snippets/mc-spec-table.liquid` deleted (`read-tree --reset -u`) | P2 | there is no check that a deleted snippet is still rendered (see 8c in the proposed run) |
| 8b | Template created in the editor (`templates/page.sim-editor.json`) | kept | kept on sync #1, **deleted** on sync #2 (same cause as 7b) | **P0** | same fix as 7b |
| 9a | Same JSON key changed in editor and repo | conflict reported, nobody loses silently | exit 0, `::warning` only, **hyper/ wins** the whole file | P1 | stop the sync on a real conflict (proposed) |
| 9b | Different keys of the same JSON changed in editor and repo | both kept | exit 0, `::warning`, **editor key lost** (whole-file overwrite) | P1 | key-level 3-way merge (proposed) |
| 10a | `hyper/` missing in the source commit | exit ≠ 0, target untouched | exit 128 (`fatal: path 'hyper' does not exist`), target untouched | P3 | ok |
| 10b | Push refused (pre-receive hook = protected branch / missing permission; root ignores chmod, so a hook was used) | exit ≠ 0, target untouched | exit 1, target untouched | P3 | ok |
| 10c | Shopify commits to the target between the script's fetch and push | exit ≠ 0 or retry, no loss | exit 1 (non-fast-forward), nothing lost, the change waits for the next push to `hyper/**` | P2 | retry once (proposed) |
| 10d | Invalid JSON template + `{% if %}` in hyper/ | the sync refuses | exit 0, **broken files pushed** to the branch of the live theme | **P1** | preflight + theme-check gate (proposed). What Shopify then does with an invalid file was **not testable** here |
| 10e | `GITHUB_SHA` from another branch (workflow_dispatch on a feature branch) | refused | exit 0, **unreviewed branch content published**; commit message still says "from template-shopify-mistercucina" | **P1** | `if: github.ref == 'refs/heads/template-shopify-mistercucina'` + ancestor check (proposed) |
| 11a | Rollback with `git revert` on the source branch | target goes back | exit 0, target tree = hyper tree again | P2 | the recommended rollback |
| 11b | Rollback with reset / force-push of the target | the old version stays | old version restored, but the **next sync re-applies the bad release** (the sync copies the whole hyper/ tree) | P1 | do not reset the target; revert on the source |
| 11c | Revert on source after an editor change to another key of the same JSON | editor change kept | editor key **lost** (`hyper/ wins`) | P1 | 3-way merge (proposed) |

### Same scenarios with the proposed script (`results_proposed.txt`)

| # | Observed |
|---|---|
| 1 | exit 0, target tree = hyper tree, commit has trailer `Source-Sha: <sha>` |
| 7 / 7b / 8b | editor `index.json`, `settings_data.json`, `locales/it.json` and the editor-created template kept on sync #1 **and** #2; sync #3 (repo edits another key of `index.json`) merges both |
| 7c | `.liquid` changed outside Git → exit 3, target untouched; after copying the change into hyper/ the sync passes |
| 8 / 8c | deletion propagated; deleting a snippet that is still rendered → preflight exit 1, target untouched |
| 9a / 9b | same key → exit 3 with the JSON path of the conflict, target untouched; different keys → merged |
| 10c | first push rejected, automatic retry, editor change kept, CSS deployed |
| 10d | invalid JSON → preflight exit 1, target untouched |
| 10e | SHA not on the source branch → exit 4, target untouched |
| 11c | revert applied and editor key kept |

## 1. Workflow and script analysis

`.github/workflows/sync-hyper-installable.yml`

- Trigger (l. 3–9): `push` to `template-shopify-mistercucina` with a change under `hyper/**`, plus `workflow_dispatch` with **no branch
  restriction**. Changes to `scripts/sync-hyper-installable.sh` alone do not trigger it.
- Permissions (l. 11–12): `contents: write` for the default `GITHUB_TOKEN` (repository-wide: it could push any branch).
- Concurrency (l. 14–16): one group, `cancel-in-progress: false` → runs are serialised. GitHub keeps one running and **one pending** run
  per group; a newer pending run replaces the older pending one. Every run publishes its own `GITHUB_SHA`, so the newest still wins.
- Steps (l. 22–26): `actions/checkout@v4` with `fetch-depth: 0` (needed for the `git log --grep` at script l. 38), then the script.
  No setup, validation or tests.
- Secrets: none besides `GITHUB_TOKEN` (stored by `actions/checkout`, `persist-credentials` default). No Shopify token: deployment to the
  store is done by Shopify's GitHub integration pulling `tema-mc-installabile`.
- Loop: none. The push to `tema-mc-installabile` is made with `GITHUB_TOKEN` (GitHub does not start workflows from such pushes) and the
  workflow only listens to `template-shopify-mistercucina`. `shopify[bot]` commits on the target trigger nothing. (Read from the YAML; the
  GitHub-side behaviour was not executed.)

`scripts/sync-hyper-installable.sh`

- l. 4 `set -euo pipefail`: any failing command stops the run with a non-zero code (10a exit 128, 10b/10c exit 1). Nothing is pushed
  before l. 68, so a failure leaves the target untouched; the runner checkout is thrown away.
- l. 7–13: re-exec from a `mktemp` copy, because l. 29 replaces the checkout that contains the script.
- l. 19–26: `SOURCE_SHA` ← `SOURCE_SHA`, else `GITHUB_SHA`, else `origin/<source>`. Any SHA is accepted (scenario 10e).
- l. 28–32: check out the target tip and **replace the whole index and worktree** with the tree `SOURCE_SHA:hyper`
  (`git read-tree --reset -u`). Copied: everything under `hyper/` (today: assets, config, layout, locales, sections, snippets,
  templates; 568 files). Excluded: everything outside `hyper/` (it is never read). Deletions: a file missing from `hyper/` is deleted on
  the target (scenario 8), including files that exist only on the target (editor-created templates, code-editor files), apart from the
  editor-JSON exception below.
- l. 38: `BASE` = last commit on the target whose message starts with "Sync the Horizon/Hyper theme" (message-based; a hand-made commit
  with the same message would move it).
- l. 39–56: for files changed between `BASE` and the target tip (l. 55) and matching l. 42 (`config/settings_data.json`,
  `templates/*.json`, `templates/customers/*.json` — already covered by the previous pattern, since `*` matches `/` in `case` —,
  `sections/*.json`): if hyper/ did not change it since `BASE` (l. 49, compared with the blob **in the BASE commit**) the target version
  is restored (l. 51); if both changed, only a `::warning` (l. 52–53) and hyper/ wins.
  Gaps: `locales/*.json` not listed (7c); code files never protected (7c); preservation lasts **one** sync (7b, 8b — the base is the
  previous sync commit, which already contains the kept editor version, and the loop only visits files changed after it); conflicts
  overwrite whole files (9a, 9b, 11c).
- l. 58–61: no-op exit when nothing changed. l. 63–65: commit as `github-actions[bot]`, message without the source SHA (no traceability
  from a target commit to a source commit). l. 67–68: push, no retry (10c).

What happens to editor changes, in short: kept for one sync if they are in the JSON allow-list and hyper/ did not touch that file;
overwritten on the following sync, or immediately for locales, code and conflicts; **never reverse-synced into hyper/** (the copy back
is manual). History of `origin/tema-mc-installabile`: 130 `github-actions[bot]` sync commits, 66 `shopify[bot]` commits
(10 from the theme editor "by Dway Srl" on 2026-12-02/03/09, 56 API/CLI writes on 2026-12-21). Losses found in the history:
`88a9bc0` settings_data.json reverted by `bd5204d` (2026-12-02, before the keep logic existed, added in `378d891` on 2026-12-03) and
`6506fd9` index.json reverted by `43c03d9` (2026-12-09, bug 7b). At the local snapshot the target tree equals `hyper/` (`7180557`),
so there is no pending editor drift right now.

## 3. Installable output

Root of `tema-mc-installabile` after the syncs (real branch and every simulated run): `assets config layout locales sections snippets
templates` only. No `blocks/` (Hyper 1.5.0 has none). No `.github`, `docs`, `scripts`, `node_modules`, `.env`, tests, dotfiles, `.md`
or source maps. File types: assets css 85, jpg 51, js 67, png 6, svg 28, woff2 4; config 2 json; layout 2 liquid; locales 12 json;
sections 94 liquid + 3 json; snippets 176 liquid; templates 37 json + 1 liquid (incl. `templates/customers/*`).
`theme_preflight.py` gives 0 errors on both `hyper/` and the target. Nothing unexpected; the only remark is 51 demo/lifestyle JPGs
kept as theme assets (largest 350 KB, `assets/mc-preferiti-clienti.jpg`).

theme-check 4.2.0 on `hyper/` (`theme-check-hyper.txt`): 2 errors `CdnPreconnect` (`layout/theme.liquid:29`,
`layout/password.liquid:30`, Hyper upstream), 350 `HardcodedRoutes`, 12 `OrphanedSnippet` (among them `mc-spec-table`,
`mc-brands-az`, `mc-description`), 2 `UnclosedHTMLElement` (`snippets/mc-brands-az.liquid:46`), 2 `UnusedAssign`
(`snippets/mc-subcollection-pills.liquid:16,29`), 2 `LiquidComplexity`, 1 `ExcessiveSettingsCount`
(`sections/products-bundle-selection.liquid`, 41 settings), 10 `UnusedDocParam`. With `--fail-level=error` the proposed gate fails on
the 2 `CdnPreconnect` errors until they are fixed or downgraded in a `.theme-check.yml` kept **outside** `hyper/` (a dotfile inside
`hyper/` would be published and is rejected by the preflight).

## 4. Proposed preventive checks (files in `proposed/`, not added to the repository)

1. **`theme-ci.yml`** (PR to the source branch and pushes on other branches, `contents: read`): `theme_preflight.py hyper`
   (root folders, file types, dev files, JSON parse with the Shopify header, `{% schema %}` JSON, `order`/`block_order` ids, section
   types that exist, literal `render`/`include` targets that exist, empty `{% if %}`), theme-check errors, and
   `check-editor-drift.sh` (dry-run of the merge: lists target changes not yet in hyper/ and conflicts). Make it a required check.
   Tested: preflight 0 errors on current hyper/ and target; on a broken copy it reports the invalid JSON, the `ghost` id in `order`
   (theme-check does **not** catch this one) and the empty `if`; drift check exit 0 on the real snapshot, exit 3 with an editor
   CSS change + same-key JSON conflict.
2. **Proposed `sync-hyper-installable.yml`**: job-level `if: github.ref == 'refs/heads/template-shopify-mistercucina'`, optional
   `environment: shopify-live` (required reviewers), validation before publishing.
3. **Proposed `sync-hyper-installable.sh`** + `theme_sync_merge.py`: base = hyper/ tree delivered by the previous sync (`Source-Sha:`
   trailer; for the old syncs, the last source commit before that sync), editor JSON allow-list incl. `locales/*.json`, key-level 3-way
   merge, exit 3 on conflicts or code changed outside Git (`ALLOW_CODE_DRIFT=1` to override), ancestor check of `SOURCE_SHA`, preflight
   on the merged tree, one retry on a rejected push. All scenarios above re-run against it (`results_proposed.txt`). Limits: arrays
   (`order`, `block_order`) are merged as a whole, so the editor and the repo adding sections to the same template is a conflict; the
   merged JSON is re-serialised (key order of the target kept, formatting normalised to 2 spaces).
   Placement: the script expects the two Python helpers next to it (e.g. `scripts/`); the CI YAML uses `scripts/theme-ci/` — align one way.

## Not testable here

- What Shopify's GitHub integration does with the pushed commit (time to apply, behaviour on invalid files, on a force-push of the
  connected branch), and which theme the branch is connected to (the docs say MAIN: `docs/THEME_AUDIT.md:12`).
- GitHub-side behaviour (concurrency queue, the no-trigger rule for `GITHUB_TOKEN` pushes, branch protection of the two branches):
  read from the YAML and GitHub's documented rules, not executed.
- Freshness of the refs: the snapshot is the repository's local `origin/*` refs; GitHub was not fetched.

## Repository state note

This agent only ran read-only git commands on `/home/user/ingenious-figma` (`log`, `show`, `ls-tree`, `rev-parse`, `diff`, `archive`,
and a `fetch` **from** it into `seed.git`). At the start `git status` showed only `?? docs/rc/`; at the end it shows modified files
under `hyper/` and new `docs/0*-*.md`, `tests/`, made by other sessions working in parallel, not by this simulation. All
simulations used the committed `origin/*` snapshot, so those uncommitted changes are not covered.
