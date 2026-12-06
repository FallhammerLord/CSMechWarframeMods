# Release checklist

Run in a live Foundry world before tagging a release, and after any Foundry or Cypher System
update. About 15 minutes. Use a test PC on this sheet, logged in as GM, with a second browser
logged in as a player who owns the PC.

Record the versions tested at the bottom. A failed step blocks the release until fixed or
listed under Known limitations in the README.

## Before Foundry

In `tools/harness`, with the environment from its README:

- [ ] `node unit-test.mjs` passes.
- [ ] `node render.mjs > out/render.log` ends with `missing i18n keys: []`.
- [ ] `node snapshot.mjs compare` shows no differences, or only intended ones.
- [ ] `node popover-test.mjs` passes.
- [ ] `node chat-test.mjs` passes.
- [ ] `node editor-test.mjs` passes.
- [ ] `node xp-test.mjs` passes.
- [ ] `node detach-test.mjs` passes (or run `./check.sh` with each system checkout).

## Load

- [ ] The world loads with no red errors in the console (F12) from `cypher-card-sheet`.
- [ ] Sheet selector in the PC's header offers **Cypher Card Sheet**, and switching to it and back to the default sheet works.

## Sheet

- [ ] Pools: − / + / reset change the value and edge; the default sheet shows the same numbers.
- [ ] Compact layout on, then off (Settings → Sheet layout). The Additional Pool toggle is greyed while Compact is on.
- [ ] High-contrast frames on: cards and effect stars change palette.
- [ ] Recovery tiles roll, and an unused tile can be used out of order.
- [ ] Group by category, type and tag; family filter and search narrow the grid.
- [ ] A tag chip toggles its tag (stats change as on the default sheet).

## Notes

- [ ] Notes, GM Notes and Description open in reading view. The edit button opens the editor; the toolbar is one compact row.
- [ ] Click low in the empty box and type. Save returns to reading view with the text kept, also after closing and reopening the sheet.

## Rolls

- [ ] A card's d20 opens the All-in-One dialog; the roll posts to chat and pays its cost.
- [ ] An XP-cost ability opens the dialog with XP selected. With enough XP, add Effort: Roll and Pay stay enabled, and rolling takes the XP.
- [ ] On that roll's chat card: reroll works (no console error), and Regain points returns the XP.
- [ ] A natural 19 lights the minor star, a 20 the major; clicking a lit star clears it. Rolling again doesn't clear either.

## Chat cards

- [ ] Large card chat button: the card shows only its header. Clicking the header opens and closes the text.
- [ ] A roll from a card: item text starts closed; clicking the item name, the Difficulty line and the dice total each open and close.
- [ ] Set *Roll details in chat cards* to Open: the chat log re-renders with breakdowns and dice open, and they still close on click.

## Dark system windows

- [ ] With Foundry's applications theme dark, open an NPC sheet, a sidebar item and the default PC sheet: all dark, every tab readable.
- [ ] Set *Dark Cypher System windows* to Off: open system windows return to the system's look. Always dark: dark even with Foundry light.
- [ ] A card-sheet character's item sheet still follows the card sheet's theme.

## Large card

- [ ] Click a card: the large card covers it, leaving the d20 visible. Click again, Escape, or click outside: it closes.
- [ ] **Edit** opens the item sheet beside the large card; typing in the item sheet keeps the large card open.
- [ ] Quantity − / + on equipment; Alt-click adds ten.
- [ ] Alt-click archive asks inline, and **Delete** removes the item.

## Artifacts

- [ ] Charges − / + stay between 0 and the maximum; reaching 0 rolls depletion when that option is set.
- [ ] Battery button on an artifact card rolls depletion and posts Depleted or Holds.
- [ ] An attack linked to the artifact shows the charge badge; spending from either card changes both.
- [ ] Empty socket → picker opens beside the large card. Nothing is selected and **Socket** is greyed.
- [ ] Click a cypher: it highlights and its card previews. **Socket** sockets it and closes both panels.
- [ ] Open the picker again and press Escape: nothing is socketed.
- [ ] **Use** on a single-use socketed cypher asks inline, posts to chat and archives it. A reusable one shows spent until **Refresh sockets**.
- [ ] Socketed cyphers are absent from the Cyphers group and its count.

## Player view

- [ ] The player sees the sheet, rolls, and uses sockets; the GM-only fields on item sheets are read-only for them.
- [ ] An observer (not owner) can open the large card and post to chat, but has no edit controls.

## Detached window

- [ ] Detach the sheet (window header). Large card, picker and preview open in the detached window.
- [ ] Custom card frames show in the detached window.
- [ ] With the system's rework (develop): Edit on a large card and a d20 roll open the item sheet and the All-in-One dialog in the detached window. A hotbar roll keeps its dialog in the main window.
- [ ] Re-attach: the large card closes, and the sheet works as before.

## Tested with

| Date | Foundry | Cypher System | Result |
|---|---|---|---|
| | | | |
