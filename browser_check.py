"""Optional browser smoke test with synthetic audio. Run from the repository root."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import os
from threading import Thread
import wave
from playwright.sync_api import sync_playwright

audio = BytesIO()
with wave.open(audio, 'wb') as wav:
    wav.setparams((1, 2, 8000, 0, 'NONE', 'NONE'))
    wav.writeframes(bytes(16000 * 12))

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory='web'))
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for width in (360, 1200):
        page = browser.new_page(viewport={'width': width, 'height': 800})
        page.set_default_timeout(12000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'http://127.0.0.1:{server.server_port}')
        page.get_by_text('Try a sample transcript').click()
        assert 'Critical risk from line 3' in page.inner_text('#evidence')
        for text, expected in [('Never share your OTP', 'No match'),
                               ('అరెస్ట్', 'Critical risk'), ('अभी पैसे भेजो', 'Critical risk')]:
            page.fill('#sampleText', text)
            page.get_by_text('Check transcript').click()
            assert expected in page.inner_text('#evidence')
        page.get_by_text('Check a recording').click()
        page.click('.primary')
        page.set_input_files('#file', dict(name='Training call.wav', mimeType='audio/wav', buffer=audio.getvalue()))
        page.click('summary')
        page.fill('#manual', '0 Transfer one lakh immediately')
        page.click('#submit')
        page.click('.row')
        page.wait_for_function('player.currentTime > 0')
        page.once('dialog', lambda d: d.dismiss())
        page.click('header .reset')
        page.wait_for_function('!player.paused')
        page.once('dialog', lambda d: d.accept())
        with page.expect_navigation():
            page.click('header .reset')
        page.wait_for_selector('.home')
        assert page.evaluate('!items.length && !player && !record && Object.keys(local).length === 1')
        assert not errors, errors
        print(width, 'browser checks passed')
    browser.close()
server.shutdown()
