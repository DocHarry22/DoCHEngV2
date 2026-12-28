import { expect, test } from "@playwright/test";

test("official artwork follows mode, preset and reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-background-theme", "cosmological-default");
  const menu = async () => {
    if ((page.viewportSize()?.width ?? 0) < 640) {
      await page.getByRole("button", { name: "Toggle navigation menu" }).click();
    }
  };
  const toggle = async () => {
    await menu();
    await page.locator('[aria-label="Toggle color mode"]:visible').first().click();
    await menu();
  };
  const preset = async (name: RegExp) => {
    await menu();
    await page.locator('[aria-label="Open background theme selector"]:visible').first().click();
    await page.getByRole("radio", { name }).click();
    await menu();
  };
  const verify = async (variant: string) => {
    const logos = page.locator(".docheng-brand");
    await expect(logos).toHaveCount(2);
    for (const logo of await logos.all()) {
      await expect(logo).toHaveCSS("background-image", new RegExp("emerald-" + variant + "\\.png"));
    }
    const image = await page.request.get("/brand/emerald-" + variant + ".png");
    expect(image.headers()["content-type"]).toContain("image/png");
  };
  await verify("dark");
  await toggle();
  await verify("light");
  await preset(/Monochrome/);
  await verify("black");
  await toggle();
  await verify("white");
  await page.reload();
  await verify("white");
  await expect(page.locator('link[rel="icon"][media*="light"]')).toHaveAttribute("href", "/brand/icon-black.png");
  await preset(/Cosmological Default/);
  await verify("dark");
});
