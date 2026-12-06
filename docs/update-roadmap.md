# Update roadmap: Foundry 14.371 and the next Cypher System

Researched 2026-12-05. Module at 1.0.0-rc.9, built against Foundry 14 and Cypher System 3.5.2.

## Where things stand

**Foundry VTT.** Current release is **14.371** (Stable 13, 2026-11-26). Eleven stable releases since
14.360, the version the Cypher System verifies. 14.371 is a security release and the last planned
V14 update before development moves to Version 15. Native-app users must reinstall (Electron 45.3.4);
self-hosted servers need Node.js 24.22.3 or 26.13.1.

**Cypher System.** The latest *published* release is still **3.5.2** (2026-05-24), on both GitHub and
the Foundry package page. The `develop` branch carries 25 unreleased commits (to 2026-07-20) that
rebuild the system: Data Models replace `template.json`; actor and item sheets move to
ApplicationV2 (`ActorSheetV2` / `ItemSheetV2`); the All-in-One dialog, Sheet Customization, Roll
Difficulty and GM Intrusion forms move to ApplicationV2; all dialogs to DialogV2; chat listeners to
`renderChatMessageHTML`. Its `system.json` still says 3.5.2, so the next release number is unknown.

## Foundry 14.361 to 14.371: impact on this module

Nothing found that breaks the module. Relevant items:

| Release | Change | Effect here |
|---|---|---|
| 14.371 | Breaking: `keepId` creation of existing documents refused; script macros by players need GM approval; Settings can't change key or scope | None: the module uses none of these. |
| 14.370 | Escape no longer closes apps popped out to another window | Matches the large card's own Escape handling; recheck detached. |
| 14.370 | ProseMirror error when toggled while scrolling fixed | Helps the notes editors. |
| 14.369 | OS/browser theme no longer overrides the configured theme | `foundryIsDark` already prefers the configured scheme. |
| 14.366 | `.dice-roll` pointer cursor now only with `[data-action]` | Recheck the dice toggle in chat cards. |
| 14.365 | `renderChild` from a detached window no longer leaves a blank window; detach/reattach now re-renders parts | Fixes a known edge in our detached image pickers. Our `_onRender` additions must stay idempotent (they are; recheck). |
| 14.362 | HandlebarsApplicationMixin restores focus after re-render | May change focus after card-sheet re-renders; recheck keyboard flow. |

## Cypher System `develop`: impact on this module

Unchanged and safe: the `game.cyphersystem` API we call (`itemRollMacro` with the same 18
parameters, `diceRollMacro`, `rollEngineMain`, `chatCardMarkItemIdentified`), the files and exports
in `system-imports.js` (`changeTagStats`, `removeTagFromItem`, `useRecoveries`,
`disableMultiRoll`), every system setting we read, the render hook names (class names unchanged),
the item sheet's `.tab[data-tab="settings"]`, the roll dialog's `select[name="pool"]`, roll card
markup, and every `system.*` path we write (all present in the new Data Models).

Breaks or needs work:

1. **All-in-One dialog (XP pool, theme, pool names).** Its data moves from `app.object` to
   `app.options.data`, and it re-renders on every change (`submitOnChange`). `onRenderRollDialog`
   reads `app.object` and would lose the actor: no XP option, no card-sheet theme, no pool names.
2. **Dark system windows.** The CSS targets AppV1 structure (`.window-content > form`,
   `form.background-image`, `.sheet-body`) and 173 template files changed. Needs a full re-shoot and
   selector pass.
3. **Harness.** `render.mjs`, `snapshot.mjs`, `chat-test.mjs` and `system-render.mjs` read
   `template.json`, which is gone. `system-render.mjs` mocks AppV1 `getData`; the new sheets use
   `_prepareContext` and `PARTS`.
4. **Item-sheet fields (charges, sockets, links).** Injection point survives; saving must be
   verified through `ItemSheetV2`'s form handling.
5. **Upstream bug to tolerate and report:** `items/equipment.js` sets the initial sorting to
   `"Equipment}"` (stray brace). New equipment would fall outside the sheet's Equipment group.

Gains:

- The system's item sheets and roll dialog become ApplicationV2, so on a detached card sheet they
  can open in its window through `renderChild`. Lifts a Known limitation.

## Roadmap

**Phase 0: Foundry 14.371 (now, small).**
1. Run the release checklist on 14.371 with Cypher 3.5.2 (it was never run; this also closes out 1.0).
2. Set `compatibility.verified` to `14.371`; tag 1.0.0.
3. Decide on the `main` branch so the manifest URL works.

**Phase 1: Cypher System next release (prepare now, ship when it publishes).**
Build for both 3.5.2 and `develop` at once, so nothing waits on the release date.
1. Harness first: done. `system-data.mjs` derives defaults from the Data Models when `template.json`
   is absent, `system-render.mjs` renders the ApplicationV2 sheets, and `check.sh` runs every suite
   against both checkouts. On `develop` the adapter's output is identical to 3.5.2.
2. Roll dialog: done in 1.0.0-rc.10 (`xp-pool.js` reads `app.object` or `app.options.data`). Re-test
   XP on `develop` once the harness renders its dialog.
3. Dark system windows: done in 1.0.0-rc.11. Every sheet and tab re-shot on `develop`; the
   background now sits on `.window-content > .background-image` (was a form), and roll-for-level
   is `[data-action="rollForLevel"]`. All 46 other system classes the dark CSS targets are unchanged.
4. Item-sheet fields: confirm flags save through `ItemSheetV2`; adjust if the form drops them.
5. Detached sheets: done in 1.0.0-rc.12. `openChild` (card sheet) opens ApplicationV2 item sheets as children of a
   detached sheet; a roll started on the sheet moves its All-in-One dialog in (`joinDetachedSheet`).
   Needs a live check on `develop`: `renderChild` on an already-open dialog is per Foundry's docs.
6. `"Equipment}"` sorting: already tolerated (an unknown category falls back to the type's main
   list). Still to report upstream.
7. When the release publishes: bump the system `compatibility.verified`, run the checklist, release.

**Phase 2: Foundry V15 (watch).** No V15 notes yet. Track its deprecations; the module's own windows
are already ApplicationV2, so exposure is mainly through the system.

## Sources

- Foundry release notes 14.361 to 14.371: https://foundryvtt.com/releases/
- Cypher System package page: https://foundryvtt.com/packages/cyphersystem
- Cypher System repository, tags and `develop`: https://github.com/mrkwnzl/cyphersystem-foundryvtt
