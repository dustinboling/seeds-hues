/**
 * U-2 neighbor table sanity (crop-map hero §10).
 *
 * Every recorded NON-override neighbor's display centroid lies in the named
 * direction's cone (display centroids = inset-frame positions for the nine
 * inset members, placed positions otherwise). The generator's hand-override
 * map is exempt by construction — AK →= WA and HI →= CA are conventional
 * off-map jumps whose placed geometry cannot satisfy any cone — and is
 * pinned exactly instead, along with the §5.3 trap pairs. No
 * self-neighbors; WA has no `l` neighbor (no wrapping).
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
  nb: Partial<Record<"u" | "d" | "l" | "r", string>>;
}

const states = geometry.states as unknown as Record<string, GeoEntry>;
const members = new Set<string>(geometry.inset.members);

const DIRS = {
  u: [0, -1],
  d: [0, 1],
  l: [-1, 0],
  r: [1, 0],
} as const;

/** Outer-space display position: inset-frame mapping for the nine, placed cx/cy otherwise. */
function displayPos(code: string): [number, number] {
  const e = states[code]!;
  if (!members.has(code)) return [e.cx, e.cy];
  const [vx, vy, vw, vh] = geometry.inset.viewBox.split(" ").map(Number) as [number, number, number, number];
  const f = geometry.inset.frame;
  return [f.x + ((e.cx - vx) / vw) * f.w, f.y + ((e.cy - vy) / vh) * f.h];
}

const overrides = (geometry.meta?.overrides ?? {}) as Record<string, Partial<Record<string, string>>>;

describe("U-2 neighbor table sanity (§5.3)", () => {
  it("records only u/d/l/r keys pointing at real entries, never self", () => {
    for (const [code, e] of Object.entries(states)) {
      for (const [dir, target] of Object.entries(e.nb)) {
        expect(["u", "d", "l", "r"], `${code} key ${dir}`).toContain(dir);
        expect(states[target], `${code} ${dir} → ${target}`).toBeDefined();
        expect(target, `${code} self-neighbor`).not.toBe(code);
      }
    }
  });

  it("holds every non-override neighbor inside its direction cone (±60°)", () => {
    for (const [code, e] of Object.entries(states)) {
      const [sx, sy] = displayPos(code);
      for (const [dir, target] of Object.entries(e.nb) as [keyof typeof DIRS, string][]) {
        if (overrides[code]?.[dir] === target) continue; // hand override: pinned exactly below.
        const [tx, ty] = displayPos(target);
        const dx = tx - sx;
        const dy = ty - sy;
        const len = Math.hypot(dx, dy);
        expect(len, `${code} ${dir} → ${target} degenerate`).toBeGreaterThan(0);
        const [vx, vy] = DIRS[dir];
        const cos = (dx * vx + dy * vy) / len;
        expect(cos, `${code} ${dir} → ${target} inside ±60° cone`).toBeGreaterThanOrEqual(0.5 - 1e-9);
      }
    }
  });

  it("holds the §5.3 trap pairs exactly", () => {
    const traps: [string, keyof typeof DIRS, string][] = [
      ["WA", "d", "OR"],
      ["OR", "u", "WA"],
      ["CA", "r", "NV"],
      ["TX", "u", "OK"],
      ["FL", "u", "GA"],
      ["ME", "l", "NH"],
      ["AK", "r", "WA"],
      ["HI", "r", "CA"],
      ["DC", "u", "MD"],
    ];
    for (const [code, dir, target] of traps) {
      expect(states[code]!.nb[dir], `${code} ${dir}`).toBe(target);
    }
  });

  it("logs every trap pair as a hand override (the cone exemption list)", () => {
    for (const [code, dir, target] of [
      ["WA", "d", "OR"],
      ["OR", "u", "WA"],
      ["CA", "r", "NV"],
      ["TX", "u", "OK"],
      ["FL", "u", "GA"],
      ["ME", "l", "NH"],
      ["AK", "r", "WA"],
      ["HI", "r", "CA"],
      ["DC", "u", "MD"],
    ] as const) {
      expect(overrides[code]?.[dir], `override ${code} ${dir}`).toBe(target);
    }
  });

  it("never wraps: Washington has no west neighbor", () => {
    expect(states["WA"]!.nb.l).toBeUndefined();
  });
});
