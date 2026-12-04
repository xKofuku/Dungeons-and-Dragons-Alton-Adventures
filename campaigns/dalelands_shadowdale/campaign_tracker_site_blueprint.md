---
title: "The Dales — Campaign Tracker & VS Code Workspace"
---

# The Dales — Campaign Tracker & VS Code Workspace

This workspace holds the structured campaign records for **Alton & Party** *(Level 3)* in **the Dales**, formatted with **YAML frontmatter** and clean Markdown tables so you can both edit them in **Visual Studio Code** and compile them directly into the static web campaign tracker at `site/index.html` using `scripts/build_campaign_site.ps1`.

## File Structure

* **`campaign_overview_chronicle.md`** — Current session snapshot *(Shadowdale, Renown 4/6)*, chronological session log, and the full dramatic narrative recap.
* **`party_roster_alton_s_inventory.md`** — Party roster, Alton's gold/net worth *(194 gp liquid + 200 gp Ruby = 394 gp)*, active buffs *(Adanar's Blessing +1d6 saving throws)*, Rogue combat quick-reference, and shared party loot.
* **`quest_log_leads.md`** — Active quests *(Myth Drannor, Lake Melisha Escort)*, pending leads *(Kara Solwood, 4 Remaining Libraries, Druid's Grove, Castle Crag)*, and completed quests *(Shallain Freehold, First Library)*.
* **`world_atlas_lore_npc_directory.md`** — Regional lore, landmarks, and NPCs. People and places include area, status, and first-encounter metadata; use session references when no in-world date is recorded.
* **`player_rules_2024.json`** — Concise 2024 PHB player-reference summaries for action economy, exploration, travel, items, rests, and common rules.
* **`site/`** — Self-contained deployable static tracker generated from the campaign Markdown, `player_rules_2024.json`, and `characters/*.json`. It includes a searchable, filterable World Atlas and a Player Rules quick-reference tab.