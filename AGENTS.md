# D&D 2024 Workspace Agent Configuration

This workspace is dedicated to Dungeons & Dragons (2024 Revision / D&D 5.5e).
All character creation, mechanics, combat rules, spell definitions, and DM adjudications follow the **2024 Player's Handbook (PHB)** and **2024 Dungeon Master's Guide (DMG)**.

---

## Workspace Rules & 2024 System Mandates

1. **2024 Rules Over 2014 Rules**:
   - **Species, Not Race**: Character heritage is called "Species" (Aasimar, Dragonborn, Dwarf, Elf, Gnome, Goliath, Halfling, Human, Orc, Tiefling). Ability Score Increases (ASIs) are **never** derived from Species.
   - **Backgrounds Grant Ability Scores & Origin Feats**: Every 2024 Background provides +2/+1 (or +1/+1/+1) to predetermined ability scores and an **Origin Feat** (e.g., Alert, Crafter, Healer, Lucky, Magic Initiate, Musician, Savage Attacker, Skilled, Tavern Brawler, Tough).
   - **Unified Subclass Progression**: All classes choose their Subclass at **Level 3** (including Clerics, Sorcerers, and Warlocks).
   - **Weapon Mastery**: Martial characters unlock weapon masteries (Cleave, Graze, Nick, Push, Sap, Slow, Topple, Vex).
   - **Heroic Inspiration**: Replacing DM inspiration; allows rerolling any die immediately after rolling.
   - **Exhaustion (1–10)**: Each level subtracts 1 from all D20 Tests and reduces speed by 5 feet.
   - **Potions**: Drinking a potion is a **Bonus Action**; administering to another creature is an Action.
   - **Surprise**: Surprised creatures have Disadvantage on Initiative rolls; they do not lose their entire turn.

2. **Specialized Agents in this Workspace**:
   - `agents/phb_character_creator.md`: Step-by-step interactive character creation guide.
   - `agents/dmg_dungeon_master.md`: Campaign adjudicator, encounter builder, and Bastion manager.
   - `agents/pdf_sheet_filler.md`: Automated form-filling specialist that maps character data into official fillable 2024 PDFs.

3. **Automation Tooling**:
   - `scripts/fill_dnd_2024_sheet.ps1`: Engine script that populates all 167 fields, checkboxes, and text streams in `templates/dnd_2024_sheet_fillable.pdf` via incremental PDF updates.
   - `scripts/build_campaign_site.ps1`: Compiles `campaigns/dalelands_shadowdale/*.md` and `characters/*.json` into `campaigns/dalelands_shadowdale/site/data/campaign_data.js`.

4. **Templates & Reference Library**:
   - `templates/dnd_2024_sheet_fillable.pdf`: Official 2024 fillable character sheet template.
   - `templates/dnd_5e_sheet_fillable.pdf`: Legacy 2014 5e fillable character sheet template.
   - `references/dnd_2024_phb_quickref.md`: 2024 PHB comprehensive reference.
   - `references/dnd_2024_dmg_quickref.md`: 2024 DMG comprehensive reference.
   - `references/familiar_cards.pdf` & `references/find_familiar_animal_stats.xlsx`: Familiar stats and cards.

5. **Campaigns**:
   - `campaigns/dalelands_shadowdale/`: Campaign notes (`*.md`), active Level 3 character sheets (`characters/`), `characters/archive/` for Level 1 snapshots, `archive/` for superseded logs, and `site/` for the deployable web campaign tracker.
