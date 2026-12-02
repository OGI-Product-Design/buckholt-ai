/* Screen Builder engine: XLSX reader/writer and domain <-> Excel
 *
 * Lifted verbatim from Joe Gardner's screen-designer-v2.8.2.html (in this folder), script lines 3604-3935 (without the Lists UI state line).
 * Brand-free file-format logic: keep it byte-for-byte in step with the original so the
 * .tpj/.tsd/.trv/.tst and journey JSON it writes stay identical. Do not restyle or "tidy" it.
 * test/screen-builder.js checks the outputs against the original tool.
 */
/* ---- minimal XLSX writer and reader (no external libraries) ---- */
const Xlsx = (() => {
  const esc = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const colName = i => { let s = ""; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const colIndex = s => { let n = 0; for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
  const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="4"><font><sz val="10"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="10"/><name val="Arial"/><family val="2"/></font><font><b/><sz val="14"/><name val="Arial"/><family val="2"/></font></fonts>
<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF16222B"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE4E9EC"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF5A6A75"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFD3DADF"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  // sheet: { name, cols:[{h, w, key, list:[...]}], rows:[[...]], plain:true (read-me style) }
  function sheetXml(sh) {
    const out = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'];
    if (!sh.plain) out.push('<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>');
    else out.push('<sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews>');
    out.push("<cols>" + sh.cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.w || 14}" customWidth="1"/>`).join("") + "</cols><sheetData>");
    const cellX = (v, r, c, s) => {
      const ref = colName(c) + (r + 1);
      if (v === null || v === undefined || v === "") return s ? `<c r="${ref}" s="${s}"/>` : "";
      if (typeof v === "number" && isFinite(v)) return `<c r="${ref}"${s ? ` s="${s}"` : ""}><v>${v}</v></c>`;
      return `<c r="${ref}" t="inlineStr"${s ? ` s="${s}"` : ""}><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
    };
    if (sh.plain) {
      sh.rows.forEach((row, r) => out.push(`<row r="${r + 1}">` + row.map((v, c) => cellX(v, r, c, r === 0 ? 4 : (sh.boldRows || []).includes(r) ? 5 : 3)).join("") + "</row>"));
    } else {
      out.push(`<row r="1" ht="30" customHeight="1">` + sh.cols.map((c, i) => cellX(c.h, 0, i, c.key ? 6 : 1)).join("") + "</row>");
      sh.rows.forEach((row, r) => out.push(`<row r="${r + 2}">` + row.map((v, c) => cellX(v, r + 1, c, sh.cols[c] && sh.cols[c].key ? 2 : 3)).join("") + "</row>"));
    }
    out.push("</sheetData>");
    if (!sh.plain) {
      const last = Math.max(2, sh.rows.length + 1);
      out.push(`<autoFilter ref="A1:${colName(sh.cols.length - 1)}${last}"/>`);
      const dv = sh.cols.map((c, i) => c.list ? `<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorTitle="Not an option" error="Pick a value from the list." sqref="${colName(i)}2:${colName(i)}5000"><formula1>"${esc(c.list.join(","))}"</formula1></dataValidation>` : "").filter(Boolean);
      if (dv.length) out.push(`<dataValidations count="${dv.length}">${dv.join("")}</dataValidations>`);
    }
    out.push('<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>');
    return out.join("");
  }
  function write(sheets, title) {
    const files = [];
    files.push({ name: "[Content_Types].xml", text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` });
    files.push({ name: "_rels/.rels", text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>` });
    files.push({ name: "docProps/core.xml", text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(title || "Domain")}</dc:title><dc:creator>Screen Designer</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, "Z")}</dcterms:created></cp:coreProperties>` });
    const defined = sheets.map((s, i) => s.plain ? "" : `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${s.name.replace(/'/g, "''")}'!$A$1:$${colName(s.cols.length - 1)}$${Math.max(2, s.rows.length + 1)}</definedName>`).join("");
    files.push({ name: "xl/workbook.xml", text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets>${defined ? `<definedNames>${defined}</definedNames>` : ""}</workbook>` });
    files.push({ name: "xl/_rels/workbook.xml.rels", text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` });
    files.push({ name: "xl/styles.xml", text: STYLES });
    sheets.forEach((s, i) => files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, text: sheetXml(s) }));
    const blob = Zip.build(files);
    return new Blob([blob], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  /* ---- reader ---- */
  async function unzip(buf) {
    const dv = new DataView(buf), u8 = new Uint8Array(buf), out = new Map();
    let e = buf.byteLength - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("Not an .xlsx file (zip directory missing)");
    const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
    const dec = new TextDecoder();
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("Damaged .xlsx file");
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
      const lnl = dv.getUint16(off + 26, true), lxl = dv.getUint16(off + 28, true), start = off + 30 + lnl + lxl;
      const data = u8.subarray(start, start + csize);
      out.set(name, { method, data });
      p += 46 + nlen + xlen + clen;
    }
    const text = async name => {
      const f = out.get(name) || out.get(name.replace(/^\//, ""));
      if (!f) return null;
      if (f.method === 0) return dec.decode(f.data);
      if (f.method !== 8) throw new Error("Unsupported compression in .xlsx");
      if (typeof DecompressionStream === "undefined") throw new Error("This browser can't read compressed .xlsx files. Use a current Chrome or Edge.");
      const ds = new Blob([f.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return await new Response(ds).text();
    };
    return text;
  }
  const xml = s => new DOMParser().parseFromString(s, "application/xml");
  const all = (d, tag) => [...d.getElementsByTagNameNS("*", tag)];
  async function read(buf) {
    const get = await unzip(buf);
    const wb = xml(await get("xl/workbook.xml") || "");
    const rels = xml(await get("xl/_rels/workbook.xml.rels") || "<x/>");
    const relMap = new Map(all(rels, "Relationship").map(r => [r.getAttribute("Id"), r.getAttribute("Target")]));
    const ssText = await get("xl/sharedStrings.xml");
    const shared = ssText ? all(xml(ssText), "si").map(si => all(si, "t").map(t => t.textContent).join("")) : [];
    const sheets = {};
    for (const s of all(wb, "sheet")) {
      const rid = s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") || s.getAttribute("r:id");
      let target = relMap.get(rid) || ""; target = target.startsWith("/") ? target.slice(1) : "xl/" + target.replace(/^\.\//, "");
      const sx = await get(target); if (!sx) continue;
      const rows = [];
      for (const row of all(xml(sx), "row")) {
        const rIdx = (+row.getAttribute("r") || rows.length + 1) - 1, arr = [];
        for (const c of all(row, "c")) {
          const ref = c.getAttribute("r") || "", ci = ref ? colIndex(ref.replace(/\d+/g, "")) : arr.length, t = c.getAttribute("t");
          let v = "";
          if (t === "inlineStr") v = all(c, "t").map(x => x.textContent).join("");
          else { const ve = all(c, "v")[0]; v = ve ? ve.textContent : ""; if (t === "s") v = shared[+v] ?? ""; else if (t === "b") v = v === "1" ? "TRUE" : "FALSE"; }
          arr[ci] = v;
        }
        rows[rIdx] = arr;
      }
      sheets[s.getAttribute("name")] = rows.map(r => r || []);
    }
    return sheets;
  }
  return { write, read, unzip };
})();

/* =================== Domain ⇄ Excel =================== */
const DomainXl = (() => {
  const TYPE_LABEL = { text: "Text", number: "Number", money: "Money", date: "Date", yesno: "Yes/No", tick: "Tick box", choice: "Choice", info: "Information" };
  const LABEL_TYPE = Object.fromEntries(Object.entries(TYPE_LABEL).map(([k, v]) => [v.toLowerCase(), k]));
  const APPEARS = { step: "Journey step", hidden: "Not in navigation", inside: "Step inside each parent", list: "List on parent's screen" };
  const APPEARS_KEY = Object.fromEntries(Object.entries(APPEARS).map(([k, v]) => [v.toLowerCase(), k]));
  const YN = ["Yes", "No"];
  const yn = v => v ? "Yes" : "No";
  const isYes = v => /^(y|yes|true|1|x|✓)$/i.test(String(v ?? "").trim());
  const str = v => String(v ?? "").trim();
  const numOr = (v, d) => { const n = parseFloat(v); return isNaN(n) ? d : n; };
  const placement = o => !o.parent ? (o.nav ? "step" : "hidden") : (o.nav ? "inside" : "list");
  const showWhenText = conds => conds.map(c => `${c.prop} = ${c.value}`).join("; ");
  const parseShowWhen = s => str(s) ? str(s).split(/[;\n]+/).map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^([A-Za-z_][\w]*)\s*=\s*(yes|no|ticked|not ticked)$/i); return m ? { prop: m[1], value: /^(yes|ticked)$/i.test(m[2]) ? "Yes" : "No" } : { bad: x }; }) : [];
  const empty = v => v === undefined || v === null || v === false || v === "" || v === 0;
  const put = (o, k, v) => { if (o[k] === v || (empty(o[k]) && empty(v))) return; o[k] = v; };
  const status = (isNew, del) => del ? "Removed" : isNew ? "New" : "Existing";

  const COLS = {
    objects: [["Object", 18, 1], ["File", 20, 1], ["Title", 28], ["Description", 28], ["Parent object", 18], ["Repeats", 10, 0, YN], ["Appears as", 22, 0, Object.values(APPEARS)], ["Step", 7], ["Required", 10, 0, YN], ["Risk", 8, 0, YN], ["Status", 12, 0, ["Existing", "New", "Removed", "Remove"]]],
    sections: [["Section key", 12, 1], ["Object", 18], ["Order", 7], ["Section title", 32], ["Show when", 34]],
    questions: [["Object", 16], ["Control name", 20, 1], ["Section", 26], ["Order", 7], ["Question text", 44], ["Type", 13, 0, Object.values(TYPE_LABEL)], ["Database column", 22], ["Journey name", 20], ["List table", 26], ["Required", 10, 0, YN], ["Max length", 10], ["Multi-line", 10, 0, YN], ["Default value", 14], ["Help text", 30], ["Hidden on load", 11, 0, YN], ["Show when", 34], ["In parent list", 11, 0, YN], ["List heading", 18], ["List width", 9], ["In database since", 12, 1], ["Status", 12, 0, ["Existing", "New", "Removed", "Remove"]]],
    items: [["List table", 28], ["Item ID", 12], ["Text", 40], ["Default", 9, 0, YN], ["ABI", 7, 0, YN], ["Deleted", 9, 0, YN]],
    settings: [["List table", 28], ["Product ID", 22], ["Agent ID", 22], ["Portfolio key", 12]],
  };
  const cols = k => COLS[k].map(([h, w, key, list]) => ({ h, w, key: !!key, list }));

  function exportWorkbook(D, lists, gen) {
    const objs = D.objects;
    const objRows = objs.map(o => [o.name, o.file, o.title || "", o.formDesc || "", o.parent ? (objs.find(x => x.file === o.parent) || {}).name || o.parent : "", yn(o.instance === "M"), APPEARS[placement(o)], placement(o) === "step" ? o.order : "", yn(o.required), yn(o.risk), status(o.isNew, o.deleted)]);
    const secRows = [], qRows = [];
    for (const o of objs) {
      o.sections.forEach((s, i) => secRows.push([s.id, o.name, i + 1, s.title, showWhenText(s.showWhen)]));
      const ordBySec = {};
      o.props.forEach(p => {
        const s = o.sections.find(x => x.id === p.section), n = (ordBySec[p.section] = (ordBySec[p.section] || 0) + 1);
        qRows.push([o.name, p.name, s ? s.title : "", n, p.label, TYPE_LABEL[p.type], p.column || "", p.ref || "", p.list || "", p.type === "info" ? "" : yn(p.required), p.maxLength || "", p.type === "text" ? yn(p.multi) : "", p.def || "", p.help || "", yn(p.hidden), showWhenText(p.showWhen), p.type === "info" ? "" : yn(!!p.grid), p.grid ? p.grid.heading : "", p.grid ? p.grid.width : "", p.created && p.type !== "info" ? p.created : "", p.deletedIn ? "Removed" : (!p.created && p.type !== "info") ? "New" : "Existing"]);
      });
    }
    const itemRows = [], setRows = [];
    [...lists.values()].forEach(l => { l.items.forEach(it => itemRows.push([l.name, it.id, it.text, yn(l.link.defaultId === it.id), yn(it.abi), yn(it.deleted)])); setRows.push([l.name, l.link.product || "", l.link.agent || "", l.link.portfolio || ""]); });
    const readMe = [
      [`${D.project.name} domain: ${D.project.description || ""}`],
      [`Exported from Screen Designer on ${new Date().toLocaleString("en-GB")}. Project version ${D.project.baseVersion}; next build version ${gen.version}.`],
      [""], ["How to use this workbook"],
      ["Edit the white cells. Grey columns with a dark-grey heading are keys: don't change them, because they tie each row back to the domain."],
      ["Re-import the workbook from Project ▾ › Import from Excel. You'll see every change before anything is applied."],
      ["Rows you delete are left unchanged on import. To remove something, set its Status to Remove."],
      [""], ["Tabs"],
      ["Objects: one row per screen. Add a row with a new Object name to create one. Parent object is another Object name."],
      ["Sections: groups of questions per object. Leave Section key blank on a new row to add a section."],
      ["Questions: one row per question. Leave Control name blank on a new row; the name, column and journey name are filled in from the question text unless you give them."],
      ["List items and List settings: the list tables defined in Lists. A list's rows replace its items on import."],
      [""], ["Rules"],
      ["Type: Text, Number, Money, Date, Yes/No, Tick box, Choice or Information. The type of a field already in the database can't be changed."],
      ["Show when: control names of Yes/No or tick-box questions on the same object, e.g. optNLAMember = Yes; chkOther = Yes. Any one being true shows the question."],
      ["Order: the order of questions within their section, and of sections within their object."],
      ["Removing an existing field soft-deletes it: it's marked deleted in the .tsd and never dropped from the database."],
    ];
    const sheets = [
      { name: "Read me", plain: true, cols: [{ w: 120 }], rows: readMe, boldRows: [3, 8, 14] },
      { name: "Objects", cols: cols("objects"), rows: objRows },
      { name: "Sections", cols: cols("sections"), rows: secRows },
      { name: "Questions", cols: cols("questions"), rows: qRows },
      { name: "List items", cols: cols("items"), rows: itemRows },
      { name: "List settings", cols: cols("settings"), rows: setRows },
    ];
    return Xlsx.write(sheets, `${D.project.name} domain`);
  }

  /* ---- import: apply to a copy, report what changed ---- */
  function table(rows, name, warn) {
    if (!rows) return null;
    const head = (rows[0] || []).map(h => str(h).toLowerCase());
    const idx = h => head.indexOf(h.toLowerCase());
    const out = [];
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r] || []; if (!row.some(v => str(v))) continue;
      const get = h => { const i = idx(h); return i < 0 ? undefined : row[i]; };
      out.push({ r: r + 1, get, has: h => idx(h) >= 0 });
    }
    return out;
  }
  function importWorkbook(sheets, D0, lists0) {
    const D = JSON.parse(JSON.stringify(D0)), lists = new Map(JSON.parse(JSON.stringify([...lists0.entries()])));
    const warn = [], log = { objects: { added: 0, updated: 0, removed: 0 }, sections: { added: 0, updated: 0 }, questions: { added: 0, updated: 0, removed: 0 }, lists: { updated: 0, added: 0 } };
    const tab = n => { const k = Object.keys(sheets).find(x => x.trim().toLowerCase() === n.toLowerCase()); return k ? sheets[k] : null; };
    const W = (sheet, r, msg) => warn.push(`${sheet} row ${r}: ${msg}`);
    if (!tab("Objects") && !tab("Questions") && !tab("List items")) throw new Error("This workbook has none of the expected tabs (Objects, Questions, List items). Export from Screen Designer first and edit that.");
    const byName = n => D.objects.find(o => o.name.toLowerCase() === str(n).toLowerCase());
    const snap = o => JSON.stringify(o);
    // Objects
    for (const row of table(tab("Objects")) || []) {
      const name = str(row.get("Object")); if (!name) { W("Objects", row.r, "no Object name, skipped"); continue; }
      let o = byName(name); const st = str(row.get("Status")).toLowerCase();
      if (!o) {
        if (st === "remove" || st === "removed") continue;
        const clean = Domain.pascal(name); if (!clean) { W("Objects", row.r, `“${name}” isn't a valid name`); continue; }
        o = Domain.newObject(D, clean, { order: 0 }); o.formDesc = o.title; D.objects.push(o); log.objects.added++;
      }
      const before = snap(o);
      if (st === "remove") { if (D.objects.some(x => x.parent === o.file && !x.deleted)) W("Objects", row.r, `${o.name} has child objects, so it wasn't removed`); else if (o.isNew) { D.objects.splice(D.objects.indexOf(o), 1); log.objects.removed++; continue; } else o.deleted = true; }
      if (row.has("Title") && str(row.get("Title"))) { if (str(row.get("Title")) !== o.title) { o.title = str(row.get("Title")); o.titleEdited = true; } }
      if (row.has("Description") && str(row.get("Description"))) put(o, "formDesc", str(row.get("Description")));
      if (row.has("Parent object")) { const pn = str(row.get("Parent object")); if (!pn) o.parent = ""; else { const par = byName(pn); if (!par || par === o) W("Objects", row.r, `parent “${pn}” not found, left as it was`); else o.parent = par.file; } }
      if (row.has("Repeats")) put(o, "instance", isYes(row.get("Repeats")) ? "M" : "S");
      if (row.has("Appears as")) { const a = APPEARS_KEY[str(row.get("Appears as")).toLowerCase()]; if (a) { if ((a === "inside" || a === "list") && !o.parent) W("Objects", row.r, `“${APPEARS[a]}” needs a parent object`); else if (a === "list" && o.instance !== "M") W("Objects", row.r, "only repeating objects can be a list on the parent's screen"); else { put(o, "nav", a === "step" || a === "inside"); if (a === "step" && !o.order) o.order = 1; } } else if (str(row.get("Appears as"))) W("Objects", row.r, `unknown “Appears as” value`); }
      if (row.has("Step") && str(row.get("Step"))) put(o, "order", numOr(row.get("Step"), o.order));
      if (row.has("Required")) put(o, "required", isYes(row.get("Required")));
      if (row.has("Risk")) put(o, "risk", isYes(row.get("Risk")));
      if (snap(o) !== before && !o.isNew) log.objects.updated++;
    }
    // list placement: make sure lists exist on parents for "list" children, and not otherwise
    for (const o of D.objects) {
      const par = o.parent && D.objects.find(x => x.file === o.parent);
      D.objects.forEach(x => { if (x !== par) x.lists = x.lists.filter(l => l.child !== o.file || !x || x.file === o.parent); });
      if (par && !o.nav && o.instance === "M" && !par.lists.some(l => l.child === o.file)) { const s = par.sections[par.sections.length - 1] || (par.sections.push({ id: Domain.uid("s"), title: par.title, group: null, showWhen: [] }), par.sections[par.sections.length - 1]); par.lists.push({ id: Domain.uid("l"), name: "lvw" + o.name, child: o.file, section: s.id, label: o.title, cols: [], showWhen: [] }); }
      if (par && (o.nav || o.instance !== "M")) par.lists = par.lists.filter(l => l.child !== o.file);
    }
    // Sections
    const secOrder = new Map();
    for (const row of table(tab("Sections")) || []) {
      const o = byName(row.get("Object")); if (!o) { W("Sections", row.r, `object “${str(row.get("Object"))}” not found`); continue; }
      const key = str(row.get("Section key")), title = str(row.get("Section title"));
      let s = key && o.sections.find(x => x.id === key);
      if (!s) { if (key) { W("Sections", row.r, `section key ${key} not found on ${o.name}`); continue; } if (!title) continue; s = { id: Domain.uid("s"), title, group: null, showWhen: [] }; o.sections.push(s); log.sections.added++; }
      const before = snap(s);
      if (title) put(s, "title", title);
      if (row.has("Show when")) { const sw = parseShowWhen(row.get("Show when")); sw.filter(c => c.bad).forEach(c => W("Sections", row.r, `couldn't read show-when “${c.bad}”`)); if (JSON.stringify(sw.filter(c => !c.bad)) !== JSON.stringify(s.showWhen)) s.showWhen = sw.filter(c => !c.bad); }
      if (row.has("Order")) secOrder.set(s.id, numOr(row.get("Order"), 999));
      if (snap(s) !== before && key) log.sections.updated++;
    }
    for (const o of D.objects) if (o.sections.some(s => secOrder.has(s.id))) { const cur = new Map(o.sections.map((s, i) => [s.id, i + 1])); o.sections.sort((a, b) => (secOrder.get(a.id) ?? cur.get(a.id)) - (secOrder.get(b.id) ?? cur.get(b.id))); }
    // Questions
    const qOrder = new Map();
    for (const row of table(tab("Questions")) || []) {
      const o = byName(row.get("Object")); if (!o) { W("Questions", row.r, `object “${str(row.get("Object"))}” not found`); continue; }
      const cn = str(row.get("Control name")), st = str(row.get("Status")).toLowerCase(), label = str(row.get("Question text"));
      const tRaw = str(row.get("Type")).toLowerCase(), type = LABEL_TYPE[tRaw];
      let p = cn && o.props.find(x => x.name.toLowerCase() === cn.toLowerCase()), added = false;
      const secTitle = str(row.get("Section"));
      const findSec = () => { if (!secTitle) return null; let s = o.sections.find(x => x.title.toLowerCase() === secTitle.toLowerCase()); if (!s) { s = { id: Domain.uid("s"), title: secTitle, group: null, showWhen: [] }; o.sections.push(s); log.sections.added++; } return s; };
      if (!p) {
        if (st === "remove" || st === "removed") continue;
        if (!label) { W("Questions", row.r, "new question has no question text, skipped"); continue; }
        if (!type) { W("Questions", row.r, `new question needs a Type (${Object.values(TYPE_LABEL).join(", ")})`); continue; }
        const s = findSec() || o.sections[o.sections.length - 1] || (o.sections.push({ id: Domain.uid("s"), title: o.title, group: null, showWhen: [] }), o.sections[0]);
        p = Domain.newProp(o, type, label, s.id);
        if (cn) { if (/^[A-Za-z][A-Za-z0-9_]*$/.test(cn)) { p.name = cn; p.autoName = false; } else W("Questions", row.r, `control name “${cn}” isn't valid; generated ${p.name} instead`); }
        o.props.push(p); added = true; log.questions.added++;
      }
      const before = snap(p);
      if (st === "remove") { if (o.props.some(x => x !== p && !x.deletedIn && x.showWhen.some(c => c.prop === p.name))) W("Questions", row.r, `${p.name} is used in another question's Show when, so it wasn't removed`); else if (!p.created || p.type === "info") { o.props.splice(o.props.indexOf(p), 1); log.questions.removed++; continue; } else { p.deletedIn = "next"; } }
      else if (p.deletedIn === "next" && st === "existing") p.deletedIn = null;
      if (label && label !== p.label) { p.label = label; if (added || !p.created) Domain.renameFromLabel(o, p); }
      if (type && type !== p.type) { if (p.created && p.type !== "info") W("Questions", row.r, `${p.name} is already in the database, so its type stays ${TYPE_LABEL[p.type]}`); else { p.type = type; p.ctlType = Domain.TYPES[type].ctl; } }
      else if (tRaw && !type) W("Questions", row.r, `unknown type “${row.get("Type")}”`);
      const s = findSec(); if (s) put(p, "section", s.id);
      const setS = (h, k, up) => { if (row.has(h)) { const v = str(row.get(h)); if (v !== "" || !added) { const nv = up ? v.toUpperCase() : v; if (nv !== (p[k] || "")) { p[k] = nv; if (k === "column" || k === "ref") p.autoName = false; } } } };
      setS("Database column", "column", true); setS("Journey name", "ref"); setS("List table", "list", true); setS("Default value", "def"); setS("Help text", "help");
      if (p.type !== "info") { if (row.has("Required")) put(p, "required", isYes(row.get("Required"))); if (row.has("Max length") && str(row.get("Max length"))) put(p, "maxLength", Math.max(0, Math.round(numOr(row.get("Max length"), p.maxLength)))); if (row.has("Multi-line") && p.type === "text") put(p, "multi", isYes(row.get("Multi-line"))); }
      if (row.has("Hidden on load")) put(p, "hidden", isYes(row.get("Hidden on load")));
      if (row.has("Show when")) { const sw = parseShowWhen(row.get("Show when")); sw.filter(c => c.bad).forEach(c => W("Questions", row.r, `couldn't read show-when “${c.bad}”`)); if (JSON.stringify(sw.filter(c => !c.bad)) !== JSON.stringify(p.showWhen)) p.showWhen = sw.filter(c => !c.bad); }
      if (row.has("In parent list") && p.type !== "info") { if (isYes(row.get("In parent list"))) { const g = { heading: str(row.get("List heading")) || (p.grid && p.grid.heading) || p.label.slice(0, 20), width: Math.round(numOr(row.get("List width"), (p.grid && p.grid.width) || 100)) }; if (!p.grid || p.grid.heading !== g.heading || p.grid.width !== g.width) p.grid = g; } else if (p.grid) p.grid = null; }
      if (row.has("Order")) qOrder.set(p.id, numOr(row.get("Order"), 999));
      if (!added && snap(p) !== before) { if (p.deletedIn === "next" && st === "remove") log.questions.removed++; else log.questions.updated++; }
    }
    for (const o of D.objects) if (o.props.some(p => qOrder.has(p.id))) {
      const pos = new Map(o.props.map((p, i) => [p.id, i])), so = new Map(o.sections.map((s, i) => [s.id, i]));
      o.props.sort((a, b) => ((so.get(a.section) ?? 99) - (so.get(b.section) ?? 99)) || ((qOrder.get(a.id) ?? 1e4 + pos.get(a.id)) - (qOrder.get(b.id) ?? 1e4 + pos.get(b.id))));
    }
    // show-when references must exist
    for (const o of D.objects) o.props.forEach(p => p.showWhen.forEach(c => { if (!o.props.some(x => x.name === c.prop)) warn.push(`Questions: ${o.name}.${p.name} shows when ${c.prop}, which isn't on ${o.name}`); }));
    // Lists
    const itemRows = table(tab("List items"));
    if (itemRows) {
      const grouped = new Map();
      for (const row of itemRows) { const n = str(row.get("List table")).toUpperCase(); if (!n) continue; if (!/^LIST_[A-Z0-9_]+$/.test(n)) { W("List items", row.r, `“${n}” isn't a valid list table name`); continue; } if (!grouped.has(n)) grouped.set(n, []); grouped.get(n).push(row); }
      for (const [n, rows] of grouped) {
        const existed = lists.has(n), l = existed ? lists.get(n) : { name: n, items: [], link: { product: "", agent: "", portfolio: "", defaultId: "" }, isNew: true };
        const before = snap(l), used = new Set();
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
        l.items = rows.map(row => {
          let id = str(row.get("Item ID")).toUpperCase();
          if (!id) { do { id = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join(""); } while (used.has(id)); }
          if (id.length > 8) W("List items", row.r, `ID ${id} is longer than 8 characters`);
          if (used.has(id)) W("List items", row.r, `ID ${id} appears twice in ${n}`);
          used.add(id);
          if (isYes(row.get("Default"))) l.link.defaultId = id;
          return { id, text: str(row.get("Text")), abi: isYes(row.get("ABI")), deleted: isYes(row.get("Deleted")) };
        });
        if (!l.items.some(i => i.id === l.link.defaultId)) l.link.defaultId = "";
        lists.set(n, l);
        if (!existed) log.lists.added++; else if (snap(l) !== before) log.lists.updated++;
      }
    }
    for (const row of table(tab("List settings")) || []) {
      const n = str(row.get("List table")).toUpperCase(); const l = lists.get(n); if (!l) continue;
      const before = snap(l.link);
      if (row.has("Product ID")) put(l.link, "product", str(row.get("Product ID"))); if (row.has("Agent ID")) put(l.link, "agent", str(row.get("Agent ID"))); if (row.has("Portfolio key")) put(l.link, "portfolio", str(row.get("Portfolio key")));
      if (snap(l.link) !== before && !itemRows) log.lists.updated++;
    }
    const total = log.objects.added + log.objects.updated + log.objects.removed + log.sections.added + log.sections.updated + log.questions.added + log.questions.updated + log.questions.removed + log.lists.added + log.lists.updated;
    return { D, lists, log, warn, total };
  }
  return { exportWorkbook, importWorkbook };
})();
const LIST_RE = /^LIST_[A-Z0-9_]{1,100}$/;
const baseOf = name => name.replace(/^LIST_/, "");
