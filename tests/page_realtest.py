"""The page /real-test in a real browser, against the real function. Needs playwright and Chrome.

    npx next build && npx next start -p 4712 &     the site
    python api/realtest.py 5328 &                  the function, from an environment with requirements.txt
    python tests/page_realtest.py http://127.0.0.1:4712 OUTPUT_FOLDER

On Vercel one server answers both, so with a third argument, `live`, nothing is redirected.
"""

import json
import re
import sys
import traceback
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from playwright.sync_api import Error, sync_playwright

SITE, OUT = sys.argv[1], Path(sys.argv[2])
LIVE = sys.argv[3:] == ["live"]
FUNCTION = "http://127.0.0.1:5328/api/realtest"
SIZES = {"phone": (390, 844, True), "small": (360, 740, True), "desktop": (1440, 900, False)}
# the moment, what the person answers, charges with the log, charges and lamps without it
WAYS = [
    ("before", None, 1, 1, 2),
    ("intent", "no", 1, 1, 2),
    ("charged", "yes", 1, 2, 2),
    ("logged", None, 1, 2, 2),
    ("charged", "no", 2, 2, 2),  # a wrong answer: meshloop does what the person says
    ("intent", "yes", 0, 1, 2),
]


def to_function(route):
    try:
        route.fulfill(response=route.fetch(url=FUNCTION))
    except Error:  # the page went elsewhere while this was on its way
        pass


def no_sideways(page):
    wide = page.evaluate("document.documentElement.scrollWidth - innerWidth")
    assert wide <= 0, f"the page scrolls sideways by {wide}px"


def nothing_covered(page):
    """No button or sentence lies over another one, or over an edge."""
    bad = page.evaluate("""() => {
      const all = [...document.querySelectorAll('#stage button, #stage a, #tag, #say, #code, #honest')].filter((e) => e.offsetParent && e.textContent.trim() | e.offsetWidth);
      const r = all.map((e) => [e.id || e.dataset.moment || e.dataset.said || e.textContent.trim(), e.getBoundingClientRect()]).filter(([, b]) => b.width && b.height);
      const out = r.filter(([, b]) => b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1).map(([n]) => n + ' over the edge');
      r.forEach(([n, a], i) => r.slice(i + 1).forEach(([m, b]) => { if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) out.push(n + ' over ' + m); }));
      return out; }""")
    assert bad == [], bad


def open_page(page):
    page.goto(f"{SITE}/real-test")
    page.wait_for_function("window.realTest && realTest.mode && document.getElementById('commit').textContent.includes('commit')")


def hurry(page, until):
    """Play on at once to the end of what is known, again and again, until ``until`` is true."""
    page.wait_for_function("() => { realTest.t = realTest.end; return " + until + "; }", timeout=40000)


def to_choice(page):
    page.get_by_role("button", name="Try it yourself").click()
    assert page.locator("#say").inner_text() == "Where should it die?"
    assert page.locator("#where button").count() == 4


def visit(page, way, shot):
    moment, said, charges, without, lamps = way
    open_page(page)
    to_choice(page)
    page.wait_for_timeout(700)
    nothing_covered(page)
    if way == WAYS[2]:
        shot("choose")
    page.locator(f"[data-moment={moment}]").click()
    assert page.locator("#tag").inner_text() == "Live: your own run"
    page.wait_for_function("realTest.run && realTest.run.died")
    assert page.evaluate("[realTest.run.workers[0].signal, realTest.run.workers[0].exit_code]") == ["SIGKILL", -9]
    if said:
        hurry(page, "realTest.waits")
        page.wait_for_timeout(500)
        assert page.locator("#say").inner_text() == "Did the 42 dollars go through?"
        nothing_covered(page)
        shot(f"asks-{moment}-{said}")
        page.locator(f"[data-said={said}]").click()
    hurry(page, "!document.getElementById('main').hidden")
    page.wait_for_timeout(700)
    last = page.locator("#say").inner_text()
    assert last == ("The second charge was your answer." if charges == 2 else
                    f"With the log: {charges} charge. Without: 2." if without == 2 else "With the log: 1 lamp. Without: 2.")
    nothing_covered(page)
    no_sideways(page)
    shot(f"end-{moment}-{said}")

    # the picture shows what the ledger holds
    drawn = page.evaluate("(() => { const s = realScene.state(realTest.end); return [s.charges.length, s.lamps.length, s.charges.map((c) => c.pid)]; })()")
    truth = [json.loads(line) for line in page.evaluate("realTest.run.plain.ledger").splitlines()]
    assert drawn == [without, lamps, [line["pid"] for line in truth if line["what"] == "charge"]]

    page.get_by_role("button", name="See the real files").click()
    page.wait_for_timeout(200)
    assert page.locator("#files").is_visible()
    assert page.locator("#ledger .charge").count() == charges
    assert page.locator("#ledger2 .charge").count() == without
    assert page.locator("#log .dead").count() == 1
    assert page.evaluate("document.getElementById('files').scrollWidth <= document.getElementById('files').clientWidth")
    shot(f"files-{moment}-{said}")
    with page.expect_download() as download:
        page.get_by_role("button", name="Download them all").click()
    path = OUT / f"{shot.size}-{moment}-{said}.zip"
    download.value.save_as(path)
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        names = {re.sub(r"^[^/]+/", "", name): name for name in z.namelist()}
        assert {"ledger.jsonl", "trace.json", "order.py", "README.txt", "workers.json"} <= set(names)
        log = z.read(next(n for n in z.namelist() if "/log/" in n)).decode()
        assert log.splitlines() == page.locator("#log li code").all_inner_texts()  # as shown, so as written
        assert json.loads(z.read(names["trace.json"]))
    page.keyboard.press("Escape")
    assert not page.locator("#files").is_visible()
    page.get_by_role("button", name="Kill it again").click()
    assert page.locator("#where button").first.is_visible()


