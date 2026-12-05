/**
 * XP as a pool in the All-in-One dialog (spec §18), and fixes for the system's XP gaps that this
 * exposes. The system defines XP as a pool and pays from it, but its dialog never offers it, and
 * three of its paths treat XP as missing (baseline cyphersystem v3.5.2):
 * - the dialog counts available XP as 0, so it reports "not enough" and disables Roll and Pay;
 * - a reroll from the chat card reads `actor.system.pools.xp.edge` and throws;
 * - "regain points" on the chat card refunds nothing for XP.
 */

import {itemPool} from "./cypher.js";

const XP = "XP";

/** The dialog's roll data: `object` on the AppV1 dialog (3.5.2), `options.data` on AppV2. */
export const dialogData = app => app.object ?? app.options?.data ?? null;

/**
 * Offer XP in the dialog's pool choices. An XP-cost item arrives as "Any pool" (item-actions.js
 * poolOverride) and is switched to XP once, through the form's own change handling, so the
 * summary recalculates. Then correct the system's XP availability check.
 */
export function enableXpPool(app, root, actor) {
  const data = dialogData(app);
  const select = root.querySelector('select[name="pool"]');
  if (!data || !select) return;
  if (!select.querySelector(`option[value="${XP}"]`)) select.add(new Option(game.i18n.localize("CYPHERSYSTEM.XP"), XP));
  if (data.pool === XP) select.value = XP;
  const item = data.itemID ? actor.items.get(data.itemID) : null;
  if (!app._ccsXpApplied && item && itemPool(item) === XP && data.pool === "Pool") {
    app._ccsXpApplied = true;
    select.value = XP;
    select.dispatchEvent(new Event("change", {bubbles: true}));
    return;
  }
  if (data.pool === XP) correctXpCheck(data, root, actor);
}

/**
 * The system compares the cost against 0 points for XP. Compare against the actor's XP instead:
 * clear the false "not enough" message and re-enable Roll and Pay, or keep both when XP is short.
 */
function correctXpCheck(data, root, actor) {
  const cost = Number(data.summaryTotalCost) || 0;
  let ruleBreaking = false;
  try {
    ruleBreaking = !!game.settings.get("cyphersystem", "ruleBreakingRolls");
  } catch {
    ruleBreaking = false;
  }
  if (cost > (actor.system.basic.xp ?? 0) && !ruleBreaking) return;
  const message = data.summaryNotEnoughPointsString;
  if (message) {
    for (const label of root.querySelectorAll(".roll-engine-label-summary.red")) {
      if (label.textContent.trim() === message.trim()) label.remove();
    }
  }
  // The dialog derives its next button state from these, so correct them too.
  data.summaryNotEnoughPointsString = "";
  data.disabledButton = data.summaryTooMuchEffort && !ruleBreaking ? "disabled" : "";
  for (const button of root.querySelectorAll(".roll-engine-roll, .roll-engine-pay")) {
    button.classList.toggle("disabled", !!data.disabledButton);
  }
}

/**
 * Chat card buttons for XP rolls. Listeners run in the capture phase, before the system's own.
 * - Reroll: give the actor's pools a transient, unsaved `xp` entry with no Edge for the system's
 *   lookup, so the reroll completes and still reports XP.
 * - Regain points: refund the XP, which the system skips; its own handler then posts the message.
 */
export function patchXpChatButtons(root) {
  const reroll = root.querySelector(".reroll-stat[data-data]");
  if (reroll && !reroll.dataset.ccsXp) {
    reroll.dataset.ccsXp = "1";
    reroll.addEventListener("click", () => {
      let data;
      try {
        data = JSON.parse(reroll.dataset.data);
      } catch {
        return;
      }
      if (data?.pool !== XP) return;
      const actor = fromUuidSync(data.actorUuid ?? "");
      const pools = actor?.system?.pools;
      if (pools && !pools.xp) Object.defineProperty(pools, "xp", {value: {edge: 0}, configurable: true, enumerable: false});
    }, {capture: true});
  }
  const regain = root.querySelector(".regain-points[data-pool]");
  if (regain && !regain.dataset.ccsXp) {
    regain.dataset.ccsXp = "1";
    regain.addEventListener("click", () => {
      if (regain.dataset.pool !== XP || regain.dataset.user !== game.user.id) return;
      const uuid = regain.dataset.actorUuid ?? "";
      const doc = fromUuidSync(uuid);
      const actor = uuid.includes("Token") ? doc?.actor : doc;
      const cost = Number(regain.dataset.cost) || 0;
      if (!actor?.isOwner || cost <= 0) return;
      actor.update({"system.basic.xp": (actor.system.basic.xp ?? 0) + cost});
    }, {capture: true});
  }
}
