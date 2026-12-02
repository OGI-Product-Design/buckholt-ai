/* Screen Builder engine: reading documents and the rule-based question scan
 *
 * Lifted verbatim from Joe Gardner's screen-designer-v2.8.2.html (in this folder), script lines 3219-3349.
 * Brand-free file-format logic: keep it byte-for-byte in step with the original so the
 * .tpj/.tsd/.trv/.tst and journey JSON it writes stay identical. Do not restyle or "tidy" it.
 * test/screen-builder.js checks the outputs against the original tool.
 */
let sampleFn = null; // set when the page runs inside Claude (window.claude); see app/main.js
/* ---------- text extraction ---------- */
async function docText(file) {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (["txt", "md", "csv", "tsv"].includes(ext)) return await file.text();
  const buf = await file.arrayBuffer();
  if (ext === "docx") {
    const get = await Xlsx.unzip(buf), x = await get("word/document.xml");
    if (!x) throw new Error("That Word file has no document text.");
    const d = new DOMParser().parseFromString(x, "application/xml"), W = "*";
    return [...d.getElementsByTagNameNS(W, "p")].map(p => {
      let s = "";
      p.querySelectorAll("*").forEach(n => { const ln = n.localName; if (ln === "t") s += n.textContent; else if (ln === "tab") s += " "; else if (ln === "checkBox" || (ln === "sym")) s += " ☐ "; });
      return s;
    }).join("\n");
  }
  if (ext === "pdf") return pdfText(new Uint8Array(buf));
  throw new Error("Choose a Word (.docx), PDF or text file.");
}
function a85(u8) {
  let s = ""; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
  s = s.replace(/^\s*<~/, "").replace(/~>[\s\S]*$/, "").replace(/\s+/g, "");
  const out = []; let i = 0;
  while (i < s.length) {
    if (s[i] === "z") { out.push(0, 0, 0, 0); i++; continue; }
    let chunk = s.slice(i, i + 5); i += 5; const pad = 5 - chunk.length; chunk += "uuuu".slice(0, pad);
    let n = 0; for (const c of chunk) n = n * 85 + (c.charCodeAt(0) - 33);
    const b = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    out.push(...b.slice(0, 4 - pad));
  }
  return new Uint8Array(out);
}
async function pdfText(u8) {
  let raw = ""; for (let i = 0; i < u8.length; i += 8192) raw += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
  const out = [];
  const re = /<<([\s\S]*?)>>\s*stream\r?\n/g; let m;
  while ((m = re.exec(raw))) {
    const start = m.index + m[0].length, end = raw.indexOf("endstream", start); if (end < 0) break;
    let data = u8.subarray(start, end);
    let content;
    if (/\/ASCII85Decode/.test(m[1])) data = a85(data);
    if (/\/FlateDecode/.test(m[1])) {
      if (/\/(Image|XObject|DCTDecode)/.test(m[1]) && !/\/Length/.test("")) { if (/\/Subtype\s*\/Image/.test(m[1])) continue; }
      try { const ds = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate")); const ab = new Uint8Array(await new Response(ds).arrayBuffer()); content = ""; for (let i = 0; i < ab.length; i += 8192) content += String.fromCharCode.apply(null, ab.subarray(i, i + 8192)); }
      catch (e) { continue; }
    } else if (!/\/Filter/.test(m[1])) { content = raw.slice(start, end); } else continue;
    if (!/BT[\s\S]*?ET/.test(content)) continue;
    const blocks = content.match(/BT[\s\S]*?ET/g) || [];
    for (const b of blocks) {
      let line = "";
      const tok = /\((?:\\.|[^\\)])*\)\s*(?:Tj|'|")|\[(?:[^\]]*)\]\s*TJ|(?:-?\d*\.?\d+\s+){2}(?:Td|TD)|T\*|(?:-?\d*\.?\d+\s+){6}Tm/g; let t;
      while ((t = tok.exec(b))) {
        const s = t[0];
        if (/T[dD]$|T\*$|Tm$/.test(s)) { const nums = s.match(/-?\d*\.?\d+/g) || []; const dy = /Tm$/.test(s) ? 1 : +(nums[1] || 0); if (/T\*$/.test(s) || Math.abs(dy) > 0.5) { if (line.trim()) out.push(line); line = ""; } continue; }
        const strs = s.match(/\((?:\\.|[^\\)])*\)/g) || [];
        const kern = /TJ$/.test(s);
        strs.forEach(st => { line += st.slice(1, -1).replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (q, c) => ({ n: "\n", r: "", t: " ", b: "", f: "", "(": "(", ")": ")", "\\": "\\" })[c] ?? String.fromCharCode(parseInt(c, 8))); });
        if (kern && /\)\s*-?\d{3,}/.test(s)) line += "";
      }
      if (line.trim()) out.push(line);
    }
  }
  const text = out.join("\n").replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u024F£☐□]/g, "");
  if (text.replace(/\s/g, "").length < 40) throw new Error("Couldn't read the text in that PDF (it may be scanned or use embedded fonts). Try a Word or text version.");
  return text;
}

