/* Screen Builder engine (prototypes/screen-builder/engine/): pure Node, no browser.

   The engine is Joe Gardner's file-format logic lifted out of
   screen-designer-v2.8.2.html. These checks prove two things:

   1. Parity. The engine files, loaded on their own, write exactly what the
      original tool writes: the same .tpj, .tsd, .trv, every .tst, the journey
      JSON and the build script, for the HFISLAND sample and for an edited copy
      of it. The original's script is loaded straight from the HTML file in a
      second sandbox, so an edit to either side shows up here.
   2. Behaviour the Buckholt UI relies on: round trip, version changes, new
      fields, new objects, list SQL inputs.

     node test/screen-builder-engine.js
*/
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const DIR = path.join(__dirname, '..', 'prototypes', 'screen-builder');
const ENGINE = ['data/seed.js', 'engine/formats.js', 'engine/domain.js', 'engine/build.js', 'engine/workbook.js', 'engine/scan.js'];

let pass = 0, fail = 0;
const is = (label, got, want) => { if (String(got) === String(want)) pass++; else { fail++; console.log(`FAIL ${label}: got [${String(got).slice(0, 200)}] want [${String(want).slice(0, 200)}]`); } };
const ok = (label, c) => is(label, !!c, true);

const EXPORT = '; this.__ = { TST, Zip, Journey, Project, Domain, Build, Xlsx, DomainXl, SEED, quickScan, guessType };';

function engineSandbox() {
  const ctx = vm.createContext({ console, TextEncoder, Math, Date, JSON });
  vm.runInContext(ENGINE.map(f => fs.readFileSync(path.join(DIR, f), 'utf8')).join('\n;\n') + EXPORT, ctx, { filename: 'engine' });
  return ctx.__;
}

function originalSandbox() {
  /* The original's engine sections, cut from the HTML by the same markers the
     extraction used, so this side never touches the prototype's files. */
  const html = fs.readFileSync(path.join(DIR, 'screen-designer-v2.8.2.html'), 'utf8');
  const seed = html.match(/<script type="application\/json" id="seed">([\s\S]*?)<\/script>/)[1];
  const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const cut = (from, to) => { const a = js.indexOf(from), b = js.indexOf(to, a); if (a < 0 || b < 0) throw new Error('marker missing: ' + from); return js.slice(a, b); };
  const parts = [
    cut('/* ---- .tst model', '/* =================== Screen Designer prototype'),
    cut('/* =================== v2 domain model', '/* =================== v2 Domain mode UI'),
    'let sampleFn = null;',
    cut('/* ---------- text extraction', '/* ---------- scan dialog'),
    cut('/* =================== Build: SQL script', '/* ---- minimal XLSX writer'),
    cut('/* ---- minimal XLSX writer', '/* ================= Lists mode'),
  ];
  const ctx = vm.createContext({ console, TextEncoder, Math, Date, JSON });
  vm.runInContext('var SEED = ' + seed + ';\n' + parts.join('\n;\n') + EXPORT, ctx, { filename: 'original' });
  return ctx.__;
}

const E = engineSandbox(), O = originalSandbox();

/* Both sides use Math.random for ids and Date for the build stamp: pin them. */
function pinned(fn) {
  const r = Math.random, N = Date.now; let s = 1;
  Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  Date.now = () => 1790000000000;
  try { return fn(); } finally { Math.random = r; Date.now = N; }
}

function run(X, edit) {
  return pinned(() => {
    const sc = new Map(Object.entries(X.SEED.samples).map(([n, t]) => [n, { name: n, root: X.TST.parse(t) }]));
    const D = X.Domain.importProject(X.SEED.project, sc);
    if (edit) edit(X, D);
    const gen = X.Domain.generate(D);
    const screens = new Map([...gen.screens].map(([n, s]) => [n, { name: n, root: s.root }]));
    const proj = X.Project.model({ tpj: gen.tpj, tsd: gen.tsd, trv: gen.trv });
    const jb = X.Journey.buildFromProject(D.project.name, screens, X.SEED.journey, proj, new Set());
    const sql = X.Build.script(D, gen, { pt: 180, type: 1, when: 'fixed' }).text;
    return { D, gen, jb, sql, files: [['tpj', gen.tpj], ['tsd', gen.tsd], ['trv', gen.trv], ...[...gen.screens].map(([n, s]) => [n, s.text])] };
  });
}

/* ---- 1. Parity with the original tool ---- */
const edits = {
  'unchanged': null,
  'edited': (X, D) => {
    const o = D.objects.find(x => x.file === 'frmProposer.tst');
    const p = X.Domain.newProp(o, 'yesno', 'Do you own a dog', o.sections[0].id); o.props.push(p); X.Domain.renameFromLabel(o, p);
    const q = o.props.find(x => x.name === 'txtMemberNumber'); q.label = 'NLA membership number';
    const n = X.Domain.newObject(D, 'Landlord', { order: 9 }); D.objects.push(n);
    const np = X.Domain.newProp(n, 'money', 'Annual rent', n.sections[0].id); n.props.push(np); X.Domain.renameFromLabel(n, np);
    o.props.find(x => x.name === 'optBankrupt').deletedIn = 'next';
  },
};
for (const [name, edit] of Object.entries(edits)) {
  const a = run(E, edit), b = run(O, edit);
  is(`${name}: same number of files`, a.files.length, b.files.length);
  b.files.forEach(([n, t], i) => is(`${name}: ${n} identical to the original`, a.files[i] && a.files[i][1] === t, true));
  is(`${name}: version`, a.gen.version, b.gen.version);
  is(`${name}: journey JSON identical`, JSON.stringify(a.jb.product), JSON.stringify(b.jb.product));
  is(`${name}: journey notes identical`, JSON.stringify(a.jb.notes), JSON.stringify(b.jb.notes));
  is(`${name}: build script identical`, a.sql === b.sql, true);
}

/* ---- 2. Behaviour the UI depends on ---- */
const base = run(E, null);
is('HFISLAND objects', base.D.objects.length, 14);
is('HFISLAND base version', base.D.project.baseVersion, 8);
is('unchanged project stays version 8', base.gen.version, 8);
is('no database changes', base.gen.changes.any, false);
is('journey steps', base.jb.perScreen.length, 6);
is('journey questions', base.jb.mapping.filter(m => m.item && m.item.Type === 'question').length, 146);
ok('every sample .tst round-trips byte for byte', Object.values(E.SEED.samples).every(t => E.TST.serialise(E.TST.parse(t)) === t));

const edited = run(E, edits.edited);
is('edited: version goes to 9', edited.gen.version, 9);
is('edited: one new object', edited.gen.changes.newObjects.length, 1);
is('edited: two new fields', edited.gen.changes.newProps.length, 2);
is('edited: one removed field', edited.gen.changes.deletedProps.length, 1);
ok('edited: new screen generated', edited.gen.screens.has('frmLandlord.tst'));
ok('edited: .tsd marks the removed field deleted in 9', /name="optBankrupt"[\s\S]*?<deleted>9<\/deleted>/.test(edited.gen.tsd));
ok('edited: .tpj lists the new form', /<form name="Landlord"/.test(edited.gen.tpj));
ok('edited: build script creates the new table', /USER_HFISLAND_LANDLORD/.test(edited.sql));

const qs = E.quickScan('PROPERTY DETAILS\nIs the property listed? Yes / No\nNumber of bedrooms:\nSum insured £:\nDate of purchase:');
is('quick scan: one section', qs.length, 1);
is('quick scan: types', qs[0].questions.map(q => q.type).join(','), 'yesno,number,money,date');

console.log(`${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