def recording(page, shot):
    """The recording plays by itself, says what it is, can be stopped, and ends at the visitor's turn."""
    open_page(page)
    assert "Recording of a real run" in page.locator("#tag").inner_text()
    page.wait_for_timeout(1500)
    assert page.evaluate("realTest.t") > .8
    page.locator("#pause").click()
    at = page.evaluate("realTest.t")
    page.wait_for_timeout(400)
    assert page.evaluate("realTest.t") == at
    for t in page.evaluate("[...realScene.events.filter((e) => e.say).map((e) => e.t + .9)]"):
        page.evaluate("(t) => { realTest.t = t; }", t)
        page.wait_for_timeout(330)
        nothing_covered(page)
    page.locator("#pause").click()
    page.evaluate("realTest.t = realTest.end - .5")
    page.wait_for_function("realTest.mode === 'pick'")


def server_away(page, shot):
    """The server fails: the page says so, and the same button works again. Also half way."""
    open_page(page)
    to_choice(page)
    page.route("**/api/realtest", lambda route: route.abort())
    page.locator("[data-moment=logged]").click()
    page.wait_for_function("!document.getElementById('wrong').hidden")
    assert "did not answer" in page.locator("#wrong").inner_text()
    assert page.locator("#where button").first.is_visible()
    shot("server-away")
    page.unroute_all()
    if not LIVE:
        page.route("**/api/realtest", to_function)
    page.locator("[data-moment=charged]").click()
    assert page.locator("#wrong").is_hidden()
    hurry(page, "realTest.waits")
    page.wait_for_function("performance.now() > 0")
    page.route("**/api/realtest", lambda route: route.abort())
    page.locator("[data-said=yes]").click()
    page.wait_for_function("!document.getElementById('wrong').hidden")
    page.unroute_all()
    if not LIVE:
        page.route("**/api/realtest", to_function)
    page.get_by_role("button", name="Try again").click()
    page.wait_for_function("realTest.run.workers.length === 3")


def keyboard(page, shot):
    """Everything can be reached and pressed without a mouse."""
    open_page(page)
    names = []
    for _ in range(6):
        page.keyboard.press("Tab")
        names.append(page.evaluate("document.activeElement.id || document.activeElement.getAttribute('aria-label')"))
    assert {"open", "pause", "main"} <= set(names), names
    page.locator("#main").focus()
    page.keyboard.press("Enter")
    page.locator("[data-moment=charged]").focus()
    page.keyboard.press("Enter")
    page.wait_for_function("realTest.run && realTest.run.died")
    hurry(page, "realTest.waits")
    page.keyboard.press("Tab")
    assert page.evaluate("document.activeElement.dataset.said") == "yes"
    page.keyboard.press("Enter")
    page.wait_for_function("realTest.run.workers.length === 3")


def front(page, shot):
    """The front page has the link, still loads, and the link works."""
    page.goto(SITE)
    page.wait_for_timeout(2500)
    no_sideways(page)
    page.get_by_role("link", name="Crash test").click()
    page.wait_for_url("**/real-test")
    page.wait_for_function("window.realTest && realTest.mode === 'play'")


def one(job):
    size, name, do, still = job
    width, height, touch = SIZES[size]
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        context = browser.new_context(viewport={"width": width, "height": height}, has_touch=touch, accept_downloads=True, reduced_motion="reduce" if still else "no-preference")
        page, problems = context.new_page(), []
        away = do is server_away  # a refused request is an error in the console, and here it is wanted
        page.on("console", lambda m: problems.append(m.text) if m.type in ("error", "warning") and not away else None)
        page.on("pageerror", lambda e: problems.append(str(e)))
        if not LIVE:
            page.route("**/api/realtest", to_function)

        def shot(what):
            page.screenshot(path=OUT / f"{size}-{what}.png")

        shot.size = size
        try:
            do(page, shot)
            assert problems == [], problems
            said = "ok"
        except Exception as error:
            page.screenshot(path=OUT / f"FAILED-{size}-{name}.png")
            said = f"FAILED: line {[f.lineno for f in traceback.extract_tb(error.__traceback__) if f.filename == __file__][1:]}: {type(error).__name__} {str(error)[:500]}"
        browser.close()
    print(f"{size} {name}: {said}", flush=True)
    return said == "ok"


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = [(size, f"{way[0]} {way[1] or ''}", lambda page, shot, way=way: visit(page, way, shot), False) for size in ("phone", "desktop") for way in WAYS]
    jobs += [("small", "charged yes", lambda page, shot: visit(page, WAYS[2], shot), False)]
    jobs += [(size, do.__name__, do, False) for size in SIZES for do in (recording, front)]
    jobs += [("desktop", "server_away", server_away, False), ("desktop", "keyboard", keyboard, False)]
    jobs += [("phone", "without movement", lambda page, shot: visit(page, WAYS[2], shot), True)]
    with ThreadPoolExecutor(4) as pool:
        good = list(pool.map(one, jobs))
    print(f"{sum(good)} of {len(good)} ok")
    sys.exit(not all(good))


main()
