/**
 * "What grows where you are?" — the zone finder's front door on the
 * homepage. A plain GET form to /crop?zone=N, so it works before
 * hydration; a ZIP fills in the zone menu once hydrated.
 */
import { useState } from "react";
import { ZONES, parseZone } from "../../lib/zones";
import { ZipToZone } from "./ZipToZone";

export function ZoneStart() {
  const [zone, setZone] = useState("");
  return (
    <section aria-labelledby="home-zone-title" className="card home-zone">
      <div className="home-zone-text">
        <h2 id="home-zone-title">What grows where you are?</h2>
        <p>Pick your USDA zone to see which crops live through your winter, and which you sow again each year.</p>
      </div>
      <div>
        <form action="/crop" method="get">
          <label htmlFor="home-zone" className="crop-finder-label">
            Your USDA zone
          </label>
          <div className="zip-zone-row">
            <select id="home-zone" name="zone" className="crop-finder-select" required value={zone} onChange={(e) => setZone(e.target.value)}>
              <option value="">Pick a zone</option>
              {ZONES.map((z) => (
                <option key={z} value={z}>
                  Zone {z}
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary zip-zone-button">
              Show my crops
            </button>
          </div>
        </form>
        <ZipToZone onZone={(z) => setZone(String(parseZone(z) ?? ""))} />
      </div>
    </section>
  );
}
