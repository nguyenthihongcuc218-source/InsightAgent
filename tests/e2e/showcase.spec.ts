import {expect, test} from "@playwright/test";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";

const showcase = pathToFileURL(resolve("docs/index.html")).href;
const report = readFileSync("release-evidence/deb9018-online-report.md", "utf8");

for (const width of [375, 1440]) {
  test(`showcase at ${width}px links report claims to evidence and loads screenshots`, async ({page}) => {
    await page.setViewportSize({width, height: 900});
    await page.goto(showcase);
    await expect(page.getByRole("heading", {level: 1})).toContainText("产品机会");
    await page.getByRole("link", {name: "探索真实案例"}).click();
    await expect(page).toHaveURL(/#study$/);
    const proposal = page.locator("details").filter({hasText: "统一 Agent v2 文件引用校验"});
    await proposal.locator("summary").click();
    await expect(proposal.getByRole("link", {name: "Issue #48401"})).toBeVisible();
    for (const link of await page.locator(".sources a").evaluateAll(nodes => nodes.map(node => node.getAttribute("href")))) {
      expect(report).toContain(link);
    }
    await page.locator("#workspace").scrollIntoViewIfNeeded();
    for (const image of await page.locator(".gallery img").all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
