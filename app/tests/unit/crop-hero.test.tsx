/**
 * Crop-page garden-bed hero slot (Phase 1 pilots): the three approved
 * paintings render at the top of their crop pages through the image
 * manifest's versioned keys; hero-less crops render nothing at all, so
 * their layout is byte-identical to before the slot existed.
 */
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CropHero } from "../../src/components/crop/CropHero";
import { CROP_HEROES, cropHeroFor } from "../../src/lib/crop-heroes";
import { KEY_OVERRIDES } from "../../src/lib/images-data";
import { originalKey } from "../../src/lib/images";

const PILOTS = [
  { slug: "snapdragon", width: 2400, height: 1600, varieties: ["Potomac Appleblossom", "Orange Wonder", "Madame Butterfly Bronze", "Black Prince"] },
  { slug: "sweet-pea", width: 2880, height: 1440, varieties: ["Jilly", "Nimbus", "Windsor"] },
  { slug: "zinnia", width: 2400, height: 1600, varieties: ["Benary's Giant Wine", "Benary's Giant Orange", "Benary's Giant Lime", "Oklahoma Salmon"] },
] as const;

describe("crop hero manifest data", () => {
  it("holds exactly the three Phase 1 pilots", () => {
    expect(Object.keys(CROP_HEROES).sort()).toEqual(["snapdragon", "sweet-pea", "zinnia"]);
  });

  it("maps each pilot to its versioned R2 key with master dimensions and variety-naming alt", () => {
    for (const pilot of PILOTS) {
      const hero = cropHeroFor(pilot.slug);
      expect(hero, pilot.slug).toBeDefined();
      expect(hero!.path).toBe(`/artwork/crop-heroes/${pilot.slug}.webp`);
      expect(originalKey(hero!.path)).toBe(`artwork/crop-heroes/${pilot.slug}-v2.webp`);
      expect(KEY_OVERRIDES[hero!.path]).toBe(`artwork/crop-heroes/${pilot.slug}-v2.webp`);
      expect(hero!.width).toBe(pilot.width);
      expect(hero!.height).toBe(pilot.height);
      for (const variety of pilot.varieties) expect(hero!.alt).toContain(variety);
    }
  });

  it("has no hero for hero-less or unknown crops", () => {
    expect(cropHeroFor("lisianthus")).toBeUndefined();
    expect(cropHeroFor("sunflower")).toBeUndefined();
    expect(cropHeroFor("")).toBeUndefined();
    expect(cropHeroFor("constructor")).toBeUndefined();
  });
});

describe("CropHero rendering", () => {
  it("renders the painting whole, eager, with aspect attributes and responsive tiers", () => {
    for (const pilot of PILOTS) {
      const html = renderToString(<CropHero slug={pilot.slug} />);
      expect(html).toContain('data-testid="crop-hero"');
      expect(html).toContain(`width="${pilot.width}"`);
      expect(html).toContain(`height="${pilot.height}"`);
      expect(html).toContain('loading="eager"');
      expect(html.toLowerCase()).toContain('fetchpriority="high"');
      for (const w of [768, 1200, 1600]) {
        expect(html).toContain(`width=${w},quality=80,format=jpeg,fit=scale-down/artwork/crop-heroes/${pilot.slug}-v2.webp ${w}w`);
      }
      for (const variety of pilot.varieties) expect(html).toContain(variety.replace(/'/g, "&#x27;"));
    }
  });

  it("renders nothing for a hero-less crop (no placeholder, no hole)", () => {
    expect(renderToString(<CropHero slug="lisianthus" />)).toBe("");
  });
});
