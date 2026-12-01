# scripts/fill_dnd_2024_sheet.ps1
# Automates filling the official D&D 2024 Character Sheet PDF (templates/dnd_2024_sheet_fillable.pdf)
# Usage:
#   powershell -File scripts/fill_dnd_2024_sheet.ps1 -CharacterJson "campaigns/dalelands_shadowdale/characters/alton_thornhedge_lv3.json" -OutputFile "campaigns/dalelands_shadowdale/characters/alton_thornhedge_lv3.pdf"

[CmdletBinding()]
param (
    [Parameter(Mandatory=$false)]
    [string]$CharacterJson = "",

    [Parameter(Mandatory=$false)]
    [string]$OutputFile = "",

    [Parameter(Mandatory=$false)]
    [string]$TemplatePath = "templates\dnd_2024_sheet_fillable.pdf"
)

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$workspaceRoot = Split-Path -Parent $scriptDir
Set-Location $workspaceRoot

if (-not (Test-Path $TemplatePath)) {
    Write-Error "Template PDF not found at: $TemplatePath"
    exit 1
}

$csharpCode = @'
using System;
using System.IO;
using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;
using System.Collections.Generic;

public class Pdf2024SheetFiller {
    public static byte[] DecompressZlib(byte[] input, int offset, int length) {
        if (length <= 6) return null;
        using (MemoryStream ms = new MemoryStream(input, offset + 2, length - 6))
        using (DeflateStream ds = new DeflateStream(ms, CompressionMode.Decompress))
        using (MemoryStream outMs = new MemoryStream()) {
            ds.CopyTo(outMs);
            return outMs.ToArray();
        }
    }

    public static string EscapePdfString(string s) {
        if (string.IsNullOrEmpty(s)) return "";
        return s.Replace("\\", "\\\\").Replace("(", "\\(").Replace(")", "\\)").Replace("\r\n", "\r").Replace("\n", "\r");
    }

    public static void Fill(string templatePath, string destPath, Dictionary<string, string> textValues, List<string> checkedBoxes) {
        File.Copy(templatePath, destPath, true);
        byte[] bytes = File.ReadAllBytes(destPath);
        string text = Encoding.ASCII.GetString(bytes);

        // Decompress all ObjStm objects into a map: objNum -> content
        Dictionary<int, string> allObjs = new Dictionary<int, string>();
        var streamMatches = Regex.Matches(text, @"(\d+)\s+(\d+)\s+obj\s*<<([^>]*)>>\s*stream");
        foreach (Match m in streamMatches) {
            string dict = m.Groups[3].Value;
            if (!dict.Contains("/ObjStm")) continue;
            int n = int.Parse(Regex.Match(dict, @"/N\s+(\d+)").Groups[1].Value);
            int first = int.Parse(Regex.Match(dict, @"/First\s+(\d+)").Groups[1].Value);
            int streamStart = m.Index + m.Length;
            while (streamStart < bytes.Length && (bytes[streamStart] == '\r' || bytes[streamStart] == '\n')) streamStart++;
            int streamEnd = text.IndexOf("endstream", streamStart);
            byte[] decomp = DecompressZlib(bytes, streamStart, streamEnd - streamStart);
            if (decomp == null) continue;
            string decoded = Encoding.ASCII.GetString(decomp);
            string header = decoded.Substring(0, first).Trim();
            string body = decoded.Substring(first);
            string[] tokens = header.Split(new char[] { ' ', '\r', '\n', '\t' }, StringSplitOptions.RemoveEmptyEntries);
            for (int i = 0; i < n; i++) {
                int objNum = int.Parse(tokens[i * 2]);
                int start = int.Parse(tokens[i * 2 + 1]);
                int end = (i + 1 < n) ? int.Parse(tokens[i * 2 + 3]) : body.Length;
                allObjs[objNum] = body.Substring(start, end - start).Trim();
            }
        }

        // Map fieldName -> parentObj, list of kidObjs
        Dictionary<string, int> fieldParents = new Dictionary<string, int>();
        Dictionary<string, List<int>> fieldKids = new Dictionary<string, List<int>>();
        foreach (var kvp in allObjs) {
            string content = kvp.Value;
            var tM = Regex.Match(content, @"/T\s*\(([^)]+)\)");
            if (tM.Success) {
                string name = tM.Groups[1].Value;
                fieldParents[name] = kvp.Key;
                List<int> kids = new List<int>();
                var km = Regex.Match(content, @"/Kids\s*\[([^\]]+)\]");
                if (km.Success) {
                    var rm = Regex.Matches(km.Groups[1].Value, @"(\d+)\s+\d+\s+R");
                    foreach (Match r in rm) kids.Add(int.Parse(r.Groups[1].Value));
                }
                fieldKids[name] = kids;
            }
        }

        Dictionary<int, string> modifiedObjs = new Dictionary<int, string>();

        // 1. Process text fields
        foreach (var kvp in textValues) {
            string fieldName = kvp.Key;
            string val = kvp.Value;
            string escapedVal = EscapePdfString(val);

            if (!fieldParents.ContainsKey(fieldName)) {
                continue;
            }

            int pObj = fieldParents[fieldName];
            List<int> kids = fieldKids[fieldName];

            // Parent dictionary
            string pOrig = allObjs[pObj];
            string pMod = Regex.Replace(pOrig, @"/V\s*\([^)]*\)", "/V(" + escapedVal + ")");
            if (!pMod.Contains("/V(")) {
                pMod = pMod.Insert(pMod.Length - 2, "/V(" + escapedVal + ")");
            }
            pMod = Regex.Replace(pMod, @"/DV\s*\([^)]*\)", "/DV(" + escapedVal + ")");
            modifiedObjs[pObj] = pMod;

            // Kid widgets
            foreach (int kObj in kids) {
                if (allObjs.ContainsKey(kObj)) {
                    string kOrig = allObjs[kObj];
                    string kMod = Regex.Replace(kOrig, @"/V\s*\([^)]*\)", "/V(" + escapedVal + ")");
                    if (!kMod.Contains("/V(")) {
                        kMod = kMod.Insert(kMod.Length - 2, "/V(" + escapedVal + ")");
                    }
                    // Remove /AP so viewer renders fresh appearance from /V
                    kMod = Regex.Replace(kMod, @"/AP\s*<<[^>]*>>", "");
                    modifiedObjs[kObj] = kMod;
                }
            }
        }

        // 2. Process check boxes
        if (checkedBoxes != null) {
            foreach (string cbName in checkedBoxes) {
                if (fieldParents.ContainsKey(cbName)) {
                    int pObj = fieldParents[cbName];
                    string pOrig = allObjs[pObj];
                    string pMod = pOrig.Replace("/V/Off", "/V/Yes").Replace("/AS/Off", "/AS/Yes");
                    if (!pMod.Contains("/V/Yes")) {
                        pMod = pMod.Insert(pMod.Length - 2, "/V/Yes/AS/Yes");
                    }
                    modifiedObjs[pObj] = pMod;

                    foreach (int kObj in fieldKids[cbName]) {
                        if (allObjs.ContainsKey(kObj)) {
                            string kOrig = allObjs[kObj];
                            string kMod = kOrig.Replace("/V/Off", "/V/Yes").Replace("/AS/Off", "/AS/Yes");
                            if (!kMod.Contains("/AS/Yes")) {
                                kMod = kMod.Insert(kMod.Length - 2, "/AS/Yes/V/Yes");
                            }
                            modifiedObjs[kObj] = kMod;
                        }
                    }
                }
            }
        }

        // 3. AcroForm 436 with NeedAppearances true
        if (allObjs.ContainsKey(436)) {
            string afOrig = allObjs[436];
            string afMod = afOrig.Replace("/NeedAppearances false", "/NeedAppearances true");
            if (!afMod.Contains("/NeedAppearances true")) {
                afMod = afMod.Insert(2, "/NeedAppearances true");
            }
            modifiedObjs[436] = afMod;
        }

        // 4. Construct incremental update
        long originalLen = bytes.Length;
        long currentOffset = originalLen;
        StringBuilder sb = new StringBuilder();
        Dictionary<int, long> objOffsets = new Dictionary<int, long>();

        List<int> sortedObjIds = new List<int>(modifiedObjs.Keys);
        sortedObjIds.Sort();

        foreach (int objId in sortedObjIds) {
            objOffsets[objId] = currentOffset;
            string block = string.Format("{0} 0 obj\n{1}\nendobj\n", objId, modifiedObjs[objId]);
            sb.Append(block);
            currentOffset += Encoding.ASCII.GetByteCount(block);
        }

        long xrefStart = currentOffset;
        sb.Append("xref\n");
        foreach (int objId in sortedObjIds) {
            sb.Append(string.Format("{0} 1\n", objId));
            sb.Append(string.Format("{0:D10} 00000 n \n", objOffsets[objId]));
        }

        sb.Append("trailer\n");
        sb.Append("<<\n");
        sb.Append("  /Size 10250\n");
        sb.Append("  /Root 1 0 R\n");
        sb.Append("  /Prev 16213128\n");
        sb.Append(">>\n");
        sb.Append("startxref\n");
        sb.Append(xrefStart + "\n");
        sb.Append("%%EOF\n");

        File.AppendAllText(destPath, sb.ToString(), Encoding.ASCII);
    }
}
'@