/* ---------- quick scan (rule-based) ---------- */
const CLIENT_RX = /\b(title|forename|first name|surname|last name|full name|your name|date of birth|d\.?o\.?b|e-?mail|telephone|phone|mobile|postcode|post code|address)\b/i;
function guessType(q, opts) {
  const s = q.toLowerCase();
  if (opts && opts.length >= 2) { const o = opts.map(x => x.toLowerCase()); if (o.length === 2 && o.includes("yes") && o.includes("no")) return "yesno"; return "choice"; }
  if (/\bdate\b|\bwhen did\b|\bwhen was\b|d\.o\.b|\bdob\b/.test(s)) return "date";
  if (/£|\bvalue\b|sum insured|\bamount\b|\bcost\b|\bprice\b|\bpremium\b|\brent(al)? income\b|\bturnover\b|\bincome\b/.test(s)) return "money";
  if (/how many|number of|\bno\.? of\b|how long|\byears?\b(?! of age)|\bbedrooms?\b|\bstoreys\b|\bfloors\b|\bage\b/.test(s) && !/\?\s*$/.test(s) || /^how many|^how long/.test(s)) return "number";
  if (/^(are|is|do|does|did|have|has|had|will|was|were|can|could|should|would|any)\b/.test(s) && /\?$/.test(s.trim())) return "yesno";
  return "text";
}
function quickScan(text) {
  const lines = text.split(/\r?\n/).map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const sections = []; let cur = null; const seen = new Set();
  const sec = t => { cur = { title: t, questions: [] }; sections.push(cur); };
  const OPT_RX = /(?:☐|□|\[\s?\]|○|◯|❑)\s*([^☐□\[○◯❑]+)/g;
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i];
    if (l.length > 220 || l.length < 3) continue;
    const bare = l.replace(/^(\(?[a-z0-9]{1,3}[.)]|\d+(\.\d+)*\.?|q\d+[.:)]?|section \d+[:.]?|part [a-z0-9]+[:.]?)\s+/i, "").trim();
    const isHeading = !/[?:]$/.test(l) && (( /^[A-Z0-9 &/,'()-]{4,60}$/.test(l) && /[A-Z]{3}/.test(l)) || /^(section|part)\s+[a-z0-9]+\b/i.test(l) || (/^\d+(\.\d+)?\.?\s+[A-Z][A-Za-z ,&'/-]{3,50}$/.test(l) && i + 1 < lines.length && /[?:]/.test(lines[i + 1])));
    if (isHeading) { const t = bare.replace(/^[-–:.\s]+/, "").replace(/\s*[-–:]+\s*$/, ""); if (t.length >= 3) sec(t.replace(/\b([A-Z])([A-Z]+)\b/g, (q, a, b) => a + b.toLowerCase())); continue; }
    let opts = [];
    const qPart = l.split(/(?:☐|□|\[\s?\]|○|◯|❑)/)[0];
    let m; OPT_RX.lastIndex = 0; while ((m = OPT_RX.exec(l))) { const o = m[1].trim().replace(/[.;,]$/, ""); if (o && o.length < 60) opts.push(o); }
    let j = i + 1; while (j < lines.length && /^(☐|□|\[\s?\]|○|◯|❑)/.test(lines[j])) { OPT_RX.lastIndex = 0; while ((m = OPT_RX.exec(lines[j]))) opts.push(m[1].trim()); j++; }
    const yn = /\b(yes\s*(\/|or|\|)?\s*no)\b\s*$/i.test(qPart) || /\byes\s*\/\s*no\b/i.test(l);
    let q = qPart.replace(/\b(yes\s*(\/|or|\|)?\s*no)\b\s*$/i, "").replace(/[_.…]{3,}.*$/, "").replace(/\(please (tick|circle|delete)[^)]*\)/i, "").trim();
    q = q.replace(/^(\(?[a-z0-9]{1,3}[.)]|\d+(\.\d+)*\.?|q\d+[.:)]?)\s+/i, "").trim();
    const looksQ = /\?$/.test(q) || (/:$/.test(q) && q.length <= 80) || opts.length >= 2 || yn || /[_.…]{3,}/.test(l);
    if (!looksQ) continue;
    q = q.replace(/:$/, "").replace(/\s*\*$/, "").replace(/\s*\(?£\)?\s*$/, "").replace(/:$/, "").trim();
    if (q.length < 3 || q.split(" ").length > 40 || !/[A-Za-z]{2}/.test(q)) continue;
    const key = q.toLowerCase(); if (seen.has(key)) continue; seen.add(key);
    if (yn && !opts.length) opts = ["Yes", "No"];
    if (j > i + 1) i = j - 1;
    const type = guessType(q, opts);
    if (!cur) sec("General");
    cur.questions.push({ text: q.charAt(0).toUpperCase() + q.slice(1), type: /give details|please provide|describe|explain/i.test(q) ? "text" : type, multi: /give details|please provide|describe|explain/i.test(q), options: type === "choice" ? opts : [], required: /\*\s*$/.test(qPart), skip: /signature|i declare|i confirm|office use|for official use/i.test(q) || /declaration/i.test(cur.title) });
  }
  return sections.filter(s => s.questions.length);
}
async function claudeScan(text, signal) {
  const prompt = `You are helping an insurance product team design a data-capture journey for a UK insurance product. Below is the text of a document (for example a proposal form, statement of fact or underwriting guide). Extract the questions an applicant or broker must answer, grouped into the document's sections.

Rules:
- Keep each question's wording close to the document, in British English, and make it a proper question or label.
- Don't invent questions. Skip signatures, declarations, office-use boxes and instructions.
- type is one of: "text", "number", "money", "date", "yesno", "tick", "choice".
- options: only for "choice", the listed answers in order. Use "yesno" for Yes/No questions, not "choice".
- required: true only if the document marks it as required.
- At most 150 questions.

Return ONLY JSON, no other text, in this shape:
{"sections":[{"title":"string","questions":[{"text":"string","type":"text","options":[],"required":false}]}]}

Document text:
"""
${text.slice(0, 60000)}
"""`;
  const data = await sampleFn.json(prompt, { modelTier: "default", signal });
  const okType = new Set(["text", "number", "money", "date", "yesno", "tick", "choice"]);
  return (data && Array.isArray(data.sections) ? data.sections : []).map(s => ({ title: String(s.title || "General").slice(0, 80), questions: (Array.isArray(s.questions) ? s.questions : []).map(q => ({ text: String(q.text || "").trim().slice(0, 200), type: okType.has(q.type) ? q.type : "text", options: Array.isArray(q.options) ? q.options.map(String).slice(0, 40) : [], required: !!q.required })).filter(q => q.text) })).filter(s => s.questions.length);
}

