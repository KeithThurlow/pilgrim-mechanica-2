// The expedition HUD (DOM): bottom left, the radar scope with a column beside it: where you are in the loop (aboard,
// out m:ss), "Home m:ss" (the predicted return time) and "Fuel m:ss" with a bar (amber, then red, when fuel isn't
// comfortably above the way home), the at-risk list in amber while out (a lock once banked), the convoy's scrap, and
// the recall prompt with its hold bar. Top centre: the salvage prompt and the big notes (banked, recovered, lost).
// A full-screen fade for the recovery. Top centre, above the prompts, the threat gauge (Keith 2026-11-16: "top and
// middle of the screen to really show the player what's going on"): the run's threat level,
// a bar for the way to the next level, whether it is rising, slowed (heading home), holding or falling (in convoy
// range), and how far convoy range is; it flashes when the level goes up.
import type { Expedition } from "./expedition";
import { clock } from "./returnPoint";

export const LOCK = `<svg width="12" height="13" viewBox="0 0 12 13" style="vertical-align:-1px"><rect x="1" y="5.5" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M3.3 5.5V4a2.7 2.7 0 0 1 5.4 0v1.5" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>`;
const SEEK = "#9fd8ff";
const COL = { ok: "#cfe9df", amber: "#ffb347", red: "#ff6a4a", dim: "#9a958c" };

/** The threat gauge's frame (loop.ts threatHud). */
export interface ThreatHud {
  /** The threat as an item level, unrounded. */
  level: number;
  /** Where it is within its level (0..1). */
  share: number;
  /** Metres of depth. */
  m: number;
  trend: "rising" | "slowed" | "holding" | "falling";
  /** Change, m/s. */
  rate: number;
  /** Metres to convoy range (where it starts falling); 0 in range. */
  toRange: number;
}

export interface HudFrame {
  exp: Expedition;
  /** Fuel in play (fuelOn); off, the HUD shows the way home without it. */
  fuelOn?: boolean;
  fuelLeft: number;
  fuelShare: number;
  /** Home estimate (s), Infinity if unreachable; null aboard. */
  eta: number | null;
  /** Sprinting home instead: the estimate and the fuel it would burn (s of walking); null when not out or unreachable. */
  sprint?: { eta: number; fuel: number } | null;
  warn: 0 | 1 | 2;
  /** The salvage prompt (or ""). */
  prompt: string;
  /** Show the recall hint (out, alive). */
  canRecall: boolean;
  bankShow: number;
  /** Distance from the road and its ring, while out. */
  depth?: { m: number; live: number; ring: string } | null;
  /** The run's threat level (runThreat.ts): its item level, metres of depth, and whether it is rising or falling. */
  threat?: ThreatHud | null;
  /** The nearest extraction pad: distance, what calling it costs and who pays, and the call's state. */
  pad?: { dist: number; quote: { fee: number; wait: number; ok: boolean; reason: string }; state: string; remaining: number; text: string } | null;
  /** Salvage heat and its thresholds (the meter shows while it's above zero). */
  heat?: { v: number; max: number; pack: number; raid: number };
  /** The active seeker and what it points at (or ""). */
  seek?: string;
}

export class ExpeditionHud {
  readonly root = document.createElement("div");
  private col = document.createElement("div");
  private gauge = document.createElement("div");
  private gaugeLevel = 0;
  private gaugeFlash = 0;
  private info = document.createElement("div");
  /** Where the loot panel goes (it draws itself). */
  readonly lootSlot = document.createElement("div");
  /** Where the contract panel goes (src/quests/questHud.ts draws itself into it). */
  readonly questSlot = document.createElement("div");
  /** Where the survey line goes (the passive tree's currency; labs/convoy/progress.ts writes it). */
  readonly surveySlot = document.createElement("div");
  private top = document.createElement("div");
  private promptEl = document.createElement("div");
  private noteEl = document.createElement("div");
  private fadeEl = document.createElement("div");
  private fadeText = document.createElement("div");
  private notes: { el: HTMLElement; text: string; t: number }[] = [];
  private lastEnd: unknown = null;
  private time = 0;

