# scripts/build_campaign_site.ps1
# Compiles campaign Markdown, character sheets, and player_rules_2024.json
# into a self-contained static data bundle: site/data/campaign_data.js
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts\build_campaign_site.ps1

[CmdletBinding()]
param (
    [Parameter(Mandatory=$false)]
    [string]$CampaignDir = "campaigns\dalelands_shadowdale"
)

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$workspaceRoot = Split-Path -Parent $scriptDir
Set-Location $workspaceRoot

$CampaignDir = $CampaignDir.Replace('\', [System.IO.Path]::DirectorySeparatorChar.ToString()).Replace('/', [System.IO.Path]::DirectorySeparatorChar.ToString())

if (-not (Test-Path $CampaignDir)) {
    Write-Error "Campaign directory not found: $CampaignDir"
    exit 1
}

function Parse-MarkdownDoc {
    param([string]$FilePath)
    $raw = Get-Content -Path $FilePath -Raw -Encoding UTF8
    $meta = @{}
    $body = $raw

    if ($raw -match "(?s)^---\r?\n(.*?)\r?\n---\r?\n(.*)$") {
        $yamlText = $Matches[1]
        $body = $Matches[2]
        foreach ($line in ($yamlText -split "\r?\n")) {
            if ($line -match "^\s*([a-zA-Z0-9_]+)\s*:\s*(.*)$") {
                $k = $Matches[1].Trim()
                $v = $Matches[2].Trim()
                if (($v.StartsWith('"') -and $v.EndsWith('"')) -or ($v.StartsWith("'") -and $v.EndsWith("'"))) {
                    $v = $v.Substring(1, $v.Length - 2)
                } elseif ($v -match "^\d+$") {
                    $v = [int]$v
                }
                $meta[$k] = $v
            }
        }
    }
    return @{ meta = $meta; body = $body }
}

function Get-H2Sections {
    param([string]$Body)
    $sections = [ordered]@{}
    $lines = $Body -split "\r?\n"
    $currentHeading = "_intro"
    $buffer = New-Object System.Collections.Generic.List[string]

    foreach ($line in $lines) {
        if ($line -match "^##\s+(.+)$") {
            $sections[$currentHeading] = ($buffer -join "`n").Trim()
            $currentHeading = $Matches[1].Trim()
            $buffer.Clear()
        } else {
            $buffer.Add($line)
        }
    }
    $sections[$currentHeading] = ($buffer -join "`n").Trim()
    return $sections
}

function Get-H3Sections {
    param([string]$SectionBody)
    $subs = [ordered]@{}
    $lines = $SectionBody -split "\r?\n"
    $currentHeading = "_intro"
    $buffer = New-Object System.Collections.Generic.List[string]

    foreach ($line in $lines) {
        if ($line -match "^###\s+(.+)$") {
            $subs[$currentHeading] = ($buffer -join "`n").Trim()
            $currentHeading = $Matches[1].Trim()
            $buffer.Clear()
        } else {
            $buffer.Add($line)
        }
    }
    $subs[$currentHeading] = ($buffer -join "`n").Trim()
    return $subs
}

function Parse-MarkdownTable {
    param([string]$Text)
    $rows = @()
    $tableLines = @($Text -split "\r?\n" | Where-Object { $_.Trim().StartsWith("|") })
    if ($tableLines.Count -lt 3) { return $rows }

    $headers = @($tableLines[0].Trim().Trim('|') -split '\|' | ForEach-Object { $_.Trim() })
    for ($i = 2; $i -lt $tableLines.Count; $i++) {
        $cells = @($tableLines[$i].Trim().Trim('|') -split '\|' | ForEach-Object { $_.Trim() })
        $rowObj = [ordered]@{}
        for ($c = 0; $c -lt $headers.Count; $c++) {
            $val = if ($c -lt $cells.Count) { $cells[$c] } else { "" }
            $rowObj[$headers[$c]] = $val
        }
        $rows += $rowObj
    }
    return ,$rows
}

function Parse-BulletList {
    param([string]$Text)
    $items = @()
    $lines = $Text -split "\r?\n"
    $currentItem = $null

    foreach ($line in $lines) {
        if ($line -match "^[\*\-]\s+(.+)$") {
            if ($null -ne $currentItem) { $items += $currentItem }
            $rawText = $Matches[1].Trim()
            $label = ""
            $detail = $rawText
            if ($rawText -match "^\*\*(.+?)\*\*\s*:?\s*(.*)$") {
                $label = $Matches[1].Trim().TrimEnd(':')
                $detail = $Matches[2].Trim()
            }
            $currentItem = [ordered]@{
                label = $label
                text = $detail
                raw = $rawText
                subitems = @()
            }
        } elseif ($line -match "^\s{2,}[\*\-]\s+(.+)$" -and $null -ne $currentItem) {
            $currentItem.subitems += $Matches[1].Trim()
        }
    }
    if ($null -ne $currentItem) { $items += $currentItem }
    return ,$items
}

function Parse-Chronology {
    param([string]$Text)
    $entries = @()
    $lines = $Text -split "\r?\n"
    $current = $null

    foreach ($line in $lines) {
        if ($line -match "^(\d+)\.\s+(.+)$") {
            if ($null -ne $current) { $entries += $current }
            $num = [int]$Matches[1]
            $rest = $Matches[2].Trim()
            $title = "Session Event $num"
            $desc = $rest
            if ($rest -match "^\*\*(.+?)\*\*\s*:?\s*(.*)$") {
                $title = $Matches[1].Trim().TrimEnd(':')
                $desc = $Matches[2].Trim()
            }
            $current = [ordered]@{
                step = $num
                title = $title
                summary = $desc
                details = @()
            }
        } elseif ($line -match "^\s+[\*\-]\s+(.+)$" -and $null -ne $current) {
            $current.details += $Matches[1].Trim()
        }
    }
    if ($null -ne $current) { $entries += $current }
    return ,$entries
}

function Parse-Quests {
    param([string]$SectionBody, [string]$Category)
    $quests = @()
    $subs = Get-H3Sections -SectionBody $SectionBody
    foreach ($key in $subs.Keys) {
        if ($key -eq "_intro") { continue }
        $cleanTitle = ($key -replace "^\d+\.\s*", "").Trim()
        $bullets = Parse-BulletList -Text $subs[$key]
        $quests += [ordered]@{
            title = $cleanTitle
            category = $Category
            attributes = $bullets
        }
    }
    return ,$quests
}

# 1. Parse Overview & Chronicle
$overviewDoc = Parse-MarkdownDoc (Join-Path $CampaignDir "campaign_overview_chronicle.md")
$overviewSections = Get-H2Sections $overviewDoc.body
$narrativeRaw = $overviewSections["Grand Narrative Recap"]
$narrativeParas = @($narrativeRaw -split "\r?\n\r?\n" | Where-Object { -not [string]::IsNullOrWhiteSpace($_) -and $_.Trim() -ne "---" } | ForEach-Object { $_.Trim() })

# 2. Parse Party & Inventory
$partyDoc = Parse-MarkdownDoc (Join-Path $CampaignDir "party_roster_alton_s_inventory.md")
$partySections = Get-H2Sections $partyDoc.body
$equipSubs = Get-H3Sections $partySections["Alton's Equipment, Tools & Tomes"]

# 3. Parse Quests
$questDoc = Parse-MarkdownDoc (Join-Path $CampaignDir "quest_log_leads.md")
$questSections = Get-H2Sections $questDoc.body

# 4. Parse World & NPCs
$worldDoc = Parse-MarkdownDoc (Join-Path $CampaignDir "world_atlas_lore_npc_directory.md")
$worldSections = Get-H2Sections $worldDoc.body
$atlasSubs = Get-H3Sections $worldSections["World Atlas & Landmarks"]
$playerRulesPath = Join-Path $CampaignDir "player_rules_2024.json"
if (-not (Test-Path $playerRulesPath)) {
    throw "Player rules reference not found: $playerRulesPath"
}
$playerRules = Get-Content -Path $playerRulesPath -Raw -Encoding UTF8 | ConvertFrom-Json

# 5. Load Character JSON Sheets
$characters = @()
$charFiles = Get-ChildItem -Path (Join-Path $CampaignDir "characters") -Filter "*.json" -File | Sort-Object Name
foreach ($cf in $charFiles) {
    $cJson = Get-Content -Path $cf.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
    $characters += [ordered]@{
        id = [System.IO.Path]::GetFileNameWithoutExtension($cf.Name)
        source_file = $cf.Name
        is_archive = $false
        data = $cJson
    }
}

$hasActiveJin = @($characters | Where-Object { $_.id -match "^jin_" -or $_.id -match "monk" }).Count -gt 0
$archiveMonkPath = Join-Path $CampaignDir "characters/archive/human_monk_lv1.json"
if (-not $hasActiveJin -and (Test-Path $archiveMonkPath)) {
    $monkJson = Get-Content -Path $archiveMonkPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $characters += [ordered]@{
        id = "jin_monk_lv1_archive"
        source_file = "archive/human_monk_lv1.json"
        is_archive = $true
        note = "Lv 1 baseline sheet (Jin is Lv 3 in current campaign logs)"
        data = $monkJson
    }
}

# Build Final Payload
$payload = [ordered]@{
    generated_at = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
    overview = [ordered]@{
        meta = $overviewDoc.meta
        snapshot = (Parse-BulletList $overviewSections["Current Status Snapshot"])
        chronology = (Parse-Chronology $overviewSections["Session Chronology"])
        narrative = $narrativeParas
    }
    party = [ordered]@{
        meta = $partyDoc.meta
        roster = (Parse-MarkdownTable $partySections["Party Roster (Level 3)"])
        wealth = (Parse-MarkdownTable $partySections["Alton's Wealth & Finances"])
        buffs = (Parse-MarkdownTable $partySections["Alton's Active Buffs & Status Effects"])
        combat_quickref = (Parse-BulletList $equipSubs["Weapons & Combat Quick-Reference (Level 3 Rogue)"])
        gear = (Parse-BulletList $equipSubs["Gear & Supplies"])
        tomes_consumables = (Parse-BulletList $equipSubs["Spellbooks & Consumables"])
        shared_loot = (Parse-BulletList $partySections["Party Shared Loot & Fallen Allies"])
    }
    quests = [ordered]@{
        meta = $questDoc.meta
        active = (Parse-Quests $questSections["Active Quests"] "active")
        leads = (Parse-Quests $questSections["Pending & Unexplored Leads"] "lead")
        completed = (Parse-Quests $questSections["Completed Quests"] "completed")
    }
    world = [ordered]@{
        meta = $worldDoc.meta
        regional_lore = (Parse-BulletList $worldSections["Regional Lore & Game Mechanics"])
        shadowdale_landmarks = (Parse-MarkdownTable $atlasSubs["Shadowdale *(Current Hub)*"])
        regional_locations = (Parse-MarkdownTable $atlasSubs["Regional & Hidden Locations"])
        npcs = (Parse-MarkdownTable $worldSections["Contacts & NPC Directory"])
    }
    player_rules = @($playerRules)
    sheets = $characters
    references = [ordered]@{
        owl_familiar = [ordered]@{
            name = "Alton's Owl Familiar"
            ac = 11
            hp = 1
            speed = "5 ft, Fly 60 ft"
            senses = "Darkvision 120 ft, Passive Perception 13"
            traits = @(
                "Flyby: Doesn't provoke opportunity attacks when flying out of an enemy's reach.",
                "Keen Hearing and Sight: Advantage on Wisdom (Perception) checks relying on hearing or sight.",
                "Help Action Loop: Swoop within 5 ft, take Help action (grants Alton Advantage + 2d6 Sneak Attack), fly away safely.",
                "Telepathic Link (100 ft): See and hear through the owl's eyes using an Action."
            )
        }
        natloom_poisons = @(
            @{ name = "Death Dance"; status = "Locked (Requires gold to unlock recipe)" },
            @{ name = "Prespra"; status = "Locked (Requires gold to unlock recipe)" },
            @{ name = "Ulcron"; status = "Locked (Requires gold to unlock recipe)" },
            @{ name = "Yellow Death"; status = "Locked (Requires gold to unlock recipe)" }
        )
    }
}

$jsonOut = $payload | ConvertTo-Json -Depth 12
$jsContent = "// Auto-generated by scripts/build_campaign_site.ps1 -- do not edit manually.`nwindow.CAMPAIGN_DATA = $jsonOut;`n"

$outFile = Join-Path $CampaignDir "site/data/campaign_data.js"
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText((Join-Path $workspaceRoot $outFile), $jsContent, $utf8NoBom)

Write-Host "SUCCESS: Built $outFile ($($jsContent.Length) bytes)"
