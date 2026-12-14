import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base = process.env.TREE_QA_URL || 'http://127.0.0.1:8177/';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROMIUM_PATH && {executablePath: process.env.CHROMIUM_PATH})
});
const widths = [[320,700],[390,844],[768,1024],[1440,900]];
try {
  for (const [width,height] of widths) {
    const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base+'#living-library');
    const shelf = page.locator('#living-archive-search');
    const results = page.locator('#living-archive-note-results');
    assert.equal(await page.locator('#living-archive-results li:visible').count(),6);
    assert.equal(await results.isVisible(),false);
    const atlas = page.locator('#legend-search');
    await atlas.fill('false stale filter');
    await shelf.fill('seed CASSOWÁRY');
    assert.equal(await results.locator('a').count(),1);
    assert.equal(await page.locator('#living-archive-count').innerText(),'0 shelf titles and 1 field note match.');
    await results.getByRole('link',{name:'Southern cassowary'}).focus();
    await page.keyboard.press('Enter');
    await page.waitForURL('**/#legend-cassowary');
    await page.waitForFunction(()=>document.activeElement?.closest('details')?.id==='legend-cassowary');
    assert.equal(await atlas.inputValue(),'');
    assert.equal(await page.locator('#legend-cassowary').evaluate(el=>el.open),true);
    await page.reload();
    await page.waitForFunction(()=>document.getElementById('r-library').checked &&
      document.getElementById('legend-cassowary').open &&
      document.activeElement?.closest('details')?.id==='legend-cassowary');
    // Group jumps remain useful after viewing a bookmarked note.
    await page.locator('#living-archive-results a[href="#legend-earth"]').click();
    assert.equal(new URL(page.url()).hash,'#living-library');
    await shelf.fill('dew web');
    await page.locator('#living-archive-results').getByRole('link',{name:'Dew Web'}).click();
    await page.waitForFunction(()=>document.activeElement?.id==="library-dew-web",null,{timeout:3000});
    await shelf.fill('NoSuchNoteXYZ');
    assert.equal(await page.locator('#living-archive-empty').isVisible(),true);
    assert.equal(await page.locator('#living-archive-count').innerText(),'0 shelf titles and 0 field notes match.');
    await shelf.fill('');
    assert.equal(await page.locator('#living-archive-empty').isVisible(),false);
    assert.equal(await results.isVisible(),false);
    assert.equal(await page.locator('#living-archive-results li:visible').count(),6);
    const bounds = await page.locator('#library-catalog').evaluate(el=>[el.scrollWidth,el.clientWidth]);
    assert.ok(bounds[0] <= bounds[1]+2,'Archive overflows horizontally');
    await page.goto(base+'#legend-green-sturgeon');
    await page.waitForFunction(()=>document.getElementById('r-library').checked &&
      document.getElementById('legend-green-sturgeon').open);
    await page.locator('.library .realm-back').click();
    await page.waitForURL('**/#portal-hub');
    assert.equal(await page.locator('.hub .hub-hit').count(),6);
    await page.goBack();
    await page.waitForURL('**/#living-library');
    assert.equal(await page.locator('#r-library').isChecked(),true);
    assert.deepEqual(errors,[]);
    console.log('PASS '+width+'×'+height+' field-note search, stale filter, deep links, focus, Dew Web, empty/reset, Back and Hub');
    await page.close();
  }
} finally {
  await browser.close();
}