  constructor(radar: HTMLCanvasElement) {
    this.root.className = "exp-hud"; // lab.css moves it clear of the touch pad on phones
    Object.assign(this.root.style, {
      position: "fixed", left: "10px", bottom: "34px", display: "flex", alignItems: "flex-end", gap: "10px",
      pointerEvents: "none", zIndex: "4", font: "600 13px/1.35 system-ui, 'Segoe UI', sans-serif", color: COL.ok,
      textShadow: "0 1px 3px #000d",
    } as CSSStyleDeclaration);
    Object.assign(this.col.style, {
      background: "rgba(10, 14, 14, 0.62)", padding: "8px 10px", borderRadius: "6px", minWidth: "190px", fontVariantNumeric: "tabular-nums",
    } as CSSStyleDeclaration);
    // The column: the loop's lines, then the loot panel (src/expedition/lootHud.ts: at risk, the count-in, the bank).
    this.col.className = "exp-card"; // phones: hidden unless the touch menu's Info is on (lab.css)
    this.col.append(this.questSlot, this.info, this.surveySlot, this.lootSlot);
    this.root.append(radar, this.col);
    document.body.appendChild(this.root);

    Object.assign(this.top.style, {
      position: "fixed", top: "12px", left: "50%", transform: "translateX(-50%)", textAlign: "center", pointerEvents: "none",
      font: "600 15px/1.3 system-ui, 'Segoe UI', sans-serif", color: "#f3e6cc", textShadow: "0 1px 3px #000c", zIndex: "5",
    } as CSSStyleDeclaration);
    Object.assign(this.noteEl.style, { font: "700 22px/1.25 system-ui, 'Segoe UI', sans-serif", marginTop: "4px" });
    // The threat gauge heads the top centre stack, the salvage prompt and notes under it (phones: lab.css).
    Object.assign(this.gauge.style, {
      background: "rgba(10, 14, 14, 0.74)", padding: "7px 12px 8px", borderRadius: "7px", width: "300px", maxWidth: "calc(100vw - 24px)",
      boxSizing: "border-box", margin: "0 auto 6px", display: "none", textAlign: "left", fontVariantNumeric: "tabular-nums",
      transition: "box-shadow 0.25s",
    } as CSSStyleDeclaration);
    this.gauge.className = "exp-threat";
    this.top.className = "exp-top";
    this.top.append(this.gauge, this.promptEl, this.noteEl);
    document.body.appendChild(this.top);

    Object.assign(this.fadeEl.style, {
      position: "fixed", inset: "0", background: "#000", opacity: "0", pointerEvents: "none", zIndex: "8",
      display: "flex", alignItems: "center", justifyContent: "center",
    } as CSSStyleDeclaration);
    Object.assign(this.fadeText.style, { font: "600 18px system-ui, sans-serif", letterSpacing: "0.12em", color: "#cfe9df", textTransform: "uppercase" });
    this.fadeEl.append(this.fadeText);
    document.body.appendChild(this.fadeEl);
  }

  /** The threat gauge (see the header). */
  private drawGauge(dt: number, t: ThreatHud | null) {
    const g = this.gauge;
    if (!t) { if (g.style.display !== "none") g.style.display = "none"; this.gaugeLevel = 0; return; }
    g.style.display = "block";
    const lv = Math.max(1, Math.floor(t.level + 1e-6));
    if (this.gaugeLevel && lv > this.gaugeLevel) this.gaugeFlash = 1.4;
    this.gaugeLevel = lv;
    this.gaugeFlash = Math.max(0, this.gaugeFlash - dt);
    const falling = t.trend === "falling";
    const col = falling ? "#7fe0a8" : t.m >= 1500 ? COL.red : t.m >= 600 ? "#ff9a3c" : COL.amber;
    const surging = t.trend === "rising" && t.rate > 3;
    const trend = falling ? "▼ FALLING" : surging ? "▲▲ SURGING" : t.trend === "rising" ? "▲ RISING" : t.trend === "slowed" ? "△ SLOWED" : "■ HOLDING";
    const trendCol = falling ? "#7fe0a8" : t.trend === "slowed" || t.trend === "holding" ? COL.dim : col;
    // The rising arrows pulse with the pace; the slowed one stays still.
    const pulse = t.trend === "rising" ? 0.65 + 0.35 * Math.abs(Math.sin(this.time * (surging ? 9 : 4))) : 1;
    const range = t.toRange >= 1000 ? `${(t.toRange / 1000).toFixed(1)} km` : `${Math.round(t.toRange)} m`;
    const sub = falling ? "in convoy range: cooling off"
      : t.trend === "slowed" ? `heading home · convoy range ${range}`
      : surging ? `deeper than ever · convoy range ${range}`
      : `falls only in convoy range · ${range}`;
    const fl = this.gaugeFlash, k = Math.round(Math.max(0, Math.min(1, t.share)) * 100);
    g.style.boxShadow = fl > 0 ? `0 0 ${Math.round(24 * Math.min(1, fl))}px ${col}, inset 0 0 0 1px ${col}` : `inset 0 -2px 0 ${col}55`;
    g.innerHTML = `<div style="display:flex;align-items:baseline;gap:9px">`
      + `<span class="exp-threat-k" style="font-size:12px;letter-spacing:0.14em;color:${COL.dim}">THREAT</span>`
      + `<span class="exp-threat-n" style="font:800 ${fl > 0 ? 34 : 28}px/1 system-ui, 'Segoe UI', sans-serif;color:${col}">${lv}</span>`
      + `<span class="exp-threat-t" style="margin-left:auto;font-size:13px;letter-spacing:0.08em;color:${trendCol};opacity:${pulse.toFixed(2)}">${trend}</span></div>`
      + `<div style="height:7px;background:#ffffff1c;border-radius:4px;margin:5px 0 4px"><div style="height:100%;width:${k}%;background:${col};border-radius:4px"></div></div>`
      + `<div class="exp-threat-s" style="font-size:11px;color:${COL.dim}">${sub}</div>`;
  }

