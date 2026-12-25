// The passive tree's screen (src/progression/tree.ts): the "Vitruvian mech", each region a limb of the outline with its
// nodes on it, the core in the chest. Click a lit node next to one you own to buy it with banked survey; hover for what
// it does. Buying works only where `spendBlocked` says (the game: aboard the convoy, never out on the sand). T opens and
// closes it (the glue binds the key). DOM and SVG only; the rules are the tree's.
import { CORE_ID, REGION_LABEL, TREE_BY_ID, TREE_NODES, modText, type PassiveTree, type Region, type TreeValues, type Wallet } from "../progression/tree";

export interface TreeScreenOptions {
  tree: PassiveTree;
  tuning: TreeValues;
  wallet: Wallet;
  /** Banked scrap (a respec costs some). */
  bank: { scrap: number };
  /** Why spending is off now (out on the sand), or null when it's allowed. */
  spendBlocked: () => string | null;
  /** Survey earned this run and not yet banked (shown, not spendable). */
  pending?: () => number;
  /** A node was bought or the tree taken back: re-apply and save. */
  onChange: () => void;
}

const COLOUR: Record<Region, string> = {
  core: "#e8e2d0", scout: "#7fd3ff", drones: "#b7e07a", energy: "#c59bff", hose: "#ffb35a", armour: "#d9d2c0", mobility: "#ff8a7a", bridge: "#9aa8a4",
};
const NS = "http://www.w3.org/2000/svg";
const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
};

