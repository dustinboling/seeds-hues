/**
 * "Enter your ZIP" → a USDA zone. The lookup runs on the visitor's device
 * against the static table at /zip-zones.json, fetched only when they ask;
 * the ZIP is never sent anywhere or put in the URL. Renders nothing before
 * hydration, because it cannot work without JavaScript (the zone menu
 * beside it can).
 */
import { useId, useState, type FormEvent } from "react";
import { zoneForZip, type ZipZoneTable } from "../../lib/zones";
import { useHydrated } from "../../lib/use-hydrated";

let tablePromise: Promise<ZipZoneTable> | null = null;

function loadTable(): Promise<ZipZoneTable> {
  if (tablePromise) return tablePromise;
  tablePromise = fetch("/zip-zones.json").then((r) => {
    if (!r.ok) throw new Error(`zip-zones ${r.status}`);
    return r.json() as Promise<ZipZoneTable>;
  });
  return tablePromise;
}

export function ZipToZone({ onZone, label = "Not sure? Enter your ZIP" }: { onZone: (halfZone: string) => void; label?: string }) {
  const hydrated = useHydrated();
  const id = useId();
  const [zip, setZip] = useState("");
  const [message, setMessage] = useState("");
  if (!hydrated) return null;

  const onSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!/^\d{5}$/.test(zip.trim())) {
      setMessage("Enter a five-digit US ZIP code.");
      return;
    }
    try {
      const zone = zoneForZip(await loadTable(), zip);
      if (zone === null) {
        setMessage(`We couldn't find a zone for ${zip.trim()}. Pick your zone from the list instead.`);
        return;
      }
      setMessage(`${zip.trim()} is in Zone ${zone}.`);
      onZone(zone);
    } catch {
      tablePromise = null;
      setMessage("The ZIP list didn't load. Try again, or pick your zone from the list.");
    }
  };

  return (
    <form className="zip-zone" onSubmit={(e) => void onSubmit(e)}>
      <label className="zip-zone-label" htmlFor={id}>
        {label}
      </label>
      <div className="zip-zone-row">
        <input
          id={id}
          className="zip-zone-input"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={5}
          value={zip}
          onChange={(e) => setZip(e.target.value)}
        />
        <button type="submit" className="btn btn-secondary zip-zone-button">
          Find my zone
        </button>
      </div>
      <p className="zip-zone-message" role="status">
        {message}
      </p>
    </form>
  );
}
