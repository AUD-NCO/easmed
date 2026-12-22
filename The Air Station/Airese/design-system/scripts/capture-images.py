"""
Takes the app screens and makes the store images shown on the design system page:

  design-system/screens/*.jpg         current screens, 804 x 1748
  design-system/store/app-store-*.jpg   1320 x 2868, the 6.9" iPhone size
  design-system/store/play-store-*.jpg  1080 x 1920, phone screenshots
  design-system/store/play-feature.jpg  1024 x 500, the feature graphic

Run it when a screen changes, then commit the images (the page build only copies them):
  npm run preview --workspace prototype && python3 design-system/scripts/capture-images.py
Needs: pip install playwright pillow && playwright install chromium
Headlines are in SHOTS below.
"""
import asyncio, base64, io, urllib.parse
from pathlib import Path
from PIL import Image
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]
SCREENS, STORE, ASSETS = ROOT / 'design-system/screens', ROOT / 'design-system/store', ROOT / 'prototype/assets'
APP = 'file://' + urllib.parse.quote(str(ROOT / 'preview-dist/prototype/index.html'))

# file name: (screen in the demo menu, how far to scroll)
CAPTURE = {
    'walkthrough': ('onboarding', 0), 'microphone': ('microphone', 0), 'about-you': ('about-you', 0),
    'home': ('home', 0), 'recording': ('recording', 0), 'bedtime-check-in': ('notes-before', 0),
    'report-ordinary': ('night-ordinary', 0),
    'night-in-sound': ('night-moderate', 635), 'calendar': ('night-ordinary', 0),
    'could-not-hear': ('night-poor', 0), 'stopped': ('night-stopped-phone', 0), 'no-space': ('no-space', 0),
}
READY = "window.__snoraireSession = { permissions: { microphone: 'granted', notifications: 'granted' } }"

# (name, layout, screen, headline, supporting line). Copy from the walkthrough and the brand brief.
SHOTS = [
    ('1-record', 'top', 'recording', 'Track snoring and breathing disturbances with just your phone.', 'No watch, ring or mat needed.'),
    ('2-start', 'bottom', 'home', 'One tap at bedtime.', 'Wake up to your snoring analysis.'),
    ('3-report', 'centre', 'report-ordinary', 'See how much you snored overnight.', ''),
    ('4-listen', 'art', 'night-in-sound', 'Hear what happened while you slept.', 'Breathing interruptions included.'),
    ('5-private', 'brand', None, 'Privacy first.', 'Your recordings stay on your phone.'),
]
FEATURE = SHOTS[0][3]  # the Google Play feature graphic's headline: the first screenshot's


def uri(path):
    kind = {'.svg': 'image/svg+xml', '.png': 'image/png'}.get(path.suffix, 'image/jpeg')
    return f'data:{kind};base64,' + base64.b64encode(path.read_bytes()).decode()


def save(png, path, size=None, quality=90):
    img = Image.open(io.BytesIO(png)).convert('RGB')
    if size:
        img = img.resize(size, Image.LANCZOS)
    img.save(path, quality=quality, optimize=True, progressive=True)


CSS = """
*{box-sizing:border-box;margin:0} body{width:var(--w);height:var(--h);overflow:hidden;position:relative;color:#fff;font-family:Montserrat,sans-serif;background:linear-gradient(180deg,#0B1020,#1C3470 50%,#225ED8)}
h1{font-weight:600;letter-spacing:-.01em;line-height:1.16;font-size:calc(var(--u)*46);text-wrap:balance} p{text-wrap:balance;font-size:calc(var(--u)*24);line-height:1.4;margin-top:calc(var(--u)*16);color:#EEF1F7}
.copy{position:absolute;left:calc(var(--u)*40);right:calc(var(--u)*40);z-index:2} .logo{display:block;height:calc(var(--u)*30);margin-bottom:calc(var(--u)*30)}
.art{position:absolute;inset:0;background-size:cover;background-position:60% 30%} .art:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,16,32,.72),rgba(11,16,32,.35) 45%,#1C3470)}
.phone{position:absolute;width:var(--pw);aspect-ratio:426/898;border-radius:calc(var(--pw)*.155);background:#05070F;padding:calc(var(--pw)*.026);box-shadow:0 0 0 calc(var(--pw)*.006) #59627a,0 0 0 calc(var(--pw)*.013) #1a2030,0 calc(var(--u)*30) calc(var(--u)*70) rgba(5,7,15,.6)}
.phone img{width:100%;height:100%;object-fit:cover;border-radius:calc(var(--pw)*.13);display:block}
"""