Add-Type -TypeDefinition $csharpCode

if ([string]::IsNullOrWhiteSpace($CharacterJson)) {
    Write-Host "Pdf2024SheetFiller engine loaded into memory. Call [Pdf2024SheetFiller]::Fill(template, dest, textDict, checkList) from script."
    exit 0
}

if (-not (Test-Path $CharacterJson)) {
    Write-Error "Character data JSON not found at: $CharacterJson"
    exit 1
}

$jsonData = Get-Content -Path $CharacterJson -Raw | ConvertFrom-Json

$textDict = New-Object 'System.Collections.Generic.Dictionary[string,string]'
foreach ($prop in $jsonData.fields.PSObject.Properties) {
    $textDict[$prop.Name] = [string]$prop.Value
}

$checkList = New-Object 'System.Collections.Generic.List[string]'
if ($jsonData.checkedBoxes) {
    foreach ($cb in $jsonData.checkedBoxes) {
        $checkList.Add([string]$cb)
    }
}

if ([string]::IsNullOrWhiteSpace($OutputFile)) {
    $safeName = (($jsonData.fields.Name -replace '[^a-zA-Z0-9]+', '_').Trim('_')).ToLower()
    if ([string]::IsNullOrWhiteSpace($safeName)) {
        $safeName = [System.IO.Path]::GetFileNameWithoutExtension($CharacterJson)
    }
    $jsonDir = Split-Path -Parent $CharacterJson
    if ([string]::IsNullOrWhiteSpace($jsonDir)) { $jsonDir = "characters" }
    $OutputFile = Join-Path $jsonDir "${safeName}.pdf"
}

$outDir = Split-Path -Parent $OutputFile
if ($outDir -and -not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

[Pdf2024SheetFiller]::Fill($TemplatePath, $OutputFile, $textDict, $checkList)
Write-Host "SUCCESS: Generated filled D&D 2024 PDF character sheet at: $OutputFile"
