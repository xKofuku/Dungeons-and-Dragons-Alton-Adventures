(function () {
  const data = window.CAMPAIGN_DATA;
  if (!data) {
    document.querySelector(".main-content").innerHTML =
      '<div class="card card-gold"><h2 class="card-title">Missing Campaign Data</h2><p>Run <code>scripts/build_campaign_site.ps1</code> to generate <code>site/data/campaign_data.js</code>.</p></div>';
    return;
  }

  const state = {
    tab: "dispatch",
    chronicleView: "timeline",
    questFilter: "all",
    worldType: "all",
    worldStatus: "all",
    worldArea: "all",
    worldSearch: "",
    rulesSearch: ""
  };

  const SKILL_CHECKS = {
    ACROBATICS: "Check Box8",
    "ANIMAL HANDLING": "Check Box15",
    ARCANA: "Check Box24",
    ATHLETICS: "Check Box19",
    DECEPTION: "Check Box5",
    HISTORY: "Check Box20",
    INSIGHT: "Check Box13",
    INTIMIDATE: "Check Box4",
    INVESTIGATION: "Check Box21",
    MEDICINE: "Check Box12",
    NATURE: "Check Box22",
    PERCEPTION: "Check Box14",
    PERFORMANCE: "Check Box3",
    PERSUASION: "Check Box2",
    RELIGION: "Check Box23",
    "SLEIGHT OF HAND": "Check Box9",
    STEALTH: "Check Box10",
    SURVIVAL: "Check Box16"
  };

  const SAVE_CHECKS = {
    STR: "Check Box18",
    DEX: "Check Box11",
    CON: "Check Box7",
    INT: "Check Box25",
    WIS: "Check Box17",
    CHA: "Check Box6"
  };

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMd(str) {
    let s = escapeHtml(str);
    s = s.replace(/\*\*\*(.+?)\*\*\*/g, '<strong class="md-bold"><em class="md-italic">$1</em></strong>');
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong class="md-bold">$1</strong>');
    s = s.replace(/\*(.+?)\*/g, '<em class="md-italic">$1</em>');
    s = s.replace(/`([^`]+)`/g, '<code class="md-code">$1</code>');
    return s;
  }

  function stripMd(str) {
    return String(str || "").replace(/[*_`]/g, "");
  }

  function renderBullets(items) {
    if (!items || !items.length) return "";
    return (
      '<ul class="bullet-list">' +
      items
        .map((item) => {
          const head = item.label
            ? `<strong>${escapeHtml(stripMd(item.label))}:</strong> `
            : "";
          const body = item.label ? formatMd(item.text) : formatMd(item.raw || item.text);
          const sub =
            item.subitems && item.subitems.length
              ? '<ul class="bullet-list" style="margin-top:6px;">' +
                item.subitems.map((subItem) => `<li>${formatMd(subItem)}</li>`).join("") +
                "</ul>"
              : "";
          return `<li>${head}${body}${sub}</li>`;
        })
        .join("") +
      "</ul>"
    );
  }

  function initHeader() {
    const meta = data.overview.meta || {};
    document.getElementById("header-system").textContent = meta.system || "D&D 2024";
    document.getElementById("badge-location").textContent = meta.current_location || "Shadowdale";
    document.getElementById("badge-level").textContent = `Level ${meta.party_level || 3}`;
    document.getElementById("footer-updated").textContent = `Last compiled: ${data.generated_at || ""}`;
  }

  function bindNav() {
    const tabs = document.querySelectorAll(".nav-tab");
    tabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.tab;
        tabs.forEach((b) => b.classList.toggle("active", b === btn));
        document.querySelectorAll(".tab-panel").forEach((p) => {
          p.classList.toggle("active", p.id === `tab-${state.tab}`);
        });
      });
    });
  }

  function renderDispatch() {
    const meta = data.overview.meta || {};
    const renown = Number(meta.dalelands_renown || 0);
    const milestone = Number(meta.renown_next_milestone || 6);
    const renownPct = Math.min(100, Math.round((renown / milestone) * 100));

    const debtTotal = 500;
    const netWorth = 394;
    const debtPct = Math.min(100, Math.round((netWorth / debtTotal) * 100));

    const decisionParts = String(meta.next_session_decision || "").split(/\s+OR\s+/i);
    const opt1 = decisionParts[0] || "Visit Kara Solwood at the Tower of Ashaba";
    const opt2 = decisionParts[1] || "Depart with Adanar's acolyte for Lake Melisha";

    const latestChron = (data.overview.chronology || []).slice(-1)[0];
    const activeBuff = (data.party.buffs || []).find((b) => /active/i.test(b.Status || ""));

    const el = document.getElementById("tab-dispatch");
    el.innerHTML = `
      <div class="stack-md">
        <div class="secrecy-banner">
          <div class="secrecy-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>
          <div>
            <strong>Active Secrecy Protocol (Fini's Order):</strong> Never mention <strong>Myth Drannor</strong> to a single soul in Shadowdale or the Dales. Maintain the cover story of Thorfin and Jin's travels.
          </div>
        </div>

        <div class="grid-4">
          <div class="stat-card">
            <div class="stat-label">Dalelands Renown</div>
            <div class="stat-value">${renown} / ${milestone}</div>
            <div class="progress-wrap">
              <div class="progress-track"><div class="progress-fill" style="width:${renownPct}%"></div></div>
            </div>
            <div class="stat-hint">${escapeHtml(meta.renown_milestone_reward || "Milestone reward")}</div>
          </div>

          <div class="stat-card">
            <div class="stat-label">Alton's Net Worth</div>
            <div class="stat-value">${netWorth} gp</div>
            <div class="progress-wrap">
              <div class="progress-track"><div class="progress-fill emerald" style="width:${debtPct}%"></div></div>
            </div>
            <div class="stat-hint">194 gp coin + 200 gp Ruby (${debtTotal - netWorth} gp from 500 gp goal)</div>
          </div>

          <div class="stat-card">
            <div class="stat-label">Quests &amp; Leads</div>
            <div class="stat-value">${(data.quests.active || []).length} Active</div>
            <div class="stat-hint">${(data.quests.leads || []).length} Pending Leads &bull; ${(data.quests.completed || []).length} Completed</div>
          </div>

          <div class="stat-card">
            <div class="stat-label">Active Blessing</div>
            <div class="stat-value" style="font-size:1.25rem;">+1d6 Saves</div>
            <div class="stat-hint">${activeBuff ? formatMd(activeBuff["Effect Name"]) : "Adanar's Blessing"}</div>
          </div>
        </div>

        <div class="card card-gold">
          <div class="section-head" style="margin-bottom:14px;">
            <div>
              <h2 class="card-title" style="margin-bottom:2px;">Next Session Crossroads</h2>
              <p class="section-sub">Returned to Shadowdale from Shallain Freehold &mdash; choose your next move</p>
            </div>
            <span class="badge badge-gold">Decision Point</span>
          </div>
          <div class="crossroads-box">
            <div class="choice-option">
              <span class="badge badge-arcane">Diplomacy &amp; Renown</span>
              <h4>${escapeHtml(opt1)}</h4>
              <p>Use Unanda's introduction and your 4 Renown from saving Shallain Freehold to earn referrals across neighboring Dales and push toward 6 Renown discounts.</p>
            </div>
            <div class="crossroads-or">OR</div>
            <div class="choice-option">
              <span class="badge badge-emerald">Alchemical Expedition</span>
              <h4>${escapeHtml(opt2)}</h4>
              <p>Escort Adanar's acolyte through the tricky forest to gather venomous ingredients for <em>Natloom</em> &mdash; avoiding the deadly Tower of Gothyl nearby.</p>
            </div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <h3 class="card-title">Latest Session Highlight</h3>
            ${
              latestChron
                ? `<div style="margin-bottom:8px;"><span class="badge badge-gold">Chapter ${latestChron.step}</span> <strong style="color:var(--text-primary);margin-left:6px;">${escapeHtml(latestChron.title)}</strong></div>
                   <p class="timeline-body">${formatMd(latestChron.summary)}</p>`
                : ""
            }
            <div style="margin-top:14px;">
              <button class="btn" data-jump-tab="chronicle">Read Full Chronicle &rarr;</button>
            </div>
          </div>

          <div class="card">
            <h3 class="card-title">Status Snapshot</h3>
            ${renderBullets(data.overview.snapshot)}
            <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn" data-jump-tab="party">Party &amp; Sheets</button>
              <button class="btn btn-muted" data-jump-tab="quests">Open Quest Board</button>
            </div>
          </div>
        </div>
      </div>
    `;

    el.querySelectorAll("[data-jump-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.jumpTab;
        const navBtn = document.querySelector(`.nav-tab[data-tab="${target}"]`);
        if (navBtn) navBtn.click();
      });
    });
  }

  function renderChronicle() {
    const el = document.getElementById("tab-chronicle");
    const isTimeline = state.chronicleView === "timeline";
    const chron = data.overview.chronology || [];
    const paras = data.overview.narrative || [];

    const timelineHtml = `
      <div class="timeline">
        ${chron
          .map(
            (item) => `
          <div class="timeline-item">
            <div class="timeline-num">${item.step}</div>
            <h3 class="timeline-title">${escapeHtml(item.title)}</h3>
            ${item.summary ? `<p class="timeline-body">${formatMd(item.summary)}</p>` : ""}
            ${
              item.details && item.details.length
                ? `<ul class="bullet-list" style="margin-top:8px;">${item.details
                    .map((d) => `<li>${formatMd(d)}</li>`)
                    .join("")}</ul>`
                : ""
            }
          </div>
        `
          )
          .join("")}
      </div>
    `;

    const narrativeHtml = `
      <article class="narrative-book">
        ${paras.map((p) => `<p>${formatMd(p)}</p>`).join("")}
      </article>
    `;

    el.innerHTML = `
      <div class="section-head">
        <div>
          <h2 class="section-title">Alton's Journal &amp; Chronicle</h2>
          <p class="section-sub">From the Sembian border to Shadowdale and Shallain Freehold</p>
        </div>
        <div class="pill-group">
          <button class="filter-pill ${isTimeline ? "active" : ""}" data-chron="timeline">Session Timeline (${chron.length})</button>
          <button class="filter-pill ${!isTimeline ? "active" : ""}" data-chron="narrative">Grand Narrative Recap</button>
        </div>
      </div>
      ${isTimeline ? timelineHtml : narrativeHtml}
    `;

    el.querySelectorAll("[data-chron]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.chronicleView = btn.dataset.chron;
        renderChronicle();
      });
    });
  }

  function findSheetForMember(memberName) {
    const lower = stripMd(memberName).toLowerCase();
    if (lower.includes("alton")) {
      return (data.sheets || []).find((s) => s.id.includes("alton"));
    }
    if (lower.includes("azrael")) {
      return (data.sheets || []).find((s) => s.id.includes("azrael"));
    }
    if (lower.includes("jin")) {
      return (data.sheets || []).find((s) => s.id.includes("jin") || s.id.includes("monk"));
    }
    if (lower.includes("thorfin")) {
      return (data.sheets || []).find((s) => s.id.includes("thorfin") || s.id.includes("cleric"));
    }
    return null;
  }

  function renderParty() {
    const el = document.getElementById("tab-party");
    const roster = data.party.roster || [];
    const wealth = data.party.wealth || [];
    const buffs = data.party.buffs || [];
    const owl = data.references.owl_familiar;
    const poisons = data.references.natloom_poisons || [];

    const rosterCards = roster
      .map((row) => {
        const nameClean = stripMd(row.Name || "");
        const sheet = findSheetForMember(nameClean);
        let badgeHtml = `<span class="badge badge-gold">Lv ${escapeHtml(row.Level)}</span>`;
        if (sheet && sheet.is_archive) {
          badgeHtml = `<span class="badge badge-amber">Lv ${escapeHtml(row.Level)} (Sheet Lv 1)</span>`;
        }
        const btnHtml = sheet
          ? `<button class="btn open-sheet-btn" data-sheet-id="${escapeHtml(sheet.id)}">View Character Sheet</button>`
          : `<span class="badge badge-muted">Roster Notes Only</span>`;

        return `
          <div class="card card-gold party-card">
            <div>
              <div class="party-card-head">
                <div>
                  <h3 class="party-name">${escapeHtml(nameClean.split("(")[0].trim())}</h3>
                  <p class="party-class">${escapeHtml(row["Class & Species"] || "")}</p>
                </div>
                ${badgeHtml}
              </div>
              <p class="party-notes" style="margin-top:12px;">${formatMd(row["Equipped Artifacts & Key Notes"] || "")}</p>
            </div>
            <div>${btnHtml}</div>
          </div>
        `;
      })
      .join("");

    el.innerHTML = `
      <div class="stack-md">
        <div class="section-head" style="margin-bottom:0;">
          <div>
            <h2 class="section-title">Party Roster &amp; Character Sheets</h2>
            <p class="section-sub">Click any linked hero to inspect their full D&amp;D 2024 sheet</p>
          </div>
        </div>

        <div class="grid-4">${rosterCards}</div>

        <div class="grid-2">
          <div class="card">
            <h3 class="card-title">Alton's Wealth &amp; Finances</h3>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Category</th><th>Item / Source</th><th>Value</th><th>Notes</th></tr></thead>
                <tbody>
                  ${wealth
                    .map(
                      (w) => `<tr>
                      <td>${formatMd(w.Category)}</td>
                      <td>${formatMd(w["Item / Source"])}</td>
                      <td>${formatMd(w["Value (gp)"])}</td>
                      <td>${formatMd(w.Notes)}</td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <h3 class="card-title">Active Buffs &amp; Status Effects</h3>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Effect</th><th>Source</th><th>Mechanical Effect</th><th>Status</th></tr></thead>
                <tbody>
                  ${buffs
                    .map((b) => {
                      const isActive = /active/i.test(b.Status || "");
                      const pillClass = isActive ? "badge-emerald" : "badge-muted";
                      return `<tr>
                        <td>${formatMd(b["Effect Name"])}</td>
                        <td>${formatMd(b.Source)}</td>
                        <td>${formatMd(b["Mechanical Effect"])}</td>
                        <td><span class="badge ${pillClass}">${escapeHtml(stripMd(b.Status))}</span></td>
                      </tr>`;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card">
            <h3 class="card-title">Alton's Equipment &amp; Combat Quick-Ref</h3>
            <h4 style="margin:0 0 8px;font-size:0.85rem;color:var(--gold);">Combat Mechanics</h4>
            ${renderBullets(data.party.combat_quickref)}
            <h4 style="margin:14px 0 8px;font-size:0.85rem;color:var(--gold);">Gear &amp; Supplies</h4>
            ${renderBullets(data.party.gear)}
            <h4 style="margin:14px 0 8px;font-size:0.85rem;color:var(--gold);">Spellbooks &amp; Consumables</h4>
            ${renderBullets(data.party.tomes_consumables)}
          </div>

          <div class="stack-md">
            <div class="card">
              <div class="party-card-head" style="margin-bottom:8px;">
                <h3 class="card-title" style="margin:0;">${escapeHtml(owl.name)}</h3>
                <span class="badge badge-arcane">AC ${owl.ac} &bull; ${owl.hp} HP</span>
              </div>
              <p class="section-sub" style="margin-bottom:10px;">${escapeHtml(owl.speed)} &bull; ${escapeHtml(owl.senses)}</p>
              <ul class="bullet-list">
                ${owl.traits.map((t) => `<li>${formatMd(t)}</li>`).join("")}
              </ul>
            </div>

            <div class="card">
              <h3 class="card-title">Natloom Poison Recipes &amp; Shared Loot</h3>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
                ${poisons
                  .map(
                    (p) => `<span class="badge badge-crimson" title="${escapeHtml(p.status)}">${escapeHtml(p.name)}</span>`
                  )
                  .join("")}
              </div>
              ${renderBullets(data.party.shared_loot)}
            </div>
          </div>
        </div>
      </div>
    `;

    el.querySelectorAll(".open-sheet-btn").forEach((btn) => {
      btn.addEventListener("click", () => openSheetModal(btn.dataset.sheetId));
    });
  }

  function renderQuests() {
    const el = document.getElementById("tab-quests");
    const active = data.quests.active || [];
    const leads = data.quests.leads || [];
    const completed = data.quests.completed || [];

    const all = [...active, ...leads, ...completed];
    const filtered =
      state.questFilter === "all" ? all : all.filter((q) => q.category === state.questFilter);

    const catBadge = {
      active: '<span class="badge badge-emerald">Active Quest</span>',
      lead: '<span class="badge badge-amber">Pending Lead</span>',
      completed: '<span class="badge badge-muted">Completed</span>'
    };

    el.innerHTML = `
      <div class="section-head">
        <div>
          <h2 class="section-title">Quest Board &amp; Leads</h2>
          <p class="section-sub">Tracking Fini's secret mission, Shadowdale bounties, and regional leads</p>
        </div>
      </div>

      <div class="controls-bar">
        <div class="pill-group">
          <button class="filter-pill ${state.questFilter === "all" ? "active" : ""}" data-qf="all">All (${all.length})</button>
          <button class="filter-pill ${state.questFilter === "active" ? "active" : ""}" data-qf="active">Active (${active.length})</button>
          <button class="filter-pill ${state.questFilter === "lead" ? "active" : ""}" data-qf="lead">Pending Leads (${leads.length})</button>
          <button class="filter-pill ${state.questFilter === "completed" ? "active" : ""}" data-qf="completed">Completed (${completed.length})</button>
        </div>
      </div>

      <div class="grid-2">
        ${filtered
          .map(
            (q) => `
          <div class="card ${q.category === "active" ? "card-gold" : ""}">
            <div class="party-card-head" style="margin-bottom:12px;">
              <h3 class="card-title" style="margin:0;">${formatMd(q.title)}</h3>
              ${catBadge[q.category] || ""}
            </div>
            ${renderBullets(q.attributes)}
          </div>
        `
          )
          .join("")}
      </div>
    `;

    el.querySelectorAll("[data-qf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.questFilter = btn.dataset.qf;
        renderQuests();
      });
    });
  }

  function renderWorld() {
    const el = document.getElementById("tab-world");
    const npcs = data.world.npcs || [];
    const places = [...(data.world.shadowdale_landmarks || []), ...(data.world.regional_locations || [])];
    const records = [
      ...npcs.map((npc) => ({ ...npc, entryType: "person", displayName: stripMd(npc.NPC || "") })),
      ...places.map((place) => ({ ...place, entryType: "place", displayName: place.Place || "" }))
    ];
    const areas = [...new Set(records.map((record) => record.Area).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const filtered = records.filter((record) => {
      const status = String(record.Status || "").toLowerCase();
      const content = Object.values(record).join(" ").toLowerCase();
      if (state.worldType !== "all" && record.entryType !== state.worldType) return false;
      if (state.worldArea !== "all" && record.Area !== state.worldArea) return false;
      if (state.worldStatus === "known" && /lead|unvisited|not yet met|deceased|perished|pending/i.test(status)) return false;
      if (state.worldStatus === "leads" && !/lead|unvisited|not yet met|pending/i.test(status)) return false;
      if (state.worldStatus === "fallen" && !/deceased|perished/i.test(status)) return false;
      if (state.worldSearch && !content.includes(state.worldSearch.toLowerCase())) return false;
      return true;
    });
    const badgeClass = (status) => {
      if (/deceased|perished/i.test(status || "")) return "badge-crimson";
      if (/lead|unvisited|pending|not yet met/i.test(status || "")) return "badge-amber";
      if (/visited|active|known|route|seen|explored/i.test(status || "")) return "badge-emerald";
      return "badge-muted";
    };

    el.innerHTML = `
      <div class="stack-md">
        <div class="section-head" style="margin-bottom:0;">
          <div>
            <h2 class="section-title">World Atlas &amp; People</h2>
            <p class="section-sub">Search the places, contacts, and leads recorded in the campaign so far.</p>
          </div>
        </div>

        <div class="card">
          <div class="atlas-toolbar">
            <label class="atlas-search-label" for="world-search-input">Search atlas</label>
            <input id="world-search-input" class="search-input" type="search" placeholder="Names, places, factions, notes..." value="${escapeHtml(state.worldSearch)}" />
            <div class="pill-group" aria-label="Directory type">
              <button class="filter-pill ${state.worldType === "all" ? "active" : ""}" data-world-type="all">All (${records.length})</button>
              <button class="filter-pill ${state.worldType === "person" ? "active" : ""}" data-world-type="person">People (${npcs.length})</button>
              <button class="filter-pill ${state.worldType === "place" ? "active" : ""}" data-world-type="place">Places (${places.length})</button>
            </div>
          </div>
          <div class="atlas-filter-row">
            <div class="pill-group" aria-label="Status filter">
              <button class="filter-pill ${state.worldStatus === "all" ? "active" : ""}" data-world-status="all">Any status</button>
              <button class="filter-pill ${state.worldStatus === "known" ? "active" : ""}" data-world-status="known">Encountered / known</button>
              <button class="filter-pill ${state.worldStatus === "leads" ? "active" : ""}" data-world-status="leads">Leads / unvisited</button>
              <button class="filter-pill ${state.worldStatus === "fallen" ? "active" : ""}" data-world-status="fallen">Fallen</button>
            </div>
            <label class="filter-select-label">Area
              <select id="world-area-filter" class="filter-select">
                <option value="all">All areas</option>
                ${areas.map((area) => `<option value="${escapeHtml(area)}" ${state.worldArea === area ? "selected" : ""}>${escapeHtml(area)}</option>`).join("")}
              </select>
            </label>
          </div>
          <p class="atlas-result-count" aria-live="polite">Showing ${filtered.length} of ${records.length} entries</p>
          <div class="directory-grid">
            ${filtered.length ? filtered.map((record) => {
              const status = record.Status || "Status not recorded";
              const isPerson = record.entryType === "person";
              const title = isPerson ? record.displayName : record.Place;
              return `<article class="directory-card">
                <div class="directory-card-heading">
                  <div>
                    <span class="directory-kind">${isPerson ? "Person" : "Place"}</span>
                    <h3>${escapeHtml(title)}</h3>
                  </div>
                  <span class="badge ${badgeClass(status)}">${escapeHtml(status)}</span>
                </div>
                ${isPerson
                  ? `<p class="directory-role">${formatMd(record["Role & Location"] || "")}</p>
                     <p class="directory-faction">${formatMd(record["Allegiance / Faction"] || "")}</p>
                     <p>${formatMd(record["Key Notes & Relationship"] || "")}</p>`
                  : `<p>${formatMd(record.Description || "")}</p>`}
                <div class="directory-meta">
                  <span><strong>Area</strong>${escapeHtml(record.Area || "Not recorded")}</span>
                  <span><strong>First encountered</strong>${escapeHtml(record["First Encountered"] || "Not recorded")}</span>
                </div>
              </article>`;
            }).join("") : '<p class="empty-state">No people or places match those filters. Try a broader search.</p>'}
          </div>
        </div>

        <details class="card lore-accordion">
          <summary>Regional lore &amp; factions</summary>
          ${renderBullets(data.world.regional_lore)}
        </details>
      </div>
    `;

    el.querySelectorAll("[data-world-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.worldType = btn.dataset.worldType;
        renderWorld();
      });
    });
    el.querySelectorAll("[data-world-status]").forEach((btn) => {
      btn.addEventListener("click", (btnEvent) => {
        state.worldStatus = btnEvent.currentTarget.dataset.worldStatus;
        renderWorld();
      });
    });
    const areaFilter = document.getElementById("world-area-filter");
    if (areaFilter) {
      areaFilter.addEventListener("change", (event) => {
        state.worldArea = event.target.value;
        renderWorld();
      });
    }
    const searchInput = document.getElementById("world-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.worldSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderWorld();
        const refreshed = document.getElementById("world-search-input");
        if (refreshed) {
          refreshed.focus();
          refreshed.setSelectionRange(pos, pos);
        }
      });
    }
  }

  function renderRuleTable(rule) {
    const headers = Array.isArray(rule.tableHeaders) ? rule.tableHeaders : [];
    const rows = Array.isArray(rule.tableRows) ? rule.tableRows : [];
    if (!headers.length || !rows.length) return "";
    return `
      <div class="rules-table-wrap">
        <table class="rules-table">
          <caption>${escapeHtml(rule.tableTitle || rule.title)}</caption>
          <thead><tr>${headers.map((header) => `<th scope="col">${escapeHtml(header)}</th>`).join("")}</tr></thead>
          <tbody>${rows.map((row) => `<tr>${headers.map((header, index) => `<td data-label="${escapeHtml(header)}">${formatMd(row[index] || "")}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>
    `;
  }

  function renderPlayerRules() {
    const el = document.getElementById("tab-rules");
    const rules = data.player_rules || [];
    const categories = [...new Set(rules.map((rule) => rule.category).filter(Boolean))];
    const searchTerm = state.rulesSearch.trim().toLowerCase();
    const filteredRules = rules.filter((rule) => {
      const content = [
        rule.category,
        rule.title,
        rule.summary,
        ...(Array.isArray(rule.details) ? rule.details : []),
        rule.example,
        rule.tip,
        rule.reference,
        rule.editionNote,
        rule.tableTitle,
        ...(Array.isArray(rule.tableHeaders) ? rule.tableHeaders : []),
        ...((Array.isArray(rule.tableRows) ? rule.tableRows : []).reduce((cells, row) => cells.concat(row), []))
      ].join(" ").toLowerCase();
      return !searchTerm || content.includes(searchTerm);
    });
    const groupedRules = categories.map((category) => ({
      category,
      rules: filteredRules.filter((rule) => rule.category === category)
    })).filter((group) => group.rules.length);

    el.innerHTML = `
      <div class="stack-md">
        <div class="section-head" style="margin-bottom:0;">
          <div>
            <h2 class="section-title">Player Rules Quick Reference</h2>
            <p class="section-sub">A table-side reminder for 2024 actions, conditions, hazards, travel, rests, and combat rules.</p>
          </div>
        </div>
        <div class="rules-notice">
          <strong>Quick reference, not a replacement for the rulebook.</strong>
          These are concise summaries; the DM adjudicates situations and campaign-specific rulings.
          <span class="rules-source-links">
            Official sources:
            <a href="https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game" target="_blank" rel="noopener noreferrer">2024 Basic Rules: Playing the Game</a>
            <a href="https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary" target="_blank" rel="noopener noreferrer">Rules Glossary</a>
          </span>
        </div>
        <div class="card">
          <div class="rules-toolbar">
            <label class="atlas-search-label" for="rules-search-input">Find a rule</label>
            <input id="rules-search-input" class="search-input" type="search" placeholder="Search actions, conditions, travel, spells..." value="${escapeHtml(state.rulesSearch)}" />
          </div>
          ${filteredRules.some((rule) => Array.isArray(rule.tableRows)) ? `
            <div class="rules-quick-tables">
              ${filteredRules.filter((rule) => Array.isArray(rule.tableRows)).map(renderRuleTable).join("")}
            </div>
          ` : ""}
          <p class="atlas-result-count" aria-live="polite">Showing ${filteredRules.length} of ${rules.length} rules</p>
          ${groupedRules.length ? groupedRules.map((group, groupIndex) => `
            <section class="rule-category" aria-labelledby="rule-category-${groupIndex}">
              <h3 id="rule-category-${groupIndex}" class="rule-category-title">${escapeHtml(group.category)}</h3>
              <div class="rules-grid">
                ${group.rules.map((rule) => `
                  <button class="rule-card rule-card-button" type="button" data-rule-index="${rules.indexOf(rule)}" aria-label="Read details: ${escapeHtml(rule.title)}">
                    <span class="rule-card-heading">
                      <span class="badge badge-arcane">${escapeHtml(rule.category)}</span>
                      <span class="rule-card-title">${escapeHtml(rule.title)}</span>
                    </span>
                    <span class="rule-card-summary">${formatMd(rule.summary)}</span>
                    <span class="rule-open-hint">Open rule details <span aria-hidden="true">&rarr;</span></span>
                  </button>
                `).join("")}
              </div>
            </section>
          `).join("") : '<p class="empty-state">No rules match that search. Try another word.</p>'}
        </div>
      </div>
    `;

    el.querySelectorAll("[data-rule-index]").forEach((button) => {
      button.addEventListener("click", () => {
        openRulesDetail(rules[Number(button.dataset.ruleIndex)], button);
      });
    });
    const searchInput = document.getElementById("rules-search-input");
    searchInput.addEventListener("input", (event) => {
      state.rulesSearch = event.target.value;
      const position = event.target.selectionStart;
      renderPlayerRules();
      const refreshed = document.getElementById("rules-search-input");
      refreshed.focus();
      refreshed.setSelectionRange(position, position);
    });
  }

  let rulesModalReturnFocus = null;

  function openRulesDetail(rule, trigger) {
    if (!rule) return;
    const modal = document.getElementById("rules-detail-modal");
    const details = Array.isArray(rule.details) ? rule.details : [];
    document.getElementById("rules-detail-title").textContent = rule.title || "Rule details";
    document.getElementById("rules-detail-category").textContent = rule.category || "2024 Rules";
    document.getElementById("rules-detail-body").innerHTML = `
      <p class="rules-detail-summary">${formatMd(rule.summary || "")}</p>
      ${details.length ? `
        <section class="rules-detail-section" aria-labelledby="rules-how-heading">
          <h3 id="rules-how-heading">How it works</h3>
          <ul>${details.map((detail) => `<li>${formatMd(detail)}</li>`).join("")}</ul>
        </section>
      ` : ""}
      ${rule.tableRows ? renderRuleTable(rule) : ""}
      ${rule.editionNote ? `
        <aside class="rules-edition-note">
          <strong>2024 vs. 2014</strong>
          <p>${formatMd(rule.editionNote)}</p>
        </aside>
      ` : ""}
      ${rule.example ? `
        <section class="rules-detail-example" aria-labelledby="rules-example-heading">
          <h3 id="rules-example-heading">At the table</h3>
          <p>${formatMd(rule.example)}</p>
        </section>
      ` : ""}
      ${rule.tip ? `
        <section class="rules-detail-tip" aria-labelledby="rules-tip-heading">
          <h3 id="rules-tip-heading">Practical reminder</h3>
          <p>${formatMd(rule.tip)}</p>
        </section>
      ` : ""}
      <p class="rules-detail-reference"><strong>Reference:</strong> ${escapeHtml(rule.reference || "2024 rules reference")}</p>
    `;
    rulesModalReturnFocus = trigger;
    modal.classList.remove("hidden");
    document.body.classList.add("modal-open");
    document.getElementById("rules-detail-close").focus();
  }

  function closeRulesDetail() {
    const modal = document.getElementById("rules-detail-modal");
    if (modal.classList.contains("hidden")) return;
    modal.classList.add("hidden");
    if (!document.querySelector(".modal-backdrop:not(.hidden)")) {
      document.body.classList.remove("modal-open");
    }
    if (rulesModalReturnFocus && rulesModalReturnFocus.isConnected) {
      rulesModalReturnFocus.focus();
    }
    rulesModalReturnFocus = null;
  }

  function bindRulesModal() {
    const modal = document.getElementById("rules-detail-modal");
    document.getElementById("rules-detail-close").addEventListener("click", closeRulesDetail);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeRulesDetail();
    });
    modal.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeRulesDetail();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...modal.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) {
        event.preventDefault();
        modal.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.classList.contains("hidden")) closeRulesDetail();
    });
  }

  function openSheetModal(sheetId) {
    const sheet = (data.sheets || []).find((s) => s.id === sheetId);
    if (!sheet) return;

    const f = sheet.data.fields || {};
    const checked = new Set(sheet.data.checkedBoxes || []);
    const website = sheet.data.website || {};
    const modal = document.getElementById("sheet-modal");
    const titleEl = document.getElementById("modal-char-name");
    const metaEl = document.getElementById("modal-char-meta");
    const bodyEl = document.getElementById("modal-body");

    const displayName = f.Name || (sheet.id.includes("jin") ? "Jin (Monk Lv 1 Baseline)" : "Unnamed Hero");
    titleEl.textContent = displayName;
    metaEl.textContent = `Level ${f.Level || "?"} ${f.Species || ""} ${f.Class || ""} (${f.Subclass || "No Subclass"}) • ${f.Background || ""} Background`;

    const numericMod = (value) => {
      const parsed = Number(String(value || "0").replace(/\s/g, ""));
      return Number.isFinite(parsed) ? parsed : 0;
    };
    const signedMod = (value) => `${numericMod(value) >= 0 ? "+" : ""}${numericMod(value)}`;
    const proficiency = f["PROF BONUS"] || "+2";
    const abilityNames = {
      STR: "Strength",
      DEX: "Dexterity",
      CON: "Constitution",
      INT: "Intelligence",
      WIS: "Wisdom",
      CHA: "Charisma"
    };

    const abilities = ["STR", "DEX", "CON", "INT", "WIS", "CHA"].map((ab) => {
      const saveVal = ab === "WIS" ? f["Text Field71"] : f[`${ab} SAVE`];
      const isSaveProf = checked.has(SAVE_CHECKS[ab]);
      return `
        <div class="ability-box">
          <div class="ab-label">${abilityNames[ab]}</div>
          <div class="ab-mod">${escapeHtml(f[`${ab} MOD`] || "+0")}</div>
          <div class="ab-score">Score ${escapeHtml(f[`${ab} SCORE`] || "10")}</div>
          <div class="save-line">
            <span>Save</span>
            <strong>${escapeHtml(saveVal || "+0")}</strong>
            <span class="proficiency-label ${isSaveProf ? "is-proficient" : ""}">${isSaveProf ? "Proficient" : "—"}</span>
          </div>
        </div>
      `;
    });

    const weaponBreakdowns = website.weaponBreakdowns || [];
    const weapons = [1, 2, 3, 4]
      .filter((i) => f[`NAME - WEAPON ${i}`])
      .map(
        (i) => {
          const breakdown = weaponBreakdowns[i - 1] || {};
          const ability = breakdown.ability;
          const abilityMod = ability ? f[`${ability} MOD`] || "+0" : "";
          const attackFormula = ability
            ? `${ability} ${signedMod(abilityMod)} + proficiency ${signedMod(proficiency)}`
            : "";
          return `<article class="weapon-card">
            <div class="weapon-card-head">
              <h4>${escapeHtml(f[`NAME - WEAPON ${i}`])}</h4>
              <span class="weapon-attack">${escapeHtml(f[`BONUS/DC - WEAPON ${i}`] || "")} <span>to hit</span></span>
            </div>
            ${attackFormula ? `<p class="bonus-equation">${escapeHtml(attackFormula)}</p>` : ""}
            <div class="weapon-damage">
              <span class="detail-label">Damage</span>
              <strong>${escapeHtml(f[`DAMAGE/TYPE - WEAPON ${i}`] || "")}</strong>
            </div>
            ${breakdown.damage ? `<p class="bonus-explanation">${escapeHtml(breakdown.damage)}</p>` : ""}
            ${f[`NOTES - WEAPON ${i}`] ? `<p class="weapon-notes">${formatMd(f[`NOTES - WEAPON ${i}`])}</p>` : ""}
          </article>`;
        }
      )
      .join("");

    const spellKeys = ["", ...Array.from({ length: 29 }, (_, i) => String(i))];
    const slotParts = [];
    for (let level = 1; level <= 9; level += 1) {
      const total = f[`LVL${level} TOTAL`];
      if (total && total !== "0") slotParts.push(`${escapeHtml(total)} Level ${level}`);
    }
    const spells = spellKeys
      .filter((k) => f[`SPELL NAME${k}`])
      .map(
        (k) => `<article class="spell-card">
          <div class="spell-card-head">
            <h4>${escapeHtml(f[`SPELL NAME${k}`])}</h4>
            <span class="badge badge-arcane">${escapeHtml(f[`SPELL LEVEL${k}`] === "0" ? "Cantrip" : `Level ${f[`SPELL LEVEL${k}`] || ""}`)}</span>
          </div>
          <div class="spell-meta">
            <span><strong>Cast:</strong> ${escapeHtml(f[`CASTING TIME${k}`] || "—")}</span>
            <span><strong>Range:</strong> ${escapeHtml(f[`RANGE${k}`] || "—")}</span>
          </div>
          ${f[`SPELL NOTES${k}`] ? `<p>${formatMd(f[`SPELL NOTES${k}`])}</p>` : ""}
        </article>`
      )
      .join("");

    const expertise = new Set((website.expertise || []).map((skill) => String(skill).toUpperCase()));
    const skillsHtml = Object.keys(SKILL_CHECKS)
      .map((sk) => {
        const prof = checked.has(SKILL_CHECKS[sk]);
        const expert = expertise.has(sk);
        const rank = expert ? "Expertise" : prof ? "Proficient" : "—";
        return `<div class="skill-row ${prof ? "proficient" : ""} ${expert ? "expertise" : ""}">
          <span>${escapeHtml(sk)}</span>
          <strong>${escapeHtml(f[sk] || "+0")}</strong>
          <span class="proficiency-label ${prof ? "is-proficient" : ""} ${expert ? "is-expert" : ""}">${rank}</span>
        </div>`;
      })
      .join("");

    const archiveNotice = sheet.is_archive
      ? `<div class="secrecy-banner" style="background:var(--amber-soft);border-color:rgba(251,191,36,0.35);color:#fde68a;">
           <div><strong>Note:</strong> ${escapeHtml(sheet.note || "Archived Level 1 sheet.")}</div>
         </div>`
      : "";
    const spellAbility = f["SPELLCASTING ABILITY"];
    const spellAbilityMod = numericMod(f["SPELLCASTING MOD"]);
    const spellFormula = spellAbility
      ? `<p class="bonus-equation">Save DC ${escapeHtml(f["SPELL SAVE DC"] || "—")} = 8 + proficiency ${signedMod(proficiency)} + ${escapeHtml(spellAbility)} ${signedMod(spellAbilityMod)} <span>•</span> Spell attack ${escapeHtml(f["SPELL ATTACK BONUS"] || "—")} = proficiency ${signedMod(proficiency)} + ${escapeHtml(spellAbility)} ${signedMod(spellAbilityMod)}</p>`
      : "";
    const initiativeHasAlert = /Alert/i.test(f.FEATS || "");
    const initiativeFormula = `DEX ${signedMod(f["DEX MOD"])}${initiativeHasAlert ? ` + Alert ${signedMod(proficiency)}` : ""}`;

    bodyEl.innerHTML = `
      ${archiveNotice}
      <section class="sheet-section">
        <div class="sheet-section-heading">
          <h3>At a glance</h3>
          <span>Proficiency bonus ${escapeHtml(proficiency)}</span>
        </div>
        <div class="sheet-stats-grid">
          <div class="sheet-stat"><span>Armor Class</span><strong>${escapeHtml(f["Armor Class"] || "10")}</strong><small>${escapeHtml(website.acBreakdown || "")}</small></div>
          <div class="sheet-stat"><span>Hit Points</span><strong>${escapeHtml(f["Current HP"] || "—")} / ${escapeHtml(f["Max HP"] || "—")}</strong><small>${f["Temp HP"] && f["Temp HP"] !== "0" ? `${escapeHtml(f["Temp HP"])} temporary HP • ` : ""}Hit Dice ${escapeHtml(f["Max HD"] || "—")}</small></div>
          <div class="sheet-stat"><span>Initiative</span><strong>${escapeHtml(f.init || "+0")}</strong><small>${escapeHtml(initiativeFormula)}</small></div>
          <div class="sheet-stat"><span>Speed</span><strong>${escapeHtml(f.SPEED || "30 ft")}</strong><small>${escapeHtml(f.SIZE || "Size not set")}</small></div>
          <div class="sheet-stat"><span>Passive Perception</span><strong>${escapeHtml(f["PASSIVE PERCEPTION"] || "10")}</strong><small>Wisdom (Perception)</small></div>
          <div class="sheet-stat"><span>Experience</span><strong>${escapeHtml(f["XP Points"] || "—")}</strong><small>${f.GP ? `${escapeHtml(f.GP)} GP carried` : "Gold not recorded"}</small></div>
        </div>
      </section>

      <section class="sheet-section">
        <div class="sheet-section-heading">
          <h3>Ability scores &amp; saving throws</h3>
          <span>Ability modifier shown in gold</span>
        </div>
        <div class="ability-grid">${abilities.join("")}</div>
      </section>

      ${weapons ? `<section class="sheet-section"><div class="sheet-section-heading"><h3>Attacks &amp; weapons</h3><span>Attack bonuses show their source</span></div><div class="weapon-grid">${weapons}</div></section>` : ""}

      ${
        spells
          ? `<section class="sheet-section"><div class="sheet-section-heading"><h3>Spellcasting</h3><span>${escapeHtml(spellAbility || "")}${slotParts.length ? ` • ${slotParts.join(" / ")} slots` : ""}</span></div>${spellFormula}<div class="spell-grid">${spells}</div></section>`
          : ""
      }

      <section class="sheet-section">
        <div class="sheet-section-heading">
          <h3>Skills</h3>
          <span>Expertise is shown separately from proficiency</span>
        </div>
        <div class="skills-grid">${skillsHtml}</div>
      </section>

      <div class="sheet-detail-grid">
        <details class="sheet-accordion" open>
          <summary>Class features</summary>
          <pre class="pre-block">${escapeHtml((f["CLASS FEATURES 1"] || "") + "\n\n" + (f["CLASS FEATURES 2"] || ""))}</pre>
        </details>
        <details class="sheet-accordion" open>
          <summary>Species traits &amp; feats</summary>
          <pre class="pre-block">${escapeHtml((f["SPECIES TRAITS"] || "") + "\n\n" + (f.FEATS || ""))}</pre>
        </details>
        <details class="sheet-accordion">
          <summary>Equipment, proficiencies &amp; languages</summary>
          <div class="sheet-detail-content">
            <h4>Equipment${f.GP ? ` <span>(${escapeHtml(f.GP)} GP)</span>` : ""}</h4>
            <pre class="pre-block">${escapeHtml(f.EQUIPMENT || "")}</pre>
            <h4>Proficiencies &amp; languages</h4>
            <pre class="pre-block">Tools: ${escapeHtml(f["TOOL PROF"] || "")}\nWeapons/Armor: ${escapeHtml(f["WEAPON PROF"] || "")}\nLanguages: ${escapeHtml(f.LANGUAGES || "")}</pre>
          </div>
        </details>
        ${f.PERSONALITY ? `<details class="sheet-accordion"><summary>Personality &amp; notes</summary><pre class="pre-block">${escapeHtml(f.PERSONALITY)}</pre></details>` : ""}
      </div>

    `;

    modal.classList.remove("hidden");
    document.body.classList.add("modal-open");
  }

  function bindModal() {
    const modal = document.getElementById("sheet-modal");
    const closeBtn = document.getElementById("modal-close-btn");
    const closeModal = () => {
      if (modal.classList.contains("hidden")) return;
      modal.classList.add("hidden");
      if (!document.querySelector(".modal-backdrop:not(.hidden)")) {
        document.body.classList.remove("modal-open");
      }
    };
    closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.classList.contains("hidden")) closeModal();
    });
  }

  initHeader();
  bindNav();
  bindModal();
  bindRulesModal();
  renderDispatch();
  renderChronicle();
  renderParty();
  renderQuests();
  renderWorld();
  renderPlayerRules();
})();
