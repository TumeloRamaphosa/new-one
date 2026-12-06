#!/usr/bin/env python3
import asyncio, json
from pathlib import Path
from playwright.async_api import async_playwright

HTML = Path("/workspace/factory-command/index.html").resolve().as_uri()
OUT = Path("/workspace/factory-command/screenshots")
OUT.mkdir(exist_ok=True)

async def main():
    logs = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--allow-file-access-from-files"])
        page = await browser.new_page(viewport={"width": 1440, "height": 900},
                                      device_scale_factor=1)
        page.on("console", lambda m: logs.append({"type": m.type, "text": m.text}))
        page.on("pageerror", lambda e: logs.append({"type": "pageerror", "text": str(e)}))
        await page.goto(HTML, wait_until="networkidle", timeout=30000)
        await page.wait_for_timeout(1800)
        # 1440x900
        await page.screenshot(path=str(OUT / "factory-command-1440x900.png"), full_page=False)
        # full page (command view)
        await page.screenshot(path=str(OUT / "factory-command-full.png"), full_page=True)
        # brains tab
        await page.click('button[data-view="brains"]')
        await page.wait_for_timeout(1500)
        await page.screenshot(path=str(OUT / "factory-command-brains.png"), full_page=False)
        # back, open a company drawer? skip
        h = await page.evaluate("() => ({scroll: document.documentElement.scrollHeight, title: document.title, badge: !!document.querySelector('.badge-demo'), bays: document.querySelectorAll('.bay').length, agents: document.querySelectorAll('.agent').length, tools: document.querySelectorAll('.tool-tile').length})")
        await browser.close()
    (OUT / "console.json").write_text(json.dumps({"logs": logs, "metrics": h}, indent=2))
    print("metrics", h)
    errs = [l for l in logs if l["type"] in ("error", "pageerror")]
    warns = [l for l in logs if l["type"] == "warning"]
    print("console messages", len(logs), "errors", len(errs), "warnings", len(warns))
    for l in logs:
        if l["type"] in ("error", "pageerror", "warning"):
            print(" ", l["type"], l["text"][:300])
    for pth in sorted(OUT.glob("*.png")):
        print(pth.name, pth.stat().st_size)

asyncio.run(main())