def shot_html(layout, screen, title, sub, w, h):
    tall = h / w > 2
    u = w / 440 if tall else w / 500
    words = f'<h1>{title}</h1>' + (f'<p>{sub}</p>' if sub else '')
    logo = f'<img class="logo" src="{uri(ASSETS / "brand/snoraire-logo-hori.svg")}">'
    phone = lambda css: f'<div class="phone" style="{css}"><img src="{uri(SCREENS / (screen + "@full.png"))}"></div>' if screen else ''
    art = lambda f: f'<div class="art" style="background-image:url({uri(ASSETS / f)})"></div>'
    if layout == 'top':
        # The longest headline: a size down, so it takes three lines above the phone
        body = ('<style>.copy h1{font-size:calc(var(--u)*38)}</style>' + art('onboarding/1-hear.jpg')
                + f'<div class="copy" style="top:calc(var(--u)*56);right:calc(var(--u)*24)">{logo}{words}</div>'
                + phone(f'--pw:calc(var(--u)*320);left:calc(50% - var(--pw)/2);top:{40 if tall else 47}%'))
    elif layout == 'bottom':
        body = phone(f'--pw:calc(var(--u)*340);left:calc(50% - var(--pw)/2);bottom:{31 if tall else 29}%') + f'<div class="copy" style="bottom:calc(var(--u)*{70 if tall else 50})">{words}</div>'
        body = '<style>body{background:linear-gradient(0deg,#0B1020 8%,#1C3470 55%,#225ED8)}</style>' + body
    elif layout == 'centre':
        body = f'<div class="copy" style="top:calc(var(--u)*64);text-align:center">{words}</div>' + phone(f'--pw:calc(var(--u)*350);left:calc(50% - var(--pw)/2);top:{27 if tall else 33}%')
    elif layout == 'art':
        body = art('onboarding/3-pattern.jpg') + f'<div class="copy" style="top:calc(var(--u)*64);right:calc(var(--u)*24)">{words}</div>' + phone(f'--pw:calc(var(--u)*380);left:18%;top:38%;transform:rotate(-8deg)')
    else:
        body = ('<style>body{background:linear-gradient(0deg,#0B1020 25%,#1C3470 65%,#225ED8)}</style>'
                f'<div style="position:absolute;width:{78 if tall else 60}%;left:{11 if tall else 20}%;top:{9 if tall else 6}%;border-radius:50%;aspect-ratio:1;background:url({uri(ASSETS / "onboarding/2-private.jpg")}) 50% 48%/120%"></div>'
                f'<div class="copy" style="top:{53 if tall else 45}%;text-align:center">{words}</div>'
                # Snoraire, then "Powered by" between two hairlines, then The Air Station's logo
                f'<div class="copy" style="bottom:calc(var(--u)*{64 if tall else 40});text-align:center"><img src="{uri(ASSETS / "brand/snoraire-logo-hori.svg")}" style="width:56%">'
                '<div style="display:flex;align-items:center;gap:calc(var(--u)*14);margin:calc(var(--u)*18) 6% calc(var(--u)*14)">'
                '<span style="flex:1;height:1px;background:rgba(238,241,247,.5)"></span>'
                '<span style="font-size:calc(var(--u)*14);color:#EEF1F7">Powered by</span>'
                '<span style="flex:1;height:1px;background:rgba(238,241,247,.5)"></span></div>'
                f'<img src="{uri(ASSETS / "brand/the-air-station-logo.png")}" style="width:44%"></div>')
    return page_html(body, w, h, u)


def page_html(body, w, h, u):
    return ('<!doctype html><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600&display=block">'
            f'<style>:root{{--w:{w}px;--h:{h}px;--u:{u}px}}{CSS}</style><body>{body}</body>')


def feature_html():
    return page_html(f'''<style>body{{background:#0B1020}}.a{{position:absolute;right:-40px;top:-70px;width:640px;height:640px;border-radius:50%;background:url({uri(ASSETS / "onboarding/1-hear.jpg")}) center/cover;-webkit-mask:radial-gradient(circle,#000 55%,transparent 70%)}}</style>
<div class="a"></div><div style="position:absolute;left:64px;top:128px;width:500px;z-index:2"><img src="{uri(ASSETS / "brand/snoraire-logo-hori.svg")}" style="height:58px;display:block"><h1 style="font-size:36px;margin-top:40px;line-height:1.25">{FEATURE}</h1></div>''', 1024, 500, 1)


async def capture(browser, name, screen, scroll):
    page = await browser.new_page(viewport={'width': 1300, 'height': 960}, device_scale_factor=3)
    await page.add_init_script(READY)
    await page.goto(APP)
    await page.wait_for_timeout(5000)  # past the splash
    await page.evaluate("k => window.dispatchEvent(new CustomEvent('snoraire:jump', { detail: k }))", screen)
    await page.wait_for_timeout(4000)  # arrival animations settle
    if scroll:
        await page.mouse.move(780, 500)
        await page.mouse.wheel(0, scroll)
        await page.wait_for_timeout(1200)
    if name == 'calendar':
        await page.get_by_label('Choose a night').first.click()
        await page.wait_for_timeout(1500)
    # Square corners: whatever shows the image rounds it
    await page.add_style_tag(content='.screen{border-radius:0!important}')
    png = await page.locator('.screen').screenshot(path=SCREENS / f'{name}@full.png')
    save(png, SCREENS / f'{name}.jpg', (804, 1748), 88)
    await page.close()


async def store(browser, html, path, w, h):
    page = await browser.new_page(viewport={'width': w, 'height': h})
    await page.set_content(html, wait_until='networkidle')
    await page.evaluate('document.fonts.ready')
    save(await page.screenshot(), path, quality=92)
    await page.close()


async def main():
    SCREENS.mkdir(exist_ok=True)
    STORE.mkdir(exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        gate = asyncio.Semaphore(4)

        async def limited(job):
            async with gate:
                await job

        await asyncio.gather(*(limited(capture(browser, n, s, y)) for n, (s, y) in CAPTURE.items()))
        jobs = []
        for name, layout, screen, title, sub in SHOTS:
            for shop, (w, h) in {'app-store': (1320, 2868), 'play-store': (1080, 1920)}.items():
                jobs.append(store(browser, shot_html(layout, screen, title, sub, w, h), STORE / f'{shop}-{name}.jpg', w, h))
        jobs.append(store(browser, feature_html(), STORE / 'play-feature.jpg', 1024, 500))
        await asyncio.gather(*(limited(j) for j in jobs))
        await browser.close()
    for f in SCREENS.glob('*@full.png'):
        f.unlink()


asyncio.run(main())
