/**
 * Machine-file regeneration + storage (the sitemap/deploy deadlock fix).
 *
 * Sitemaps and llms.txt are catalog-derived, but they ship as build-time
 * static assets (vite-plugin-machine-files → dist/client → the ASSETS
 * binding). Before this module, a catalog write (a seller approved in
 * admin, say) could purge the page caches through /internal/revalidate but
 * could NEVER update the sitemap: the asset only changed on the next
 * deploy — and the deploy gate compares the fresh build against the live
 * asset, so one approved seller deadlocked every later deploy.
 *
 * The fix, following the design the revalidate handler's doc comment
 * always described: on a successful revalidate the Worker regenerates the
 * machine files from the live catalog (generateMachineFiles — the same
 * function the build uses) and stores them in R2 (the existing
 * seeds-hues-cache bucket, keys namespaced per host so preview and
 * production never overwrite each other). GETs then serve whichever copy
 * is newer — the stored one or the baked asset — decided by the
 * catalog-seq comment every sitemap carries (data/sitemap.ts). llms.txt
 * carries no seq comment; its stored seq rides in the object metadata,
 * and because every catalog write path revalidates, a stored llms.txt is
 * never older than the baked one in practice.
 *
 * robots.txt is deliberately NOT regenerated or stored: it is a pure
 * function of the site URL with no catalog input (a byte-parity fixture
 * pins it), so the baked asset is always current for its code version.
 *
 * Cost shape: regeneration runs only on revalidate (write path). Normal
 * traffic pays one R2 GET for a machine-file path at most — and sitemap
 * reads stay on the route class's must-revalidate caching, so crawlers
 * mostly revalidate cheaply against whichever copy is current.
 */
import { parseCatalogSeq, SITEMAP_FILENAMES } from "../data/sitemap";
import { generateMachineFiles, type MachineFilesInput } from "./machine-files";

/** The catalog-dependent machine files: everything generateMachineFiles emits except robots.txt. */
export const REGENERATED_MACHINE_FILES = ["llms.txt", "sitemap.xml", ...SITEMAP_FILENAMES] as const;

export type RegeneratedMachineFile = (typeof REGENERATED_MACHINE_FILES)[number];

export interface StoredMachineFile {
  body: string;
  /** The catalog seq the body was generated from (-1 when unknown). */
  seq: number;
  etag: string | null;
}

export interface MachineFileStore {
  get(name: RegeneratedMachineFile): Promise<StoredMachineFile | null>;
  put(name: RegeneratedMachineFile, body: string, seq: number): Promise<void>;
}

/** The machine-file name a request path maps to, or null when it is not one. */
export function machineFileNameForPath(pathname: string): RegeneratedMachineFile | null {
  if (pathname === "/llms.txt") return "llms.txt";
  if (pathname === "/sitemap.xml") return "sitemap.xml";
  const segment = pathname.slice(1);
  return (SITEMAP_FILENAMES as readonly string[]).includes(segment) ? (segment as RegeneratedMachineFile) : null;
}

export function machineFileContentType(name: RegeneratedMachineFile): string {
  return name === "llms.txt" ? "text/plain" : "application/xml";
}

/**
 * Regenerate every catalog-dependent machine file from the live catalog
 * and store the set. Returns the catalog seq the set was generated from
 * (read back out of the sitemap index's own seq comment, so the stored
 * metadata can never disagree with the bodies). Callers run this AFTER a
 * purge, so generation reads the fresh catalog through the emptied cache.
 */
export async function regenerateMachineFiles(store: MachineFileStore, input: MachineFilesInput): Promise<number> {
  const files = await generateMachineFiles(input);
  const seq = parseCatalogSeq(files["sitemap.xml"]);
  if (seq === null) throw new Error("regenerated sitemap index carries no catalog-seq comment");
  for (const name of REGENERATED_MACHINE_FILES) {
    await store.put(name, files[name], seq);
  }
  return seq;
}

/** The minimal R2 surface the store needs (structural, so tests can fake it). */
export interface R2BucketLike {
  get(key: string): Promise<{
    text(): Promise<string>;
    etag: string;
    httpEtag: string;
    customMetadata?: Record<string, string>;
  } | null>;
  put(
    key: string,
    value: string,
    options?: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> },
  ): Promise<unknown>;
}

/**
 * The R2-backed store. Keys are namespaced by the serving host
 * (`machine-files/<host>/<file>`) so the preview Worker — which shares the
 * bucket — can never overwrite production's regenerated files.
 */
export function createR2MachineFileStore(bucket: R2BucketLike, host: string): MachineFileStore {
  const key = (name: RegeneratedMachineFile): string => `machine-files/${host}/${name}`;
  return {
    async get(name) {
      const obj = await bucket.get(key(name));
      if (!obj) return null;
      const body = await obj.text();
      const metaSeq = obj.customMetadata?.seq;
      const seq = metaSeq !== undefined && Number.isFinite(Number(metaSeq)) ? Number(metaSeq) : (parseCatalogSeq(body) ?? -1);
      return { body, seq, etag: obj.httpEtag ?? obj.etag ?? null };
    },
    async put(name, body, seq) {
      await bucket.put(key(name), body, {
        httpMetadata: { contentType: machineFileContentType(name) },
        customMetadata: { seq: String(seq) },
      });
    },
  };
}

/** An in-memory store for tests and the Node harness. */
export function createMemoryMachineFileStore(): MachineFileStore {
  const entries = new Map<RegeneratedMachineFile, StoredMachineFile>();
  return {
    async get(name) {
      return entries.get(name) ?? null;
    },
    async put(name, body, seq) {
      entries.set(name, { body, seq, etag: `"mf-${seq}-${body.length}"` });
    },
  };
}