export function treeScreen(o: TreeScreenOptions) {
  const root = document.createElement("div");
  Object.assign(root.style, {
    position: "fixed", inset: "0", zIndex: "40", display: "none", alignItems: "center", justifyContent: "center",
    background: "rgba(6, 8, 8, 0.72)", font: "500 13px/1.4 system-ui, 'Segoe UI', sans-serif", color: "#dfeae4",
  } as CSSStyleDeclaration);
  root.className = "tree-screen";
  const card = document.createElement("div");
  Object.assign(card.style, { background: "rgba(16, 20, 20, 0.96)", border: "1px solid #4a5a56", borderRadius: "10px", padding: "12px 14px", width: "min(620px, 96vw)", maxHeight: "96vh", display: "flex", flexDirection: "column", gap: "6px" } as CSSStyleDeclaration);
  root.appendChild(card);
  const head = document.createElement("div");
  head.style.display = "flex"; head.style.alignItems = "center"; head.style.gap = "10px";
  const title = document.createElement("div");
  title.style.flex = "1";
  const respec = document.createElement("button"), close = document.createElement("button");
  for (const b of [respec, close]) Object.assign(b.style, { background: "#26302e", color: "#dfeae4", border: "1px solid #4a5a56", borderRadius: "5px", padding: "3px 9px", cursor: "pointer", font: "inherit" } as CSSStyleDeclaration);
  close.textContent = "Close (T)";
  head.append(title, respec, close);
  const svg = el("svg", { viewBox: "-8 -14 116 154" });
  Object.assign((svg as unknown as HTMLElement).style, { width: "100%", maxHeight: "74vh", userSelect: "none" });
  const tip = document.createElement("div");
  Object.assign(tip.style, { minHeight: "56px", color: "#c8d6d0" } as CSSStyleDeclaration);
  card.append(head, svg, tip);
  document.body.appendChild(root);

  // The outline: a limb along each region's path, the head round the scout keystone, a foot under the legs.
  const outline = el("g", { opacity: 0.22 });
  svg.appendChild(outline);
  const core = TREE_BY_ID[CORE_ID];
  outline.appendChild(el("rect", { x: core.x - 16, y: core.y - 22, width: 32, height: 40, rx: 5, fill: "#5d6c66" }));
  for (const r of ["scout", "drones", "energy", "hose", "armour", "mobility"] as Region[]) {
    const pts = [core, ...TREE_NODES.filter((n) => n.region === r)].map((n) => `${n.x.toFixed(1)},${n.y.toFixed(1)}`).join(" ");
    outline.appendChild(el("polyline", { points: pts, fill: "none", stroke: "#5d6c66", "stroke-width": r === "scout" ? 7 : 9, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  }
  const top = TREE_BY_ID["scoutK"], foot = TREE_BY_ID["mobilityK"];
  outline.appendChild(el("rect", { x: top.x - 10, y: top.y - 8, width: 20, height: 14, rx: 4, fill: "#5d6c66" }));
  outline.appendChild(el("rect", { x: foot.x - 14, y: foot.y + 2, width: 28, height: 6, rx: 2, fill: "#5d6c66" }));
  // Region names by their keystones.
  for (const n of TREE_NODES) if (n.keystone) {
    const t = el("text", { x: n.x, y: n.y + (n.y < 58 ? -7 : 11), "text-anchor": "middle", "font-size": 3.6, fill: COLOUR[n.region], opacity: 0.85 });
    t.textContent = n.name;
    svg.appendChild(t);
  }
  const linkLayer = el("g", {}), nodeLayer = el("g", {});
  svg.append(linkLayer, nodeLayer);
  const linkEls: { a: string; b: string; e: SVGLineElement }[] = [];
  for (const n of TREE_NODES) for (const l of n.links) if (n.id < l) {
    const m = TREE_BY_ID[l];
    const e = el("line", { x1: n.x, y1: n.y, x2: m.x, y2: m.y, "stroke-width": 0.8 });
    linkLayer.appendChild(e);
    linkEls.push({ a: n.id, b: l, e });
  }
  const nodeEls = new Map<string, SVGCircleElement>();
  let hover: string | null = null;
  for (const n of TREE_NODES) {
    const c = el("circle", { cx: n.x, cy: n.y, r: n.keystone ? 3.6 : n.id === CORE_ID ? 4 : 2.4, "stroke-width": 0.7 });
    c.style.cursor = "pointer";
    c.addEventListener("pointerenter", () => { hover = n.id; render(); });
    c.addEventListener("pointerleave", () => { if (hover === n.id) { hover = null; render(); } });
    c.addEventListener("click", () => { if (!o.spendBlocked() && o.tree.buy(o.tuning, n.id, o.wallet)) o.onChange(); hover = n.id; render(); });
    nodeLayer.appendChild(c);
    nodeEls.set(n.id, c);
  }
  respec.addEventListener("click", () => { if (!o.spendBlocked() && o.tree.respec(o.tuning, o.wallet, o.bank)) o.onChange(); render(); });
  close.addEventListener("click", () => api.close());

  function render() {
    const t = o.tree, v = o.tuning, price = t.price(v), off = o.spendBlocked();
    const pend = Math.floor(o.pending?.() ?? 0);
    title.innerHTML = `<b>Passive tree</b> · survey <b>${Math.floor(o.wallet.survey)}</b>${pend ? ` <span style="color:#ffcf7a">(+${pend} at risk)</span>` : ""} · next node ${price} · ${t.count} owned`;
    respec.textContent = `Respec (${t.respecPrice(v)} scrap)`;
    respec.disabled = !!off || !t.count || o.bank.scrap < t.respecPrice(v);
    respec.style.opacity = respec.disabled ? "0.45" : "1";
    for (const { a, b, e } of linkEls) {
      const both = t.has(a) && t.has(b), one = t.has(a) || t.has(b);
      e.setAttribute("stroke", both ? "#e8e2d0" : one ? "#7d8a86" : "#39423f");
    }
    for (const n of TREE_NODES) {
      const c = nodeEls.get(n.id)!, own = t.has(n.id), can = t.reachable(n.id), col = COLOUR[n.region];
      c.setAttribute("fill", own ? col : "#141a19");
      c.setAttribute("stroke", own || can ? col : "#3b4643");
      c.setAttribute("opacity", own || can ? "1" : "0.6");
      c.setAttribute("stroke-width", n.id === hover ? "1.4" : can && !off && o.wallet.survey >= price ? "1" : "0.6");
    }
    const n = hover ? TREE_BY_ID[hover] : null;
    if (!n) { tip.innerHTML = off ? `<span style="color:#ffb09a">${off}</span>` : "Hover a node for what it does; click a lit one next to what you own to buy it."; return; }
    const why = t.has(n.id) ? "owned" : off ?? t.whyNot(v, n.id, o.wallet) ?? `click to buy for ${price} survey`;
    tip.innerHTML = `<b style="color:${COLOUR[n.region]}">${n.keystone ? "Keystone: " : ""}${n.name}</b> · ${REGION_LABEL[n.region]}<br>` +
      (n.mods.length ? n.mods.map((m) => modText(v, m)).join(", ") : "Where every path starts") + `<br><span style="color:#9fb0aa">${why}</span>`;
  }

  const api = {
    root,
    get isOpen() { return root.style.display !== "none"; },
    open() { root.style.display = "flex"; render(); },
    close() { root.style.display = "none"; },
    toggle() { if (api.isOpen) api.close(); else api.open(); },
    refresh() { if (api.isOpen) render(); },
  };
  return api;
}