  /**
   * A big note top centre for a few seconds (a raid coming). Newest on top, at most three: a repair kit picked up no
   * longer wipes the raid warning under it. The same text again only refreshes it.
   */
  note(text: string, color: string, secs = 4) {
    const old = this.notes.findIndex((n) => n.text === text);
    if (old >= 0) this.notes.splice(old, 1)[0].el.remove();
    const el = document.createElement("div");
    el.textContent = text;
    el.style.color = color;
    this.noteEl.prepend(el);
    this.notes.unshift({ el, text, t: secs });
    while (this.notes.length > 3) this.notes.pop()!.el.remove();
    this.notes.forEach((n, i) => { n.el.style.fontSize = i ? "16px" : ""; });
  }

  update(dt: number, f: HudFrame) {
    this.time += dt;
    const e = f.exp;
    const warnCol = f.warn === 2 ? COL.red : f.warn === 1 ? COL.amber : COL.ok;
    const blink = f.warn === 2 && Math.sin(this.time * 10) < 0 ? 0.78 : 1;
    // The column's edge takes the warning colour too, so a glance at the corner says it.
    this.col.style.boxShadow = f.warn && e.state === "out" ? `inset 3px 0 0 ${warnCol}` : "none";
    this.col.style.background = f.warn === 2 && e.state === "out" ? "rgba(48, 10, 6, 0.72)" : "rgba(10, 14, 14, 0.62)";
    const lines: string[] = [];
    const fuelOn = f.fuelOn !== false;
    const state = e.state === "out" ? `OUT ${clock(e.outFor)}` : e.state === "aboard" ? "ABOARD" : e.state === "lost" ? "MECH DESTROYED" : "RECOVERY";
    lines.push(`<div style="letter-spacing:0.08em;color:${e.state === "out" ? COL.amber : COL.ok}">${state}</div>`);
    if (e.state === "out") {
      const home = f.eta === null ? "--:--" : clock(f.eta);
      lines.push(`<div style="font-size:17px;color:${warnCol};opacity:${blink}">Home ${home}${fuelOn ? ` · Fuel ${clock(f.fuelLeft)}` : ""}</div>`);
      // The warnings stay on the walk; the sprint is the faster, thirstier way back.
      if (f.sprint && !fuelOn) lines.push(`<div style="font-size:11px;color:${COL.dim}">sprint home ${clock(f.sprint.eta)}</div>`);
      else if (f.sprint) lines.push(`<div style="font-size:11px;color:${f.sprint.fuel > f.fuelLeft ? COL.red : COL.dim}">sprint home ${clock(f.sprint.eta)}, burns ${clock(f.sprint.fuel)}</div>`);
      if (f.warn === 2) lines.push(`<div style="color:${COL.red};font-size:11px;letter-spacing:0.08em">HEAD BACK NOW</div>`);
      else if (f.warn === 1) lines.push(`<div style="color:${COL.amber};font-size:11px;letter-spacing:0.08em">FUEL GETTING SHORT</div>`);
    } else if (fuelOn) lines.push(`<div style="font-size:17px;color:${COL.dim}">Fuel ${clock(f.fuelLeft)}</div>`);
    const w = Math.round(Math.max(0, Math.min(1, f.fuelShare)) * 100);
    if (fuelOn) lines.push(`<div style="height:5px;background:#ffffff1c;border-radius:3px;margin:3px 0 6px"><div style="height:100%;width:${w}%;background:${e.state === "out" ? warnCol : COL.ok};border-radius:3px"></div></div>`);
    if (f.depth) lines.push(`<div style="font-size:11px;color:${COL.dim}">${f.depth.ring.toUpperCase()} · ${Math.round(f.depth.m)} m from the road${Math.abs(f.depth.live - f.depth.m) > 20 ? ` · ${Math.round(f.depth.live)} m live` : ""}</div>`);
    // Pickups not bought yet: the pad only matters as a thing to walk up to and wonder about.
    if (f.pad && !(f.pad.state === "idle" && f.pad.quote.reason === "locked" && f.pad.dist > 150)) {
      const p = f.pad, col = p.state !== "idle" ? "#8fd0ff" : p.quote.reason === "locked" ? COL.dim : p.quote.ok ? COL.ok : COL.red;
      const head = p.state === "waiting" ? `PICKUP IN ${clock(p.remaining)}` : p.state === "hovering" ? `PICKUP HERE · LEAVES IN ${clock(p.remaining)}` : p.state === "lifting" ? "LIFTING" : `PAD ${p.dist >= 1000 ? (p.dist / 1000).toFixed(1) + " km" : Math.round(p.dist) + " m"}`;
      lines.push(`<div style="font-size:12px;color:${col};margin-top:4px"><span style="letter-spacing:0.08em">${head}</span>`
        + (p.state === "idle" ? ` · ${p.quote.reason === "locked" ? "pickups not bought" : `${p.quote.fee} scrap · wait ${clock(p.quote.wait)}`}` : "")
        + (p.state === "idle" && p.quote.reason !== "locked" ? `<div style="font-size:10px;color:${COL.dim}">${p.text}${p.quote.ok ? "" : " · NOT ENOUGH"}</div>` : "") + `</div>`);
    }
    if (f.heat && f.heat.v > 0.005 && e.state === "out") {
      const h = f.heat, k = Math.min(1, h.v / h.max) * 100, col = h.v >= h.raid ? COL.red : h.v >= h.pack ? "#ff9a3c" : COL.amber;
      const mk = (t: number) => `<div style="position:absolute;left:${Math.min(100, (t / h.max) * 100)}%;top:-2px;bottom:-2px;width:1px;background:#ffffff66"></div>`;
      lines.push(`<div style="font-size:11px;color:${col};margin-top:4px;letter-spacing:0.08em">${h.v >= h.raid ? "RAID INBOUND" : h.v >= h.pack ? "PACK DRAWN IN" : "NOISE"}</div>`
        + `<div style="position:relative;height:5px;background:#ffffff1c;border-radius:3px;margin-top:2px"><div style="height:100%;width:${k}%;background:${col};border-radius:3px"></div>${mk(h.pack)}${mk(h.raid)}</div>`);
    }
    if (f.seek) lines.push(`<div style="color:${SEEK};margin-top:4px">◇ ${f.seek}</div>`);
    if (f.canRecall) {
      const k = Math.round(e.recall * 100);
      lines.push(`<div style="color:${COL.dim};font-weight:500;margin-top:4px">Hold X: call recovery (loot lost)</div>`);
      if (k > 0) lines.push(`<div style="height:4px;background:#ffffff1c;border-radius:2px;margin-top:2px"><div style="height:100%;width:${k}%;background:${COL.red};border-radius:2px"></div></div>`);
    }
    this.info.innerHTML = lines.join("");
    this.drawGauge(dt, f.threat ?? null);

    // Top: the salvage prompt, and a note when a run ends.
    this.promptEl.textContent = f.prompt;
    if (e.last && e.last !== this.lastEnd) {
      this.lastEnd = e.last;
      const r = e.last, what = `${r.scrap} scrap${r.items ? ` and ${r.items} item${r.items > 1 ? "s" : ""}` : ""}`;
      const text = r.reason === "banked" ? `Banked ${what}` : r.reason === "extracted" ? `Extracted: banked ${what}` : r.reason === "destroyed" ? `Mech destroyed: ${what} lost` : r.reason === "pilot" ? `Pilot killed: ${what} lost`
        : r.reason === "fuel" ? `Out of fuel: recovered, ${what} lost` : `Recovered: ${what} lost`;
      const home = r.reason === "banked" || r.reason === "extracted", empty = !r.scrap && !r.items;
      this.note(`${home && empty ? "Back aboard, empty-handed" : text} · ${clock(r.duration)} out`, home ? "#bdf0c8" : "#ffb09a", 4);
      this.fadeText.textContent = r.reason === "extracted" ? "Extraction · flying home" : r.reason === "destroyed" ? "Mech lost · recovering the pilot" : r.reason === "pilot" ? "Pilot killed · the convoy recovers the mech" : r.reason === "fuel" ? "Out of fuel · recovery" : "Recovery";
    }
    for (const n of this.notes) { n.t -= dt; n.el.style.opacity = String(Math.max(0, Math.min(1, n.t))); }
    this.notes = this.notes.filter((n) => n.t > 0 || (n.el.remove(), false));
    this.fadeEl.style.opacity = String(e.fade);
  }
}
