/**
 * U-4 geometry artifact (crop-map hero §10).
 *
 * The committed state-map-geometry.json: 51 keys, no PR; every `d` parses
 * with ≥1 subpath; centroids sit inside their bboxes and within 12 units
 * of the largest polygon's area centroid (which also pins Michigan to the
 * Lower Peninsula — its largest polygon); total path data ≤ 24 KB raw.
 */
import { describe, expect, it } from "vitest";
import geometry from "../../src/lib/state-map-geometry.json";

interface GeoEntry {
  d: string;
  cx: number;
  cy: number;
  bbox: [number, number, number, number];
  area: number;
  hitW: number;
  col: number;
  nb: Record<string, string>;
}

const states = geometry.states as unknown as Record<string, GeoEntry>;

/** Parse one `d` into rings of [x, y] points (M…L…Z per subpath). */
function parseRings(d: string): [number, number][][] {
  const rings: [number, number][][] = [];
  for (const part of d.split("M").slice(1)) {
    const nums = part.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    if (nums.length < 6 || nums.length % 2 !== 0) throw new Error(`malformed subpath in ${d.slice(0, 40)}…`);
    const ring: [number, number][] = [];
    for (let i = 0; i < nums.length; i += 2) ring.push([nums[i]!, nums[i + 1]!]);
    if (!part.includes("Z")) throw new Error(`subpath not closed in ${d.slice(0, 40)}…`);
    rings.push(ring);
  }
  return rings;
}

function ringAreaCentroid(ring: [number, number][]): { area: number; cx: number; cy: number } {
  let a2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i]!;
    const [x1, y1] = ring[i + 1]!;
    const cross = x0 * y1 - x1 * y0;
    a2 += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  const area = Math.abs(a2) / 2;
  if (area === 0) return { area: 0, cx: ring[0]![0]!, cy: ring[0]![1]! };
  return { area, cx: cx / (3 * a2), cy: cy / (3 * a2) };
}

describe("U-4 geometry artifact (§3)", () => {
  it("has 51 entries, no PR, with DC kept", () => {
    expect(Object.keys(states)).toHaveLength(51);
    expect(states["PR"]).toBeUndefined();
    expect(states["DC"]).toBeDefined();
    expect(geometry.viewBox).toBe("0 0 960 600");
  });

  it("parses every path with ≥1 closed subpath", () => {
    for (const [code, e] of Object.entries(states)) {
      const rings = parseRings(e.d);
      expect(rings.length, `${code} subpaths`).toBeGreaterThanOrEqual(1);
    }
    // Multi-polygon states survive the island filter as one entry.
    expect(parseRings(states["HI"]!.d).length, "Hawaii islands").toBeGreaterThan(1);
    expect(parseRings(states["MI"]!.d).length, "Michigan peninsulas").toBeGreaterThan(1);
  });

  it("keeps centroids inside bboxes and within 12u of the largest polygon's area centroid", () => {
    for (const [code, e] of Object.entries(states)) {
      const [x, y, w, h] = e.bbox;
      expect(e.cx, `${code} cx in bbox`).toBeGreaterThanOrEqual(x);
      expect(e.cx, `${code} cx in bbox`).toBeLessThanOrEqual(x + w);
      expect(e.cy, `${code} cy in bbox`).toBeGreaterThanOrEqual(y);
      expect(e.cy, `${code} cy in bbox`).toBeLessThanOrEqual(y + h);
      let best = { area: -1, cx: 0, cy: 0 };
      for (const ring of parseRings(e.d)) {
        const got = ringAreaCentroid(ring);
        if (got.area > best.area) best = got;
      }
      expect(Math.hypot(e.cx - best.cx, e.cy - best.cy), `${code} near largest-polygon centroid`).toBeLessThanOrEqual(12);
    }
  });

  it("holds total path data to ≤ 24 KB raw", () => {
    const total = Object.values(states).reduce((n, e) => n + e.d.length, 0);
    expect(total).toBeLessThanOrEqual(24 * 1024);
  });

  it("emits sane hit widths, column bands, and the inset object", () => {
    for (const [code, e] of Object.entries(states)) {
      expect(e.hitW, `${code} hitW`).toBeGreaterThanOrEqual(2);
      expect(Number.isInteger(e.col) && e.col >= 0 && e.col < 20, `${code} col`).toBe(true);
      expect(e.area, `${code} area`).toBeGreaterThan(0);
    }
    expect(geometry.inset.frame).toEqual({ x: 748, y: 96, w: 208, h: 308 });
    expect([...geometry.inset.members].sort()).toEqual(["CT", "DC", "DE", "MA", "MD", "NH", "NJ", "RI", "VT"]);
    expect(geometry.inset.leaders.length).toBeGreaterThan(0);
    expect(geometry.inset.dots).toHaveLength(9);
  });
});
