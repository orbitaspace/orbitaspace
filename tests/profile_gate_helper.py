"""Select an unprotected test profile in releases with the entry gate."""
from urllib.parse import urlparse, parse_qs
def enter_test_profile(page):
    gate=page.locator('#profileGate233')
    if not gate.count():
        return
    gate.wait_for(state='visible')
    pid=parse_qs(urlparse(page.url).query).get('orbitaProfile',['legacy'])[0]
    gate.locator('button.p233-profile[data-p23="'+pid+'"]').click()
