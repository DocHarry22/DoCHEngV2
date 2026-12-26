import { test, expect } from "@playwright/test";

test("portfolio has three honest release groups and exact public links", async ({ page }) => {
  await page.goto("/apps");
  await expect(page.getByRole("heading", {name: "Live and production channels"})).toBeVisible();
  await expect(page.getByRole("heading", {name: "Usable previews and public betas"})).toBeVisible();
  await expect(page.getByRole("heading", {name: "In development — not ready for public use"})).toBeVisible();
  await expect(page.getByRole("link", {name: "Thasi Étoile Boutique", exact: true})).toBeVisible();
  let card = page.locator(".market-card").filter({has: page.getByRole("link", {name: "Thasi Étoile Boutique", exact: true})});
  await expect(card.getByRole("link", {name: "Open Application"})).toHaveAttribute("href", "https://thasi.shop/");
  card = page.locator(".market-card").filter({has: page.getByRole("link", {name: "CourseCompass SA (DoCHEng Compass)", exact: true})});
  await expect(card.getByRole("link", {name: "Open Beta"})).toHaveAttribute("href", "https://coursecompass-sa.thletsholo2.chatgpt.site");
  card = page.locator(".market-card").filter({has: page.getByRole("link", {name: "DoCHClips", exact: true})});
  await expect(card).toContainText("Restricted preview");
  await expect(card.getByRole("link", {name: "Enquire about preview"})).toHaveAttribute("href", "/support?product=dochclips#contact-form");
  await expect(card.locator("a[href^='https://']")).toHaveCount(0);
  await page.getByLabel("Release status", {exact: true}).selectOption("planned");
  await expect(page.getByRole("link", {name: "DoCHora", exact: true})).toBeVisible();
  await expect(page.getByRole("link", {name: "DoCHClips", exact: true})).toHaveCount(0);
  await page.getByRole("button", {name: "Reset filters"}).click();
  await page.getByRole("searchbox", {name: "Search apps"}).fill("DoCHraft");
  await expect(page.getByRole("link", {name: "DoCHraft", exact: true})).toBeVisible();
  await page.getByRole("link", {name: "DoCHraft", exact: true}).click();
  await expect(page.getByRole("heading", {name: "DoCHraft", exact: true})).toBeVisible();
  await expect(page.getByText("No public launch URL has been verified.")).toBeVisible();
  await page.goto("/apps");
  await page.screenshot({path: test.info().outputPath("portfolio.png"), fullPage: true});
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
