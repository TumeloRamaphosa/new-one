"use strict";
// Optional same-origin integration probes. Never equate an HTTP response with an online agent.
(() => {
  const endpoint = "/api/fleet-status";
  let busy = false;
  let current = null;
  const labels = {responding: "Responding", unreachable: "Unreachable", auth_required: "Access required",
    invalid_config: "Invalid config", unconfigured: "Not configured", unverified: "Unverified"};
  function node(tag, value, cls) {
    const el = document.createElement(tag);
    if (value !== undefined) el.textContent = value;
    if (cls) el.className = cls;
    return el;
  }
  function draw(panel, data, failure) {
    const result = panel.querySelector(".fleet-live-results");
    result.replaceChildren();
    if (failure) {
      result.append(node("p", failure, "muted"));
      return;
    }
    if (!data) {
      result.append(node("p", "Checking configured private endpoints…", "muted"));
      return;
    }
    const count = data.services.filter(x => x.state === "responding").length;
    result.append(node("p", count + " of " + data.services.length + " integrations responded. " +
      "Observed " + new Date(data.observedAt).toLocaleString() + ". Endpoint checks only; not agent activity.", "muted"));
    const grid = node("div", undefined, "tool-grid");
    for (const r of data.services) {
      const tile = node("article", undefined, "tool");
      tile.append(node("b", r.label), node("span", labels[r.state] || "Unknown", "pill " +
        (r.state === "responding" ? "done" : r.state === "unreachable" ? "blocked" : "pending")),
        node("small", r.detail));
      if (Number.isFinite(r.latencyMs)) tile.append(node("small", r.latencyMs + " ms"));
      grid.append(tile);
    }
    result.append(grid);
  }
  async function refresh() {
    if (busy || !current || !current.isConnected) return;
    busy = true;
    const panel = current;
    panel.querySelector("button").disabled = true;
    try {
      const response = await fetch(endpoint, {cache: "no-store", credentials: "same-origin", redirect: "error",
        signal: AbortSignal.timeout(8000), headers: {"Accept": "application/json"}});
      if (!response.ok) throw Error("Unavailable");
      const data = await response.json();
      if (data.schema !== 1 || !Array.isArray(data.services) || data.services.length > 20 ||
          !Number.isFinite(Date.parse(data.observedAt))) throw Error("Invalid");
      if (panel.isConnected) draw(panel, data);
      if (current && current !== panel && current.isConnected) draw(current, data);
    } catch {
      if (panel.isConnected) draw(panel, null, "Integration gateway not reachable. No live result; use local snapshots or run the private fleet-status server.");
      if (current && current !== panel && current.isConnected) draw(current, null, "Integration gateway not reachable. No live result.");
    } finally {
      busy = false;
      panel.querySelector("button").disabled = false;
      if (current && current !== panel) current.querySelector("button").disabled = false;
    }
  }
  function mount() {
    const main = document.querySelector("#main");
    // Only insert in Fleet Health; other tabs retain their original layout.
    if (!main || !main.querySelector("#fleetImport") || main.querySelector("#fleet-live-panel")) return;
    const panel = node("section", undefined, "panel section");
    panel.id = "fleet-live-panel";
    const head = node("div", undefined, "panel-head");
    const title = node("div");
    title.append(node("h2", "Integration health"), node("small", "Private read-only gateway · no execution"));
    const button = node("button", "Refresh");
    button.addEventListener("click", refresh);
    head.append(title, button);
    panel.append(head, node("div", undefined, "section-content fleet-live-results"));
    const top = main.querySelector(".fh-top");
    if (top) top.after(panel); else main.prepend(panel);
    current = panel;
    // Never present cached data as fresh after navigating back.
    draw(panel, null);
    refresh();
  }
  function start() {
    const main = document.querySelector("#main");
    if (!main) return;
    new MutationObserver(mount).observe(main, {childList: true});
    mount();
    setInterval(() => { if (!document.hidden && current?.isConnected) refresh(); }, 30000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
