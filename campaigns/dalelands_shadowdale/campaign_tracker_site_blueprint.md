---
title: "The Dales — Campaign Tracker & VS Code Workspace"
---

# The Dales — Campaign Tracker & VS Code Workspace

This workspace holds the structured campaign records for **Alton & Party** *(Level 3)* in **the Dales**, formatted with **YAML frontmatter** and clean Markdown tables so you can both edit them in **Visual Studio Code** and compile them directly into the static web campaign tracker at `site/index.html` using `scripts/build_campaign_site.ps1`.

## File Structure

* **`campaign_overview_chronicle.md`** — Current session snapshot *(Shadowdale, Renown 4/6)*, chronological session log, and the full dramatic narrative recap.
* **`party_roster_alton_s_inventory.md`** — Party roster, Alton's gold/net worth *(194 gp liquid + 200 gp Ruby = 394 gp)*, active buffs *(Adanar's Blessing +1d6 saving throws)*, Rogue combat quick-reference, and shared party loot.
* **`quest_log_leads.md`** — Active quests *(Myth Drannor, Lake Melisha Escort)*, pending leads *(Kara Solwood, 4 Remaining Libraries, Druid's Grove, Castle Crag)*, and completed quests *(Shallain Freehold, First Library)*.
* **`world_atlas_lore_npc_directory.md`** — Regional lore *(11 Dales, Renown milestones, Transportation Stones, Cormanthor Pact, Zhentarim/Zeniths)*, Shadowdale landmarks, and the full NPC directory.
* **`site/`** — Self-contained deployable static web tracker generated from these files and `characters/*.json`.