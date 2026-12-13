// @vitest-environment jsdom
/**
 * /privacy discloses exactly what the build can load: with the production
 * analytics vars set it names GA4 (first-party _ga cookies, 14-month
 * retention, Signals + ads personalization off, the six no-price/no-PII
 * events) and Cloudflare Web Analytics alongside the cookieless /go/ counts;
 * with them unset it keeps the no-analytics sentence.
 */
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

async function renderPrivacy(): Promise<string> {
  vi.resetModules();
  const { default: Page } = await import("../../pages/privacy/+Page");
  render(<Page />);
  return screen.getByRole("article").textContent ?? "";
}

describe("/privacy analytics disclosure", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("with GA4 + CF Web Analytics configured", async () => {
    vi.stubEnv("VITE_GA_MEASUREMENT_ID", "G-TEST000000");
    vi.stubEnv("VITE_CF_ANALYTICS_TOKEN", "cf-test-token");
    const text = await renderPrivacy();
    expect(text).toContain("Google Analytics 4");
    expect(text).toContain("first-party _ga cookies for our Hues Seed Directory property");
    expect(text).toContain("Google Signals and ads personalization (remarketing) are turned off");
    expect(text).toContain("kept for 14 months");
    expect(text).toContain("page views, variety views, directory searches, filter selections, outbound shop clicks, and confirmed waitlist signups");
    expect(text).toContain("never a price");
    expect(text).toContain("Cloudflare Web Analytics on seeds.hues.flowers");
    expect(text).toContain("without cookies or cross-site tracking");
    expect(text).toContain("/go/");
    expect(text).not.toContain("No analytics script is currently loaded");
    expect(text).not.toContain("Hughes");
    // The ID itself never reaches the page.
    expect(text).not.toContain("G-TEST000000");
  });

  it("with nothing configured (dev, preview, CI)", async () => {
    vi.stubEnv("VITE_GA_MEASUREMENT_ID", "");
    vi.stubEnv("VITE_CF_ANALYTICS_TOKEN", "");
    const text = await renderPrivacy();
    expect(text).toContain("No analytics script is currently loaded.");
    expect(text).toContain("Nothing is stored for tracking.");
    expect(text).not.toContain("Google Analytics");
    expect(text).toContain("/go/");
  });
});
