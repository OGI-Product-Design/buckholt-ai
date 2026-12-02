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
    await p.getByRole('button', { name: 'New list' }).first().click(); await modalOpen(p);
    await p.getByLabel('List table name').fill('LIST_HFISLAND_PETS'); await p.locator('.modal').getByRole('button', { name: 'Save' }).click(); await modalGone(p);
    is('lists: new list selected', await txt(p, '#main h1'), 'LIST_HFISLAND_PETS');
    await p.getByLabel('Paste several items').fill('DOG00001,Dog\nCat');
    await p.getByRole('button', { name: 'Add pasted items' }).click();
    is('lists: two items', await p.evaluate(() => S.lists.get('LIST_HFISLAND_PETS').items.length), 2);
    ok('lists: SQL generated', (await txt(p, 'pre.sb-pre')).includes("MERGE [dbo].[LIST_HFISLAND_PETS]"));
    await p.getByLabel('Filter list tables').fill('PETS');
    is('lists: filter', await p.$$eval('#sb-panel .sb-outline-btn', a => a.length), 1);
    is('lists: no page errors', p.errors.join(' | '), '');

    /* ---- Journey ---- */
    await p.locator('#sb-rail .nav-link', { hasText: 'Journey' }).click();
    is('journey: starts on Client details', await txt(p, '#main h1'), 'Client details');
    await p.getByRole('button', { name: 'Next' }).click();
    is('journey: step 1', await txt(p, '#main h1'), 'Proposer Details');
    is('progress: no pre-release Stepper markup', await p.$$eval('.stepper, .stepper-item, .sub-stepper', a => a.length), 0);
    is('progress: Buckholt List of steps beside the step', await p.$$eval('#main .sb-stepper ul.list > li.list-item > .list-icon', a => a.length), 9);
    is('progress: Buckholt Progress heads the step, inside its column', await p.$eval('#main .progress-container .progress', e => { const c = e.closest('[class*=col-]').getBoundingClientRect(), r = e.getBoundingClientRect(); return r.left >= c.left - 1 && r.right <= c.right + 1; }), true);
    is('progress: Client details done, with the List success icon', await p.$eval('#main .sb-stepper ul.list > li.list-item:first-child .list-icon', e => e.classList.contains('text-success') && !!e.querySelector('.fa-circle-check')), true);
    is('progress: current step marked in text and aria', await p.$eval('#main .sb-stepper [aria-current=step] strong', e => e.textContent), 'Proposer Details');
    is('progress: after the quote as a level-2 list', await p.$$eval('#main .sb-stepper ul.list > li > ul > li.list-item', a => a.length), 4);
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
    await p.locator('#sb-panel').getByRole('button', { name: /Quote summary/ }).click();
    is('journey: quote summary', await txt(p, '#main h1'), 'Quote summary');
    await p.locator('#sb-panel').getByRole('button', { name: /Checklist/ }).click();
    is('journey: checklist config', await txt(p, '#main h1'), 'Checklist');
    await p.getByRole('button', { name: 'Add checklist question' }).click();
    is('journey: checklist JSON updated', await p.evaluate(() => S.jb.product.Checklist.Questions.length), 2);
    await p.locator('#sb-panel input[type=checkbox]').nth(3).uncheck(); await p.waitForTimeout(100);
    is('journey: unticked step left out', await p.evaluate(() => S.jb.perScreen.length), 5);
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
  /* ---- One primary action per page (OGI design standards) ----
     Counts visible Primary Buttons outside dialogs in every view. */
  {
    const p = await open(browser, ROOT);
    const primaries = () => p.evaluate(() => [...document.querySelectorAll('.btn-primary')].filter(b => !b.closest('.modal') && b.offsetParent).map(b => b.innerText.trim()));
    const one = async l => { const got = await primaries(); is(`one primary: ${l}`, got.length + (got.length === 1 ? '' : ' (' + got.join(', ') + ')'), 1); };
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
