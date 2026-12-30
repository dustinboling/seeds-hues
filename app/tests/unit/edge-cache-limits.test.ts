/**
 * The isolate's page map is bounded in age and in size (src/server/edge-cache.ts): a removed
 * seller cannot outlive the other caches, and invented filter URLs cannot fill the memory.
 */
import { describe, expect, it } from "vitest";
import { EDGE_ENTRY_MAX_AGE_MS, EDGE_MAX_ENTRIES, readEdge, storeEdge, type EdgeEntry } from "../../src/server/edge-cache";

const entry = (body: string): EdgeEntry => ({ status: 200, headers: [], body });

describe("the isolate page map", () => {
  it("serves an entry until its age limit, then drops it", () => {
    const edge = new Map<string, EdgeEntry>();
    storeEdge(edge, "/seller/a", entry("a"), 1000);
    expect(readEdge(edge, "/seller/a", 1000 + EDGE_ENTRY_MAX_AGE_MS - 1)?.body).toBe("a");
    expect(readEdge(edge, "/seller/a", 1000 + EDGE_ENTRY_MAX_AGE_MS)).toBeUndefined();
    expect(edge.size).toBe(0);
  });

  it("never holds more than its limit, and drops the oldest first", () => {
    const edge = new Map<string, EdgeEntry>();
    for (let i = 0; i < EDGE_MAX_ENTRIES; i += 1) storeEdge(edge, `/seller/a?page=${i}`, entry(String(i)), i);
    // Storing a key again makes it the newest.
    storeEdge(edge, "/seller/a?page=0", entry("again"), 1000);
    storeEdge(edge, "/seller/b", entry("b"), 1001);
    expect(edge.size).toBe(EDGE_MAX_ENTRIES);
    expect(edge.has("/seller/a?page=1")).toBe(false);
    expect(readEdge(edge, "/seller/a?page=0", 1002)?.body).toBe("again");
    expect(readEdge(edge, "/seller/b", 1002)?.body).toBe("b");
  });
});
