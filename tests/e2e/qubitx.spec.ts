import { test, expect } from "@playwright/test";

const ROUTES = [
  "/",
  "/wallet",
  "/send",
  "/receive",
  "/swap",
  "/transactions",
  "/contacts",
  "/portfolio",
  "/quantum",
  "/security",
  "/explorer",
  "/settings",
];

test.describe("QubitX Core E2E Verification", () => {
  test("all primary routes render without console errors or horizontal overflow", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("main")).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
      );
      expect(overflow, `Horizontal overflow detected on ${route}`).toBe(false);
    }

    expect(consoleErrors).toEqual([]);
  });

  test("contacts CRUD persists across page reload", async ({ page }) => {
    await page.goto("/contacts");
    await page.fill("#contact-name", "Playwright Test Contact");
    await page.fill("#contact-address", "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045");
    await page.getByRole("button", { name: "Add Contact" }).click();

    await expect(page.getByText("Playwright Test Contact")).toBeVisible();
    await page.reload();
    await expect(page.getByText("Playwright Test Contact")).toBeVisible();

    await page.getByRole("button", { name: "Delete Playwright Test Contact" }).click();
    await expect(page.getByText("Playwright Test Contact")).not.toBeVisible();
  });

  test("Quantum Lab simulates Bell state and runs QUBO optimization", async ({ page }) => {
    await page.goto("/quantum");
    await expect(page.getByText("Interactive Circuit Builder")).toBeVisible();
    await page.getByRole("button", { name: /Run 1024 Shots/i }).click();
    await expect(page.getByText("Sampled (1024 shots)")).toBeVisible();

    await page.getByRole("button", { name: "QUBO Playground" }).click();
    await page.getByRole("button", { name: /Run Optimization/i }).click();
    await expect(page.getByText("Exact Brute Force")).toBeVisible();
    await expect(page.getByText("Simulated Annealing", { exact: true }).first()).toBeVisible();
  });

  test("Qubit AI drawer opens and executes local command mode honestly", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Toggle Qubit AI Assistant" }).click();
    await expect(page.getByRole("heading", { name: "Qubit AI" })).toBeVisible();
    await page.getByRole("button", { name: "Is my wallet quantum resistant?" }).click();
    await expect(page.getByText(/secp256k1/i).first()).toBeVisible();
  });

  test("Security Center and Swap display honest status disclosures", async ({ page }) => {
    await page.goto("/security");
    await expect(page.getByText("No Fake Security Score")).toBeVisible();
    await expect(page.getByText("FINALITY VERIFIED")).toBeVisible();

    await page.goto("/swap");
    await expect(page.getByText(/Coming Soon/i).first()).toBeVisible();
  });
});
