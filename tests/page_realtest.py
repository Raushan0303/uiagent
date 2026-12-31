"""The page /real-test in a real browser, against the real function. Needs playwright and Chrome.

    npx next build && npx next start -p 4712 &     the site
    python api/realtest.py 5328 &                  the function, from an environment with requirements.txt
    python tests/page_realtest.py http://127.0.0.1:4712 OUTPUT_FOLDER

On Vercel one server answers both, so with a third argument, `live`, nothing is redirected.
"""

import json
import re
import sys
import zipfile
from pathlib import Path

from playwright.sync_api import Error, sync_playwright

SITE, OUT = sys.argv[1], Path(sys.argv[2])
LIVE = sys.argv[3:] == ["live"]
FUNCTION = "http://127.0.0.1:5328/api/realtest"
SIZES = {"phone": (390, 844, True), "desktop": (1440, 900, False)}
WAYS = {
    "before": [],
    "intent": ["No, it did not"],
    "charged": ["Yes, it did"],
    "logged": [],
}


def to_function(route):
    try:
        route.fulfill(response=route.fetch(url=FUNCTION))
    except Error:  # the page went elsewhere while this was on its way
        pass


def press(page, name):
    page.wait_for_timeout(500)  # the page ignores a press right after its buttons changed
    page.get_by_role("button", name=name, exact=True).click()
    page.wait_for_function("!document.getElementById('bar').classList.contains('busy')")


def no_sideways(page):
    wide = page.evaluate("document.documentElement.scrollWidth - innerWidth")
    assert wide <= 0, f"the page scrolls sideways by {wide}px"


def bar_top(page):
    return page.evaluate("document.getElementById('one').getBoundingClientRect().top")


def visit(page, moment, shot):
    page.goto(f"{SITE}/real-test")
    page.wait_for_function("document.getElementById('commit').textContent.includes('commit')")
    page.wait_for_timeout(300)
    where = bar_top(page)
    if moment == "charged":
        shot("1-choose")
    page.locator(f"[value={moment}]").check()
    press(page, "Start it, then kill it")
    assert page.locator("#head").inner_text() == "It died."
    assert "Exit code -9" in page.locator("#why").inner_text()
    assert page.locator("#log .dead").count() == 1
    no_sideways(page)
    if moment == "charged":
        shot("2-died")
    press(page, "Start a new worker")
    for answer in WAYS[moment]:
        assert page.locator("#head").inner_text() == "Did the charge go through?"
        if moment == "charged":
            shot("3-asks")
        press(page, answer)
    assert page.locator("#head").inner_text() == "1 charge."
    assert page.locator("#ledger .charge").count() == 1
    if moment == "charged":
        shot("4-done")
    press(page, "Same crash, no log")
    twice = moment in ("charged", "logged")
    assert page.locator("#ledger2 .charge").count() == (2 if twice else 1)
    shot("5-no-log" if moment == "charged" else f"5-no-log-{moment}")
    assert bar_top(page) == where  # the buttons never moved
    no_sideways(page)
    page.wait_for_timeout(500)
    with page.expect_download() as download:
        page.get_by_role("button", name="Download it all").click()
    path = OUT / f"{moment}.zip"
    download.value.save_as(path)
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        names = {re.sub(r"^[^/]+/", "", name): name for name in z.namelist()}
        assert {"ledger.jsonl", "trace.json", "order.py", "README.txt", "workers.json"} <= set(names)
        log = z.read(next(n for n in z.namelist() if "/log/" in n)).decode()
        assert log.splitlines() == page.locator("#log li code").all_inner_texts()  # as shown, so as written
        assert json.loads(z.read(names["trace.json"]))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        for size, (width, height, touch) in SIZES.items():
            context = browser.new_context(viewport={"width": width, "height": height}, has_touch=touch, accept_downloads=True)
            page, problems = context.new_page(), []
            page.on("console", lambda m: problems.append(m.text) if m.type in ("error", "warning") else None)
            page.on("pageerror", lambda e: problems.append(str(e)))
            if not LIVE:
                page.route("**/api/realtest", to_function)

            def shot(name):
                page.wait_for_timeout(150)
                page.screenshot(path=OUT / f"{size}-{name}.png")
                page.screenshot(path=OUT / f"{size}-{name}-full.png", full_page=True)

            for moment in WAYS:
                visit(page, moment, shot)
            assert problems == [], problems

            # The server fails: the page says so, and the same button works again.
            page.goto(f"{SITE}/real-test")
            page.wait_for_function("document.getElementById('commit').textContent.includes('commit')")
            page.route("**/api/realtest", lambda route: route.abort())
            press(page, "Start it, then kill it")
            assert "did not answer" in page.locator("#wrong").inner_text()
            shot("6-server-away")
            page.unroute_all()
            if not LIVE:
                page.route("**/api/realtest", to_function)
            press(page, "Start it, then kill it")
            assert page.locator("#head").inner_text() == "It died."
            press(page, "Start over")
            assert page.locator("h1").is_visible()

            # The front page has the link, still loads, and the link works.
            problems.clear()
            page.goto(SITE)
            page.wait_for_timeout(2500)
            page.screenshot(path=OUT / f"{size}-front.png")
            no_sideways(page)
            page.get_by_role("link", name="Crash test").click()
            page.wait_for_url("**/real-test")
            page.wait_for_function("document.getElementById('commit').textContent.includes('commit')")
            assert problems == [], problems
            context.close()
            print(size, "ok")
        browser.close()


main()
