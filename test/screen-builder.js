/* Screen Builder (prototypes/screen-builder/): the Buckholt rebuild of
   screen-designer-v2.8.2.html, end to end in a browser. The engine itself is
   checked against the original by test/screen-builder-engine.js (no browser).

     node test/screen-builder.js
*/
const { launch, BASE, STILL, counter } = require('./config');
const t = counter();
const { is, ok } = t;
const ROOT = BASE + '/prototypes/screen-builder/';

async function open(browser, url, viewport) {
  const context = await browser.newContext({ viewport: viewport || { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.addInitScript(() => { window.SB_FAST = true; try { localStorage.clear(); } catch (e) {} });
  await page.goto(url);
  await page.addStyleTag({ content: STILL });
  await page.waitForFunction(() => document.querySelector('#main').children.length > 0);
  return page;
}
const modalOpen = p => p.waitForSelector('.modal.show', { state: 'visible' });
/* Illustrations never cut off: every visible drawing lies inside each
   ancestor that clips (any overflow but visible), to the pixel. */
const illusCut = p => p.evaluate(async () => {
  const imgs = [...document.querySelectorAll('img.sb-illus')].filter(i => i.offsetParent);
  imgs.forEach(i => i.loading = 'eager'); await Promise.all(imgs.map(i => i.decode().catch(() => null)));
  const bad = [];
  for (const i of imgs) { const r = i.getBoundingClientRect();
    for (let a = i.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
      const c = a.getBoundingClientRect(), bt = parseFloat(cs.borderTopWidth), bl = parseFloat(cs.borderLeftWidth);
      const top = c.top + bt, left = c.left + bl, bottom = top + a.clientHeight, right = left + a.clientWidth;
      /* only what scrolling cannot reach: compare with the scrolled content box */
      const st = a.scrollTop, sl = a.scrollLeft;
      if (r.top + st < top - 1 && st === 0 || r.left < left - 1 || r.right > right + 1 || (r.bottom > bottom + 1 && a.scrollHeight <= a.clientHeight + 1)) { bad.push(i.src.split('/').pop() + ' in ' + (a.id || a.className.split(' ')[0])); break; }
    } }
  return bad.join(', ');
});
const modalGone = p => p.waitForFunction(() => !document.querySelector('.modal'));
const txt = (p, sel) => p.$eval(sel, e => e.innerText);

(async () => {
  const browser = await launch();

  /* ---- Start page ---- */
  {
    const p = await open(browser, ROOT);
    is('start: title', await p.title(), 'Screen Builder');
    is('start: one h1 in the app', await p.$$eval('#main h1', a => a.length), 1);
    ok('start: Open GI logo heads the sidebar, with no Prototype label', await p.$eval('#sb-rail .sb-lockup img.sb-logo', i => i.complete && i.naturalWidth > 0) && !/prototype/i.test(await txt(p, 'body')));
    ok('start: context panel hidden with no project', await p.$eval('#sb-panel', e => e.hidden));
    is('start: navigation is Buckholt Page navigation, stacked', await p.$$eval('#sb-rail ul.nav.flex-column > li.nav-item > a.nav-link > i', a => a.length), 4);
    is('start: Home is the active page', await p.$eval('#sb-rail .nav-link.active[aria-current=page]', e => e.innerText.trim()), 'Home');
    is('start: Design disabled with no project', await p.$eval('#sb-rail a.nav-link[href="#domain"]', e => e.classList.contains('disabled') && e.getAttribute('aria-disabled') === 'true' && e.tabIndex === -1), true);
    is('start: four quick actions', await p.$$eval('.sb-action', a => a.length), 4);
    is('start: timeline of four stages, each with its illustration', await p.$$eval('.sb-timeline .sb-tl-stop img.sb-illus', a => a.filter(i => i.alt === '').length), 4);
    is('start: every illustration loads', await p.evaluate(async () => { const imgs = [...document.querySelectorAll('img.sb-illus')]; imgs.forEach(i => i.loading = 'eager'); await Promise.all(imgs.map(i => i.decode().catch(() => null))); return imgs.filter(i => !i.naturalWidth).length; }), 0);
    is('illustrations: none cut off on Home', await illusCut(p), '');
    is('start: Home uses each drawing once', await p.$$eval('#main img.sb-illus', a => { const n = a.map(i => i.src.split('/').pop()); return n.length + '/' + new Set(n).size; }), '9/9');
    is('start: timeline steps take the full width', await p.evaluate(() => Math.round(document.querySelector('.sb-tl-stops').getBoundingClientRect().width) === Math.round(document.querySelector('.sb-timeline').parentElement.getBoundingClientRect().width)), true);
    is('start: the dotted path runs from the first step to the last, no trail', await p.evaluate(() => { const s = document.querySelector('.sb-tl-path').getBoundingClientRect(); const c = [...document.querySelectorAll('.sb-tl-art')].map(e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }); return Math.abs(s.left - c[0]) < 2 && Math.abs(s.right - c[3]) < 2; }), true);
    ok('start: recent projects table', (await txt(p, '#main')).includes('Recent projects'));
    is('start: no monospace fonts outside file previews', await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => !e.closest('pre') && /mono/i.test(getComputedStyle(e).fontFamily)).length), 0);
    is('start: no page errors', p.errors.join(' | '), '');
    await p.close();
  }

  /* ---- New project ---- */
  {
    const p = await open(browser, ROOT);
    await p.click('#sb-start-new'); await modalOpen(p);
    await p.locator('.modal').getByRole('button', { name: 'Create project' }).click();
    ok('new: validation shown for a missing name', (await txt(p, '.modal')).includes('Project name: capitals and numbers'));
    await p.getByLabel('Project name').fill('JEWELLERY');
    await p.getByLabel('Description').fill('Specialist jewellery insurance');
    await p.getByLabel('Product type ID').fill('190');
    await p.locator('.modal').getByRole('button', { name: 'Create project' }).click(); await modalGone(p);
    ok('new: project in header', (await txt(p, '#sb-header')).includes('JEWELLERY'));
    ok('new: empty state offers Add object', await p.locator('#main').getByRole('button', { name: 'Add object' }).isVisible());
    await p.locator('#main').getByRole('button', { name: 'Add object' }).click(); await modalOpen(p);
    await p.getByLabel('Object name').fill('Item'); await p.keyboard.press('Enter'); await modalGone(p);
    is('new: object heading', await txt(p, '#main h1'), 'Item');
    await p.getByRole('button', { name: 'Add question' }).click();
    await p.getByRole('menuitem', { name: 'Money' }).click();
    await p.waitForSelector('#p-label');
    await p.fill('#p-label', 'Value of the item'); await p.press('#p-label', 'Tab');
    await p.waitForTimeout(50);
    ok('new: question row renamed', (await txt(p, '.sb-qlist')).includes('Value of the item'));
    is('new: control named from the label', await p.evaluate(() => curProp().name), 'cfdValueOfTheItem');
    is('new: column named from the label', await p.evaluate(() => curProp().column), 'VALUEOFTHEITEM');
    ok('new: focus kept after a change (Tab lands in Help text)', await p.evaluate(() => document.activeElement && document.activeElement.closest('.input') && document.activeElement.closest('.input').innerText.includes('Help text')));
    is('new: first build is version 1', await p.evaluate(() => S.gen.version), 1);
    ok('new: generated .tst holds the new field', await p.evaluate(() => S.gen.screens.get('frmItem.tst').text.includes('cfdValueOfTheItem')));
    ok('new: unsaved tag shown', (await txt(p, '#sb-header')).includes('Not downloaded'));
    is('new: no page errors', p.errors.join(' | '), '');
    await p.close();
  }

  /* ---- HFISLAND: design ---- */
  {
    const p = await open(browser, ROOT + '?sample=hfisland&ask=1');
    await modalOpen(p);
    ok('sample: asked whether this is a new version', (await txt(p, '.modal')).includes('Is this a new version of HFISLAND?'));
    await p.waitForTimeout(400);
    is('illustrations: not cut off in the new-version dialog', await illusCut(p), '');
    await p.locator('.modal .card-selectable').first().locator('input').check();
    await p.locator('.modal').getByRole('button', { name: 'Continue' }).click(); await modalGone(p);
    ok('lock: banner shown', (await txt(p, '#main')).includes('New version 9'));
    ok('lock: existing question settings frozen', await p.evaluate(() => { S.dsel.prop = S.D.objects[0].props[0].id; S.dtab = 'props'; render(); return [...document.querySelectorAll('#sb-insp-body input, #sb-insp-body textarea')].every(x => x.disabled); }));
    await p.evaluate(() => { setLock(false); S.dsel.prop = null; render(); });
    is('sample: 14 objects in the outline', await p.$$eval('#sb-panel .sb-outline-btn', a => a.length), 14);
    is('sample: Proposer selected first', await txt(p, '#main h1'), 'Proposer Details');
    await p.getByRole('button', { name: /Membership Number/ }).first().click();
    is('select: question row pressed', await p.$eval('.sb-qbtn[aria-pressed=true]', e => e.innerText.split('\n')[0].trim().replace(' *', '')), 'Membership Number');
    is('select: inspector shows the control', await p.$eval('#sb-insp-body code', e => e.textContent), 'txtMemberNumber');
    ok('select: rule shown', (await txt(p, '#sb-insp-body')).includes('Show when'));
    // move a question down and back
    const before = await p.evaluate(() => curObj().props.map(x => x.name).join());
    await p.getByRole('button', { name: 'Move Membership Number down' }).click();
    ok('move: order changed', (await p.evaluate(() => curObj().props.map(x => x.name).join())) !== before);
    await p.getByRole('button', { name: 'Move Membership Number up' }).click();
    is('move: order restored', await p.evaluate(() => curObj().props.map(x => x.name).join()), before);
    // remove an existing field = soft delete
    await p.evaluate(() => { const o = curObj(); S.dsel.prop = o.props.find(x => x.name === 'txtSecurityCode').id; render(); });
    await p.locator('#sb-insp-body').getByRole('button', { name: 'Remove field' }).click();
    await modalOpen(p);
    is('destructive: Remove field asks first', await p.$eval('.modal h3', e => e.textContent), 'Remove “Security Code”?');
    is('destructive: Cancel is Ghost, action is Primary danger', await p.$$eval('.modal-footer .btn', bs => bs.map(b => b.className.replace('btn ', '')).join('|')), 'btn-ghost|btn-primary btn-danger');
    is('destructive: action label matches the button that opened it', await p.$eval('.modal-footer .btn-danger', b => b.innerText.trim()), 'Remove field');
    await p.locator('.modal').getByRole('button', { name: 'Cancel' }).click(); await modalGone(p);
    is('destructive: Cancel changes nothing', await p.evaluate(() => curObj().props.find(x => x.name === 'txtSecurityCode').deletedIn), 'null');
    ok('destructive: focus returns to Remove field', await p.evaluate(() => document.activeElement && document.activeElement.innerText.trim() === 'Remove field'));
    await p.locator('#sb-insp-body').getByRole('button', { name: 'Remove field' }).click(); await modalOpen(p);
    await p.locator('.modal').getByRole('button', { name: 'Remove field' }).click(); await modalGone(p);
    is('remove: soft-deleted for the next version', await p.evaluate(() => curObj().props.find(x => x.name === 'txtSecurityCode').deletedIn), 'next');
    is('remove: version goes to 9', await p.evaluate(() => S.gen.version), 9);
    ok('remove: header shows v8 → v9', (await txt(p, '#sb-header')).includes('v8 → v9'));
    // generated screen tab
    await p.getByRole('tab', { name: 'Generated screen' }).click();
    ok('generated: drawing of the .tst', (await p.$$('.sb-wf-group')).length > 2);
    await p.getByRole('button', { name: 'View .tst' }).click(); await modalOpen(p);
    ok('generated: .tst text shown', (await txt(p, '.modal pre')).startsWith('<?xml'));
    await p.keyboard.press('Escape'); await modalGone(p);
    // object editor and checks
    await p.getByRole('tab', { name: 'Questions' }).click();
    await p.click('#sb-panel .sb-outline-btn >> nth=1');
    is('object: child selected', await txt(p, '#main h1'), 'Additional Proposer');
    ok('object: relationship shown', (await txt(p, '#sb-insp-body')).includes('Appears as'));
    await p.getByRole('tab', { name: /Checks/ }).click();
    ok('checks: tab renders', (await p.$$('#sb-insp-body .sb-check, #sb-insp-body .alert')).length > 0);
    await p.getByRole('button', { name: 'Project' }).click();
    const items = await p.$$eval('.dropdown-menu.show .menu-item', a => a.map(b => [b.innerText.trim(), b.classList.contains('menu-item-danger')]));
    is('menu: Close project is last', items[items.length - 1][0], 'Close project');
    ok('menu: Close project has the danger treatment', items[items.length - 1][1]);
    is('menu: no other item is danger', items.filter(i => i[1]).length, 1);
    ok('menu: divider before Close project', await p.$eval('.dropdown-menu.show .menu-body', ul => ul.lastElementChild.previousElementSibling.querySelector('hr.menu-divider') !== null));
    await p.getByRole('menuitem', { name: 'Close project' }).click(); await modalOpen(p);
    ok('menu: Close project asks first and names unsaved changes', (await txt(p, '.modal')).includes("changes you haven't downloaded"));
    await p.locator('.modal').getByRole('button', { name: 'Cancel' }).click(); await modalGone(p);
    ok('menu: Cancel keeps the project open', await p.evaluate(() => !!S.D));
    is('design: no page errors', p.errors.join(' | '), '');

    /* ---- Lists ---- */
    await p.locator('#sb-rail .nav-link', { hasText: 'Lists' }).click();
    is('lists: heading', await txt(p, '#main h1'), 'LIST_COUNTRY');
    is('lists: 19 list tables', await p.$$eval('#sb-panel .sb-outline-btn', a => a.length), 19);
    is('empty state: list whose items are elsewhere has its drawing and next step', await p.$$eval('#main .sb-empty img.sb-illus', a => a.length) + '|' + await txt(p, '#main .sb-empty .btn-primary'), '1|Add items here');
    is('empty state: no empty Checks or SQL cards under it', await p.$$eval('#main .sb-inspector', a => a.length), 0);
    is('illustrations: not cut off in the list empty state', await illusCut(p), '');
    await p.getByRole('button', { name: 'New list' }).first().click(); await modalOpen(p);
    await p.getByLabel('List table name').fill('LIST_HFISLAND_PETS'); await p.locator('.modal').getByRole('button', { name: 'Save' }).click(); await modalGone(p);
    is('lists: new list selected', await txt(p, '#main h1'), 'LIST_HFISLAND_PETS');
    is('empty state: a list with no items has its drawing', await p.$$eval('#main .sb-empty-sm img.sb-illus', a => a.length), 1);
    await p.getByLabel('Paste several items').fill('DOG00001,Dog\nCat');
    await p.getByRole('button', { name: 'Add pasted items' }).click();
    is('lists: two items', await p.evaluate(() => S.lists.get('LIST_HFISLAND_PETS').items.length), 2);
    is('empty state: gone once items are added', await p.$$eval('#main .sb-empty', a => a.length), 0);
    ok('lists: SQL generated', (await txt(p, 'pre.sb-pre')).includes("MERGE [dbo].[LIST_HFISLAND_PETS]"));
    await p.getByLabel('Filter list tables').fill('PETS');
    is('lists: filter', await p.$$eval('#sb-panel .sb-outline-btn', a => a.length), 1);
    is('lists: no page errors', p.errors.join(' | '), '');

    /* ---- Journey ---- */
    await p.locator('#sb-rail .nav-link', { hasText: 'Journey' }).click();
    is('journey: starts on Client details', await txt(p, '#main h1'), 'Client details');
    await p.getByRole('button', { name: 'Next' }).click();
    is('journey: step 1', await txt(p, '#main h1'), 'Proposer Details');
    is('stepper: Buckholt Stepper beside the step', await p.$$eval('#main ul.stepper > li.stepper-item > .stepper-icon', a => a.length), 9);
    is('stepper: Client details is Success', await p.$eval('#main ul.stepper > li.stepper-item:first-child', e => e.classList.contains('success')), true);
    is('stepper: current step is Active, with aria-current', await p.$eval('#main .stepper-item.active[aria-current=step]', e => e.innerText.split('(')[0].trim()), 'Proposer Details');
    is('stepper: steps not reached are Disabled (Figma master)', await p.$$eval('#main ul.stepper > li.stepper-item.disabled', a => a.length), 7);
    is('stepper: after the quote as a sub-stepper', await p.$$eval('#main .stepper-item > ul.sub-stepper > li.stepper-item', a => a.length), 4);
    is('stepper: replaces the Progress bar', await p.$$eval('#main .progress-container', a => a.length), 0);
    await p.getByRole('button', { name: 'Continue' }).click();
    ok('journey: required questions block Continue', (await txt(p, '#main')).includes('highlighted questions to continue'));
    ok('journey: errors marked on fields', (await p.$$('.is-invalid')).length > 0);
    await p.getByRole('radiogroup', { name: /Are you a member of the NLA/ }).getByText('Yes').click(); await p.waitForTimeout(100);
    ok('journey: rule shows Membership Number', await p.getByLabel(/Membership Number/).isVisible());
    await p.getByRole('radiogroup', { name: /Are you a member of the NLA/ }).getByText('No').click(); await p.waitForTimeout(100);
    is('journey: rule hides it again', await p.getByLabel(/Membership Number/).count(), 0);
    ok('journey: mapping table', (await txt(p, '.sb-inspector')).includes('txtMemberNumber'));
    await p.getByRole('tab', { name: 'JSON' }).click();
    ok('journey: screen JSON', (await txt(p, '.sb-inspector pre')).includes('"ScreenTitle"'));
    const dl = p.waitForEvent('download');
    await p.getByRole('button', { name: 'Download journey JSON' }).click();
    is('journey: download name', (await dl).suggestedFilename(), 'HFISLAND_journey.json');
    await p.getByRole('button', { name: 'Go to step' }).click();
    await p.getByRole('menuitem', { name: /Quote summary/ }).click();
    is('journey: quote summary', await txt(p, '#main h1'), 'Quote summary');
    await p.getByRole('button', { name: 'Go to step' }).click();
    await p.getByRole('menuitem', { name: /Checklist/ }).click();
    is('journey: checklist config', await txt(p, '#main h1'), 'Checklist');
    await p.getByRole('button', { name: 'Add checklist question' }).click();
    is('journey: checklist JSON updated', await p.evaluate(() => S.jb.product.Checklist.Questions.length), 2);
    ok('journey: no step list in the sidebar (the Stepper is the one list)', await p.$eval('#sb-panel', e => e.hidden));
    await p.getByRole('button', { name: 'Choose steps' }).click(); await modalOpen(p);
    await p.locator('.modal.show input[type=checkbox]').nth(3).uncheck(); await p.waitForTimeout(150);
    is('journey: unticked step left out', await p.evaluate(() => S.jb.perScreen.length), 5);
    is('journey: Choose steps stays open while you tick', await p.locator('.modal.show').count(), 1);
    await p.locator('.modal.show').getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(400);
    is('journey: no page errors', p.errors.join(' | '), '');

    /* ---- Build ---- */
    await p.getByRole('button', { name: 'Build' }).first().click(); await modalOpen(p);
    ok('build: version in title', (await txt(p, '.modal-title, .modal h3')).includes('version 9'));
    ok('build: stats visible', await p.$eval('.modal .key-value-grid', e => e.getBoundingClientRect().height > 40));
    await p.locator('.modal').getByRole('button', { name: 'Build' }).click();
    await p.waitForFunction(() => document.querySelector('.modal h3') && document.querySelector('.modal h3').textContent.startsWith('Build succeeded'));
    ok('build: success', true);
    const bdl = p.waitForEvent('download');
    await p.locator('.modal').getByRole('button', { name: 'Download build' }).click();
    is('build: zip name', (await bdl).suggestedFilename(), 'HFISLAND_v9_build.zip');
    is('build: one primary in the succeeded dialog', await p.$$eval('.modal.show .btn-primary', b => b.map(x => x.innerText.trim()).join()), 'Commit to Git');
    is('illustrations: not cut off in Build succeeded', await illusCut(p), '');
    ok('build: the result uses the standard dialog width, not the wide one', await p.evaluate(() => !document.querySelector('.modal.show .modal-dialog').classList.contains('modal-lg')));
    ok('build: illustration shown, decorative', await p.$eval('.modal.show img.sb-illus', i => i.complete && i.naturalWidth > 0 && i.alt === '' && i.getAttribute('aria-hidden') === 'true'));
    await p.locator('.modal').getByRole('button', { name: 'Commit to Git' }).click();
    ok('build: commit is marked a mock-up', (await txt(p, '.modal')).includes('Mock-up only'));
    ok('build: commit disabled without a token', await p.locator('.modal').getByRole('button', { name: 'Commit and push' }).isDisabled());
    await p.getByLabel('Repository').fill('https://dev.azure.com/example/project/_git/lob');
    await p.getByLabel('Personal access token').fill('dummy');
    await p.locator('.modal').getByRole('button', { name: 'Commit and push' }).click();
    await p.waitForFunction(() => document.querySelector('.modal h3') && document.querySelector('.modal h3').textContent === 'Committed (simulated)');
    is('build: token field cleared', await p.evaluate(() => [...document.querySelectorAll('input[type=password]')].map(x => x.value).join('')), '');
    is('build: no page errors', p.errors.join(' | '), '');
    await p.close();
  }

  /* ---- Persistence and resume ---- */
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await context.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(e.message));
    await p.goto(ROOT); await p.click('#sb-start-sample'); await p.waitForSelector('.modal.show'); await p.keyboard.press('Escape');
    await p.evaluate(() => dmut(() => { curObj().title = 'Renamed proposer'; }));
    await p.waitForTimeout(400);
    await p.goto(ROOT); await p.waitForFunction(() => document.querySelector('#main').children.length > 0);
    ok('resume: offered on the start page', (await p.innerText('#main')).includes('Resume HFISLAND'));
    ok('resume: listed in recent projects', (await p.innerText('#main table')).includes('HFISLAND'));
    await p.locator('#main').getByRole('button', { name: 'Resume HFISLAND' }).first().click();
    is('resume: edit kept', await p.innerText('#main h1'), 'Renamed proposer');
    is('resume: no page errors', p.errors.join(' | '), '');
    await context.close();
  }

  /* ---- Accessibility basics and narrow widths ---- */
  /* ---- Buckholt structure ----
     Every component Screen Builder renders, checked against its Code & specs
     structure (components/<name>/examples.html): Button, Button set, Alert
     and Toast context bars, Input, Form check, Tag and Tag set, Menu, Page
     navigation and Tabs, Table, Key-value, List, Card, Versa-tile, Heading
     attachment, Modal footer, Progress, Breadcrumb, and no inline styles. */
  const structure = (p, label) => p.evaluate(label => {
  const out = [], seen = new Set();
  const root = document.querySelector('.modal.show') || document;
  const say = (el, msg) => { const k = msg + '|' + (el.className || el.tagName); if (seen.has(k)) return; seen.add(k); out.push(`${label} | ${msg} | ${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/).slice(0, 3).join('.')} "${(el.innerText || '').trim().slice(0, 30).replace(/\n/g, ' ')}"`); };
  const kids = el => [...el.children];
  const has = (el, c) => el.classList.contains(c);
  const q = s => [...root.querySelectorAll(s)].filter(e => !e.closest('[hidden]'));
  // Button: .btn-icon then .button-label, nothing else; .btn-icon holds one <i>
  q('.btn').forEach(b => { if (b.classList.contains('btn-close') || has(b, 'btn-response') && b.tagName === 'LABEL') return;
    const k = kids(b); if (has(b, 'btn-response') && b.tagName === 'BUTTON') { if (!k.every(c => has(c, 'button-label') || has(c, 'btn-icon'))) say(b, 'response action button children'); return; }
    if (has(b, 'card')) return;
    if (!k.length || !k.every(c => has(c, 'btn-icon') || has(c, 'button-label'))) say(b, 'Button children not .btn-icon/.button-label');
    const bi = k.filter(c => has(c, 'btn-icon')); if (bi.length > 1 && !has(b, 'menu-toggle')) say(b, 'two .btn-icon'); if (k[0] && has(k[0], 'button-label') && bi.length && !has(b, 'menu-toggle')) say(b, 'icon after label');
    if (has(b, 'menu-toggle') && bi.length > 1) say(b, 'Menu button: leading icon and caret (documented: label and caret)');
    bi.forEach(i => { if (i.children.length !== 1 || i.children[0].tagName !== 'I') say(b, '.btn-icon not a single <i>'); });
    if (!(b.getAttribute('aria-label') || b.innerText.trim())) say(b, 'Button without a name'); });
  // Button set: only Buttons (or Menu button)
  q('.button-set').forEach(s => { if (!kids(s).every(c => has(c, 'btn') || has(c, 'menu'))) say(s, 'Button set holds non-Buttons'); });
  // Alert / Toast context bar: one Button, or one Button set
  q('.alert-contextbar, .toast-contextbar').forEach(c => { const k = kids(c); if (!(k.length === 1 && (has(k[0], 'btn') || has(k[0], 'button-set')))) say(c, `${c.className}: ${k.length} children, want one Button or a Button set`); });
  q('.alert').forEach(a => { const c = a.querySelector(':scope > .alert-content'); if (!c) return say(a, 'Alert without .alert-content'); if (!c.querySelector(':scope > .alert-body > .alert-message > h6')) say(a, 'Alert message not .alert-body > .alert-message > h6'); });
  // Input
  q('.input').forEach(i => { const k = kids(i).filter(c => !has(c, 'visually-hidden'));
    if (!k[0] || !(has(k[0], 'input-label'))) say(i, 'Input: first child not .input-label');
    const r = k[1]; if (!r || !(has(r, 'response') || has(r, 'input-group'))) say(i, 'Input: second child not .response/.input-group');
    k.slice(2).forEach(c => { if (!(has(c, 'form-helper') || has(c, 'invalid-feedback'))) say(i, 'Input: unexpected child ' + c.className); });
    const lab = i.querySelector(':scope > .input-label > label.form-label'); if (!lab) say(i, 'Input: no label.form-label'); });
  q('.invalid-feedback').forEach(f => { if (f.getAttribute('style')) say(f, 'invalid-feedback forced visible with inline style'); });
  // Form check / Switch
  q('.form-check').forEach(f => { const k = kids(f); if (!k[0] || !has(k[0], 'form-check-input')) say(f, 'Form check: first child not .form-check-input');
    if (k[1] && !(has(k[1], 'form-check-label') || has(k[1], 'input-label'))) say(f, 'Form check: second child not label'); });
  // Tag
  q('.tag').forEach(t => { const k = kids(t); if (!k.some(c => has(c, 'tag-label'))) say(t, 'Tag without .tag-label'); if (!k.every(c => has(c, 'tag-label') || has(c, 'icon') || has(c, 'btn-close') || c.tagName === 'INPUT')) say(t, 'Tag unexpected child'); });
  q('.tag-set').forEach(s => { if (!kids(s).every(c => has(c, 'tag'))) say(s, 'Tag set holds non-Tags'); });
  // Menu
  q('.menu-item').forEach(m => { if (!(m.parentElement.tagName === 'LI' && m.parentElement.parentElement.matches('ul.menu-body, ul.submenu'))) say(m, 'Menu item not li in ul.menu-body'); });
  // Navigation (Page navigation / Tabs)
  q('.nav-link').forEach(n => { if (!(n.parentElement.matches('li.nav-item') && n.parentElement.parentElement.matches('ul.nav'))) say(n, 'nav-link not ul.nav > li.nav-item'); });
  // Table
  q('table.table').forEach(t => { if (!t.closest('.table-content') || !t.closest('.table-container')) say(t, 'Table not in .table-container > .table-content');
    t.querySelectorAll('thead th').forEach(th => { if (!th.querySelector(':scope > .table-header-label')) say(th, 'th without .table-header-label'); });
    const f = t.querySelector('tbody > tr'); if (!f || !has(f, 'table-gap')) say(t, 'tbody without first .table-gap row'); });
  // Key-value
  q('.key-value').forEach(k => { const c = kids(k); if (!(c.length === 2 && has(c[0], 'key') && has(c[1], 'value'))) say(k, 'Key-value not .key + .value'); });
  q('.key-value-list, .key-value-table').forEach(k => { if (!kids(k).every(c => has(c, 'key-value') || c.tagName === 'HR')) say(k, 'Key-value list holds other things'); });
  // List
  q('ul.list, ol.list').forEach(l => { if (has(l, 'list-unstyled')) return; if (!kids(l).every(c => c.matches('li.list-item, li.list-heading'))) say(l, 'List child not .list-item'); });
  q('.list-icon').forEach(i => { if (i.children.length !== 1 || i.children[0].tagName !== 'I') say(i, 'list-icon not a single <i>'); });
  // Card, Versa-tile
  q('.card').forEach(c => { if (!kids(c).every(k => has(k, 'card-body') || k.tagName === 'IMG' || has(k, 'form-check-input') || has(k, 'card-footer'))) say(c, 'Card child not .card-body'); });
  q('.versatile').forEach(v => { if (!v.querySelector(':scope > .versatile-content > .versatile-body > .versatile-meta > .versatile-label')) say(v, 'Versa-tile structure'); const a = v.querySelector('.versatile-actions'); if (a && !a.querySelector(':scope > .button-set')) say(v, 'Versa-tile actions not a Button set'); });
  // Text block heading attachment
  q('.text-block .heading').forEach(hd => { if (!kids(hd)[0] || !has(kids(hd)[0], 'heading-content')) say(hd, 'heading without .heading-content first'); });
  // Modal
  q('.modal-footer').forEach(f => { if (kids(f).length && !(kids(f).length === 1 && has(kids(f)[0], 'button-set'))) say(f, 'Modal footer not one Button set'); });
  // Progress
  q('.progress-container').forEach(pc => { if (!pc.querySelector(':scope > .progress-header > label.progress-label') || !pc.querySelector(':scope > .progress[role=progressbar] > .progress-bar')) say(pc, 'Progress structure'); });
  // Breadcrumb
  q('.breadcrumb-item').forEach(b => { if (!has(b, 'active') && !b.querySelector(':scope > a.breadcrumb-link')) say(b, 'Breadcrumb item without .breadcrumb-link'); });
  // Inline styles outside known layout uses
  q('[style]').forEach(e => { const s = e.getAttribute('style'); if (e.tagName === 'BODY' || /^--(depth|columns)|^width: \d+%$|^(left|top):/.test(s) || e.closest('.sb-wf') || has(e, 'progress-bar') || e.closest('.sb-tl-path')) return; say(e, 'inline style: ' + s.slice(0, 50)); });
  return out;
}, label);
  {
    const p = await open(browser, ROOT + '?sample=hfisland');
    const found = [], run = async l => found.push(...await structure(p, l));
    await run('design');
    await p.evaluate(() => { S.dsel.prop = curObj().props.find(x => x.name === 'txtMemberNumber').id; S.dtab = 'props'; render(); }); await run('question');
    await p.evaluate(() => enterView('home')); await run('home');
    await p.evaluate(() => { const l = ensureList('LIST_SWEEP'); l.items = [{ id: 'A1', text: 'One', abi: false, deleted: false }]; S.lcur = 'LIST_SWEEP'; enterView('lists'); }); await run('lists');
    await p.evaluate(() => enterView('journey')); await run('client details');
    await p.evaluate(() => { S.jstep = 0; render(); }); await p.getByRole('button', { name: 'Continue' }).click(); await p.waitForTimeout(100); await run('step with errors');
    await p.evaluate(() => { S.jerr = {}; S.jstep = S.jb.perScreen.length; render(); }); await run('quote summary');
    for (const [l, fn] of [['new project', () => { S.unsaved = false; newProjectDialog(); }], ['build', () => openBuild()], ['version', () => askVersionMode()]]) {
      await p.evaluate(fn); await modalOpen(p); await p.waitForTimeout(300); await run(l);
      await p.evaluate(() => document.querySelector('.modal.show .btn-close').click()); await modalGone(p);
    }
    is('Buckholt structure: every component as documented', found.join(' | '), '');
    is('Buckholt structure: no page errors', p.errors.join(' | '), '');
    await p.close();
  }

  /* ---- One primary action per page (OGI design standards) ----
     Build in the application shell is always Primary; the page content
     (#main, outside dialogs) has at most one Primary of its own. */
  {
    const p = await open(browser, ROOT);
    const primaries = () => p.evaluate(() => [...document.querySelectorAll('#main .btn-primary')].filter(b => !b.closest('.modal') && b.offsetParent).map(b => b.innerText.trim()));
    const one = async l => { const got = await primaries(); is(`one primary: ${l}`, got.length <= 1 ? 'ok' : got.join(', '), 'ok'); const b = await p.$('#sb-build'); if (b) is(`one primary: ${l}, shell Build stays Primary`, await b.evaluate(x => x.classList.contains('btn-primary')), true); };
    await one('home, no project');
    await p.evaluate(() => { const sc = new Map(Object.entries(SEED.samples).map(([n, t]) => [n, { name: n, root: TST.parse(t) }])); activate(Domain.importProject(SEED.project, sc), null, null, true); });
    await one('design');
    await p.evaluate(() => enterView('home')); await one('home, project open');
    await p.evaluate(() => enterView('lists')); await one('lists');
    await p.evaluate(() => enterView('journey')); await one('journey, client details');
    await p.evaluate(() => { S.jstep = 1; render(); }); await p.getByRole('button', { name: /Add a property/ }).click(); await one('journey, editing a repeating row');
    await p.evaluate(() => { S.jblade = null; S.jstep = S.jb.perScreen.length; render(); }); await one('quote summary');
    await p.evaluate(() => { S.jstep = S.jb.perScreen.length + 4; render(); }); await one('last after-the-quote screen');
    is('one primary: no page errors', p.errors.join(' | '), '');
    await p.close();
  }

  /* ---- Focus rings are never cut off ----
     Focuses every control in each view and dialog, measures its real ring
     (box-shadow spread, outline) and fails if any ancestor that clips
     (overflow other than visible) cuts it. */
  const clipped = (p, label) => p.evaluate(label => {
    const sel = 'a[href]:not(.disabled), button:not([disabled]), input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const scope = document.querySelector('.modal.show') || document;
    const ringOf = el => { const cs = getComputedStyle(el); let r = 0;
      (cs.boxShadow.match(/(-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px/g) || []).forEach(m => { const n = m.split(/px ?/).map(Number); r = Math.max(r, n[3] + Math.max(Math.abs(n[0]), Math.abs(n[1])) + n[2]); });
      if (cs.outlineStyle !== 'none') r = Math.max(r, parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset || 0)); return r; };
    const out = [];
    for (const el of scope.querySelectorAll(sel)) {
      if (!(el.offsetParent || el.getClientRects().length) || el.closest('[hidden]')) continue;
      el.focus(); if (document.activeElement !== el) continue;
      const target = el.classList.contains('btn-check') ? el.nextElementSibling : el;
      const ring = Math.max(ringOf(el), ringOf(target)); if (!ring) continue;
      const r = target.getBoundingClientRect();
      for (let a = target.parentElement; a && a !== document.documentElement; a = a.parentElement) {
        const s = getComputedStyle(a), cx = s.overflowX !== 'visible', cy = s.overflowY !== 'visible'; if (!cx && !cy) continue;
        const ar = a.getBoundingClientRect(), cl = ar.left + parseFloat(s.borderLeftWidth), ct = ar.top + parseFloat(s.borderTopWidth), cr = cl + a.clientWidth, cb = ct + a.clientHeight;
        const cut = (cx && (r.left - ring < cl - 0.5 || r.right + ring > cr + 0.5)) || (cy && r.top >= ct && r.bottom <= cb && (r.top - ring < ct - 0.5 || r.bottom + ring > cb + 0.5));
        if (cut) { out.push(`${label}: ${(el.getAttribute('aria-label') || el.innerText || el.id).trim().slice(0, 30)}`); break; }
      }
    }
    if (document.activeElement) document.activeElement.blur();
    return out;
  }, label);
  for (const w of [1024, 1440]) {
    const p = await open(browser, ROOT + '?sample=hfisland', { width: w, height: 900 });
    const cuts = [];
    const check = async l => cuts.push(...await clipped(p, l));
    await check('design');
    await p.evaluate(() => { S.dsel.prop = curObj().props.find(x => x.name === 'txtMemberNumber').id; S.dtab = 'props'; render(); }); await check('question');
    await p.evaluate(() => { const l = ensureList('LIST_FOCUS'); l.items = [{ id: 'A1', text: 'One', abi: false, deleted: false }]; S.lcur = 'LIST_FOCUS'; enterView('lists'); }); await check('lists');
    await p.evaluate(() => enterView('journey')); await check('client details');
    await p.evaluate(() => { S.jstep = 0; render(); }); await check('journey step');
    for (const [l, fn] of [['new project', () => { S.unsaved = false; newProjectDialog(); }], ['build', () => openBuild()], ['clone', () => cloneDialog(S.D, S.lists, 'test')]]) {
      await p.evaluate(fn); await modalOpen(p); await check(l);
      await p.evaluate(() => document.querySelector('.modal.show .btn-close').click()); await modalGone(p);
    }
    is(`focus rings at ${w}px: none cut off`, cuts.join(' | '), '');
    is(`focus rings at ${w}px: no page errors`, p.errors.join(' | '), '');
    await p.close();
  }

  /* ---- A tab's count: the count badge, centred on the label ---- */
  {
    const p = await open(browser, ROOT + '?sample=hfisland');
    await p.evaluate(() => { S.dsel = { obj: S.D.objects.find(o => o.file === 'frmProperty.tst').id, prop: null }; render(); });
    const m = await p.evaluate(() => { const b = document.querySelector('.sb-inspector .nav-link .sb-count'); if (!b) return null; const t = b.closest('.nav-link'); const tn = [...t.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); const rg = document.createRange(); rg.selectNodeContents(tn); const tr = rg.getBoundingClientRect(), r = b.getBoundingClientRect();
      return { tag: !!t.querySelector('.tag'), off: Math.abs((tr.top + tr.bottom) / 2 - (r.top + r.bottom) / 2), said: t.textContent.replace(/\s+/g, ' ').trim(), hidden: b.getAttribute('aria-hidden') }; });
    ok('tab count: a count badge, not a Tag', m && !m.tag);
    ok('tab count: centred on the label (within 1px)', m && m.off <= 1);
    ok('tab count: read out with what it counts', m && m.hidden === 'true' && /^Checks\d+, \d+ to fix or review$/.test(m.said));
    await p.close();
  }

  /* ---- An edit in the inspector keeps its scroll position ---- */
  {
    const p = await open(browser, ROOT + '?sample=hfisland', { width: 1440, height: 900 });
    await p.evaluate(() => { S.dsel.prop = curObj().props.find(x => x.name === 'txtMemberNumber').id; S.dtab = 'props'; render(); });
    const ins = () => p.evaluate(() => Math.round(document.querySelector('.sb-inspector').scrollTop));
    await p.evaluate(() => { document.querySelector('.sb-inspector').scrollTop = 300; });
    const before = await ins();
    ok('inspector: scrolls on its own at 1440 × 900', before > 100);
    await p.locator('.sb-inspector').getByLabel('Must be answered').click();
    await p.waitForTimeout(100);
    ok('inspector: ticking Must be answered keeps its scroll position', Math.abs(await ins() - before) <= 2);
    await p.evaluate(() => { S.dsel.prop = curObj().props.find(x => x.name !== 'txtMemberNumber' && x.type !== 'info').id; render(); });
    is('inspector: another question starts at the top', await ins(), 0);
    await p.close();
  }

  /* ---- Home banner: the drawing sits at the right on a wide screen ---- */
  {
    const p = await open(browser, ROOT, { width: 2560, height: 1000 });
    const gap = await p.evaluate(() => { const c = document.querySelector('.sb-hero').getBoundingClientRect(), a = document.querySelector('.sb-hero-art .sb-illus').getBoundingClientRect(); return Math.round(c.right - a.right); });
    is('home banner: drawing at the right, inside the 48px padding, at 2560px', gap, 48);
    await p.close();
  }

  /* ---- The sidebar fits its content; button labels stay on one line ---- */
  {
    const p = await open(browser, ROOT, { width: 1536, height: 864 });
    const sw = () => p.evaluate(() => Math.round(document.querySelector('#sidebar').getBoundingClientRect().width));
    is('sidebar: Home, menu only, 224px wide', await sw(), 224);
    await p.evaluate(() => { loadSample(); });
    await p.waitForFunction(() => S.D && S.view === 'domain');
    is('sidebar: Design, with its panel, 296px wide', await sw(), 296);
    await p.evaluate(() => enterView('journey'));
    is('sidebar: Journey, menu only, 224px wide', await sw(), 224);
    await p.evaluate(() => enterView('home'));
    const wrapped = await p.evaluate(() => [...document.querySelectorAll('.btn')].filter(b => b.offsetParent && b.getBoundingClientRect().height > 44).map(b => b.textContent.trim()));
    is('buttons: no label wraps on Home', wrapped.join(', '), '');
    await p.close();
  }

  /* ---- Page-level alerts come first, above the page heading ---- */
  {
    const p = await open(browser, ROOT + '?sample=hfisland');
    const first = () => p.evaluate(() => { const a = document.querySelector('#main .alert'); if (!a) return null; const h1 = document.querySelector('#main h1'); return !!h1 && !!(a.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING); });
    await p.evaluate(() => { setLock(true); S.dsel = { obj: S.D.objects[0].id, prop: null }; enterView('domain'); });
    ok('alerts first: Design version alert above the object heading', await first());
    await p.evaluate(() => { enterView('lists'); S.D.lock.lists = [S.lcur]; render(); });
    ok('alerts first: Lists live alert above the list heading', await first());
    await p.evaluate(() => enterView('journey'));
    await p.locator('#main form .form-actions .btn-primary').click();
    ok('alerts first: Journey error above the step heading', await first());
    await p.evaluate(() => { setLock(false); askVersionMode(); });
    await p.waitForSelector('.modal.show');
    ok('choice dialog: no option takes focus on opening', await p.evaluate(() => !document.activeElement.matches('input[type=radio]')));
    await p.close();
  }

  /* ---- Empty states have their drawing ---- */
  {
    const p = await open(browser, ROOT + '?sample=hfisland');
    await p.getByRole('button', { name: 'Add section' }).click(); await p.waitForTimeout(150);
    is('empty state: a new section has its drawing and says what to do', await p.evaluate(() => { const e = [...document.querySelectorAll('#main .sb-empty-sm')].pop(); return e ? e.querySelectorAll('img.sb-illus').length + '|' + e.innerText.replace(/\s+/g, ' ').trim() : 'none'; }), '1|No questions yet Add the first with Add question, below.');
    await p.evaluate(() => { S.D.objects.forEach(o => o.deleted = true); S.D.objects = []; S.dsel = { obj: null, prop: null }; render(); });
    is('empty state: a project with no screens has its drawing', await p.$$eval('#main .sb-empty img.sb-illus', a => a.length), 1);
    is('illustrations: none cut off in empty states', await illusCut(p), '');
    is('empty state: no page errors', p.errors.join(' | '), '');
    await p.close();
  }

  /* ---- Laptops: the collapsible sidebar (as in the Mobius navigation) ----
     A work laptop's 1366 x 768. Left to itself the sidebar collapses on Home
     and the Journey below 1440px; collapsed it is a 64px strip of icon-only
     links; a choice made by hand stays; short screens tighten. */
  {
    const p = await open(browser, ROOT, { width: 1366, height: 768 });
    const side = () => p.$eval('#sidebar', e => ({ c: e.classList.contains('is-collapsed'), w: Math.round(e.getBoundingClientRect().width) }));
    is('laptop: Home collapses the sidebar by itself', JSON.stringify(await side()), JSON.stringify({ c: true, w: 64 }));
    is('laptop: toggle named, collapsed', await p.$eval('#sb-side-toggle', b => b.getAttribute('aria-label') + '|' + b.getAttribute('aria-expanded')), 'Open sidebar|false');
    is('laptop: strip links are icon-only, named', await p.$$eval('#sidebar .sb-nav .nav-link', a => a.map(x => x.getAttribute('aria-label') + ':' + x.innerText.trim()).join()), 'Home:,Design:,Lists:,Journey:');
    ok('laptop: no stray text in the sidebar', !(await txt(p, '#sidebar')).includes('null'));
    await p.evaluate(() => { const sc = new Map(Object.entries(SEED.samples).map(([n, t]) => [n, { name: n, root: TST.parse(t) }])); activate(Domain.importProject(SEED.project, sc), null, null, true); });
    is('laptop: Design keeps its objects open', JSON.stringify(await side()), JSON.stringify({ c: false, w: 296 }));
    await p.click('#sb-side-toggle'); await p.waitForTimeout(100);
    is('laptop: collapsed by hand', (await side()).c, true);
    is('laptop: focus stays on the toggle', await p.evaluate(() => document.activeElement.id), 'sb-side-toggle');
    ok('laptop: the page gets the room', await p.$eval('#main', e => e.getBoundingClientRect().width) >= 1290);
    is('laptop: no separate icon for the objects', await p.$$eval('#sidebar .sb-side-nav button.nav-link', a => a.length), 0);
    await p.click('#sidebar [data-fk="rail-domain"]'); await p.waitForTimeout(100);
    is('laptop: pressing a strip icon opens the sidebar (as in Mobius)', (await side()).c, false);
    is('laptop: at the current object', await p.evaluate(() => document.activeElement.classList.contains('is-current')), true);
    await p.click('#sb-side-toggle'); await p.waitForTimeout(100);
    is('laptop: the choice is remembered', await p.evaluate(() => localStorage.getItem('screenBuilder.sidebar')), 'collapsed');
    await p.click('#sidebar [data-fk="rail-journey"]'); await p.waitForTimeout(100);
    is('laptop: a strip icon goes to its view and opens the sidebar', JSON.stringify([await p.evaluate(() => S.view), (await side()).c]), JSON.stringify(['journey', false]));
    await p.click('#sb-side-toggle'); await p.waitForTimeout(100);
    await p.evaluate(() => enterView('lists'));
    is('laptop: and kept from view to view', (await side()).c, true);
    is('laptop: short screen, shorter top bar', await p.$eval('#sb-header', e => Math.round(e.getBoundingClientRect().height)) < 60, true);
    is('laptop: no horizontal scroll', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    is('laptop: no page errors', p.errors.join(' | '), '');
    await p.close();
  }
  {
    const p = await open(browser, ROOT, { width: 1366, height: 768 });
    await p.evaluate(() => { const sc = new Map(Object.entries(SEED.samples).map(([n, t]) => [n, { name: n, root: TST.parse(t) }])); activate(Domain.importProject(SEED.project, sc), null, null, true); });
    const gap = () => p.evaluate(() => { document.querySelector('#main').scrollTop = 1e5; const hd = document.querySelector('#sb-header').getBoundingClientRect().bottom; const r = document.querySelector('.sb-inspector').getBoundingClientRect(); return [Math.abs(r.top - hd - 32) <= 1.5 ? 32 : Math.round(r.top - hd), r.bottom <= innerHeight]; });
    await p.waitForTimeout(100);
    is('sticky: the inspector stops 32px under the top bar, its foot in reach', JSON.stringify(await gap()), JSON.stringify([32, true]));
    await p.close();
  }
  {
    const p = await open(browser, ROOT, { width: 1600, height: 1000 });
    is('wide: sidebar open on Home', await p.$eval('#sidebar', e => e.classList.contains('is-collapsed')), false);
    is('wide: toggle named, open', await p.$eval('#sb-side-toggle', b => b.getAttribute('aria-label') + '|' + b.getAttribute('aria-expanded')), 'Collapse sidebar|true');
    await p.close();
  }

  /* ---- Minimum window width ---- */
  for (const [w, small] of [[1024, false], [1023, true], [768, true], [375, true]]) {
    const p = await open(browser, ROOT + '?sample=hfisland', { width: w, height: 800 });
    is(`width ${w}: ${small ? 'asks for a wider window' : 'shows the app'}`, await p.isVisible('.sb-too-small'), small);
    is(`width ${w}: app ${small ? 'hidden' : 'visible'}`, await p.isVisible('.sb-app'), !small);
    if (small) {
      is(`width ${w}: one heading, the message`, await p.$$eval('h1', hs => hs.filter(x => x.offsetParent).map(x => x.textContent).join()), 'Make your window wider');
      await p.setViewportSize({ width: 1280, height: 800 });
      ok(`width ${w}: widening brings the app back, still open`, await p.isVisible('.sb-app') && (await p.innerText('#sb-header')).includes('HFISLAND'));
    }
    is(`width ${w}: no page errors`, p.errors.join(' | '), '');
    await p.close();
  }

  for (const w of [1920, 1280, 1024]) {
    const p = await open(browser, ROOT + '?sample=hfisland', { width: w, height: 900 });
    const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(`width ${w}: no page-level horizontal scroll`, over <= 0);
    const unnamed = await p.$$eval('button', bs => bs.filter(b => b.offsetParent && !(b.getAttribute('aria-label') || b.innerText.trim())).length);
    is(`width ${w}: every visible button has a name`, unnamed, 0);
    const badLabels = await p.$$eval('label[for]', ls => ls.filter(l => !document.getElementById(l.htmlFor)).length);
    is(`width ${w}: every label[for] has a control`, badLabels, 0);
    const dupIds = await p.evaluate(() => { const s = {}; document.querySelectorAll('[id]').forEach(e => s[e.id] = (s[e.id] || 0) + 1); return Object.values(s).filter(n => n > 1).length; });
    is(`width ${w}: ids unique`, dupIds, 0);
    is(`width ${w}: no page errors`, p.errors.join(' | '), '');
    await p.close();
  }

  await browser.close();
  console.log(`${t.state.pass} pass, ${t.state.fail} fail`);
  process.exit(t.state.fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
