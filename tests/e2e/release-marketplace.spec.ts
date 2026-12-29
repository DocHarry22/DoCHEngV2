import { test, expect } from "@playwright/test";
import { resolve } from "node:path";

test("software marketplace filters real release links and preserves the full portfolio", async ({page})=>{
 await page.goto('/downloads');
 await expect(page.locator('article[id]')).toHaveCount(20);
 await expect(page.getByRole('link',{name:'Download for Windows',exact:true})).toHaveAttribute('href','https://github.com/DocHarry22/docheng-accounts-releases/releases/download/v0.3.0/DoCHEngAccounts-0.3.0-Setup.msi');
 await expect(page.getByRole('link',{name:'Download for Android',exact:true})).toHaveAttribute('href','https://github.com/DocHarry22/apologiasancta-ui/releases/download/android-v1.0.3/apologia-sancta.apk');
 await page.getByRole('button',{name:/Windows 1/}).click();
 await expect(page.locator('article[id]')).toHaveCount(1);
 await expect(page.getByRole('button',{name:/Windows 1/})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:/Android 1/}).click();
 await expect(page.locator('article[id]')).toHaveCount(1);
 await expect(page.getByRole('link',{name:'Download for Android',exact:true})).toBeVisible();
 await page.getByRole('button',{name:/Web 8/}).click();
 await expect(page.locator('article[id]')).toHaveCount(8);
 await expect(page.locator('#water-nest').getByRole('link',{name:'Open web app'})).toHaveAttribute('href','https://waternest.co.za/');
 await expect(page.locator('a[href*=".apk"]')).toHaveCount(0);
 await page.getByRole('button',{name:/Development 11/}).click();
 await expect(page.locator('article[id]')).toHaveCount(11);
 await expect(page.locator('article[id] a[href*=".apk"],article[id] a[href*=".msi"]')).toHaveCount(0);
 await page.getByRole('button',{name:/All 20/}).click();
 await page.getByRole('searchbox',{name:'Search applications'}).fill('Accounts');
 await expect(page.locator('article[id]')).toHaveCount(1);
 await expect(page.locator('#docheng-accounts')).toBeVisible();
 await page.getByRole('searchbox').fill('does not exist');
 await expect(page.getByRole('heading',{name:'No matching applications'})).toBeVisible();
 await page.getByRole('button',{name:'Reset filters'}).click();
 await expect(page.locator('article[id]')).toHaveCount(20);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test("checksums disclose and copy via keyboard without changing installer eligibility", async ({page,context})=>{
 await context.grantPermissions(['clipboard-read','clipboard-write']);
 await page.goto('/downloads#docheng-accounts');
 const card=page.locator('#docheng-accounts');
 const summary=card.locator('summary').filter({hasText:'Release details'});await summary.focus();await page.keyboard.press('Enter');
 await expect(summary.locator('..')).toHaveAttribute('open','');
 const hash=card.locator('code');await expect(hash).toHaveText('43fd25e1e92b919bbb863d46bbdfc34c4229121d46cf5327108b3f493b0e055a');
 await card.getByRole('button',{name:'Copy SHA-256 for Windows'}).click();
 await expect(card.getByRole('status')).toHaveText('Checksum copied.');
 expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(await hash.textContent());
 await card.getByRole('link',{name:'Product details'}).click();
 await expect(page.getByRole('heading',{name:'Get the public installer'})).toBeVisible();
 await expect(page.getByRole('link',{name:'Download for Windows',exact:true})).toHaveAttribute('href','https://github.com/DocHarry22/docheng-accounts-releases/releases/download/v0.3.0/DoCHEngAccounts-0.3.0-Setup.msi');
 await page.goto('/products/apologia-sancta');
 await expect(page.getByRole('heading',{name:'Get the Android preview'})).toBeVisible();
});

test("marketplace accessible structure, theme and responsive widths", async ({page})=>{
 await page.goto('/downloads');
 for (const theme of ['light','dark']) {
  await page.evaluate(theme=>{localStorage.setItem('theme',theme);document.documentElement.classList.remove('light','dark');document.documentElement.classList.add(theme)},theme);
  await page.addScriptTag({path:resolve('node_modules/axe-core/axe.min.js')});
  const violations=await page.evaluate(async()=>{const axe=(window as unknown as {axe:{run:(sel:string,opts:object)=>Promise<{violations:{id:string;impact:string;nodes:{html:string}[]}[]}>}}).axe;return (await axe.run('main',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.filter(v=>v.impact==='serious'||v.impact==='critical').map(v=>({id:v.id,nodes:v.nodes.map(n=>n.html)}))});
  expect(violations).toEqual([]);
 }
 for (const width of [360,390,430]) {
  await page.setViewportSize({width,height:850});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
});

test("Accounts manual preview remains distinct from the fallback installer", async ({page})=>{
 await page.goto('/downloads#docheng-accounts');
 const preview=page.getByRole('region',{name:'Accounts manual evaluation preview'});
 await expect(preview).toBeVisible();
 await expect(preview).toContainText('Evaluation only');
 await expect(page.getByRole('link',{name:'Download for Windows',exact:true})).toHaveAttribute('href','https://github.com/DocHarry22/docheng-accounts-releases/releases/download/v0.3.0/DoCHEngAccounts-0.3.0-Setup.msi');
 await preview.getByText('Preview file checksum',{exact:true}).click();
 await expect(preview.getByRole('link',{name:'Manual ZIP download'})).toHaveAttribute('href','https://github.com/DocHarry22/docheng-accounts-releases/releases/download/v0.5.2-review.1/DoCHEngAccounts-0.5.2-portable-review-20261229.zip');
 await expect(preview).toContainText('af35ac24ad39f5c8bd3b3988d319dbcae43e6c85aeef6bc9fe172d41beb563d1');
 await page.goto('/products/docheng-accounts');
 await expect(preview).toBeVisible();
 await expect(page.getByRole('link',{name:'Download for Windows',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
