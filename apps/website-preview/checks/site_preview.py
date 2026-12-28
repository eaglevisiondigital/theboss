"""Browser checks use a local production build. Only serve loopback requests."""
from contextlib import contextmanager
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect

base = "http://127.0.0.1:" + str(int(os.environ.get("WEB_PORT", "3655")))
out = Path(os.environ.get("OUT", "."))
status = 'BOSS is not live and is not processing funds.'


@contextmanager
def browser(width=1440, height=950):
    with sync_playwright() as pw:
        session = pw.chromium.launch(executable_path=os.getenv("CHROME", "/usr/bin/chromium"))
        try:
            page = session.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
            page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base + "/") else r.abort())
            page.set_default_timeout(10000)
            yield page
        finally:
            session.close()


def verify(page, path):
    page.wait_for_url(base + path)
    page.wait_for_load_state("networkidle")
    expect(page.get_by_role('note', name='Preview status')).to_contain_text(status)
    expect(page.locator('footer nav[aria-label="Footer navigation"]')).to_be_visible()
    expect(page.locator('footer a[href="/terms"]')).to_be_visible()
    expect(page.locator('footer a[href="/privacy"]')).to_be_visible()
    assert page.locator('header img[alt="Boss Plus"]').first.evaluate(
        'img => img.naturalWidth > 0 && img.getAttribute("src") === "/brand/boss-plus-approved.png"')
    print('PASS local preview status, logo, navigation and shared footer', page.url)


def capture(page, name, element=None):
    if element:
        element.evaluate("el => el.scrollIntoView({block:'center',behavior:'instant'})")
    page.screenshot(path=str(out / (name + '.png')))
