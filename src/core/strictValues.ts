// ?strict: a tuning value that is read but that nobody set is an error in the console (npm run smoke turns it on). Labs
// spread the defaults of the systems they use into one object; leave one system's out and its values read as undefined,
// the sums turn NaN, and the game carries on with a rival whose sword has no damage (the fortress lab, found 2026-12-22)
// instead of failing. Off, the object is returned as it is: no cost.
// A value that is meant to be missing goes in OPTIONAL.
const on = typeof location !== "undefined" && new URLSearchParams(location.search).has("strict");

/** Read with a fallback on purpose: `v.x ?? something`. */
const OPTIONAL = new Set<string>([
  "biomeSize", // no biomes in this lab (src/world/terrain.ts)
]);

export function strictValues<T extends object>(v: T, who: string): T {
  if (!on) return v;
  const told = new Set<string>();
  return new Proxy(v, {
    get(t, k, r) {
      const x = Reflect.get(t, k, r);
      if (x === undefined && typeof k === "string" && !OPTIONAL.has(k) && !told.has(k)) {
        told.add(k);
        console.error(`value never set: ${k} (${who})${(new Error().stack ?? "").split("\n").slice(2, 4).map((l) => l.trim().replace(/\(?https?:\/\/[^/]+/, "(")).join(" < ")}`);
      }
      return x;
    },
  });
}
