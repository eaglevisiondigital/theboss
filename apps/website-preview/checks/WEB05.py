from site_preview import browser, base, capture, verify, expect

with browser() as p:
    p.goto(base + '/')
    verify(p, '/')
    capture(p, 'WEB05-home')
    p.locator('nav[aria-label="Primary navigation"] a[href="/fundraising"]').click()
    verify(p, '/fundraising')
    capture(p, 'WEB05-footer', p.locator('footer'))
    p.locator('footer a[href="/about"]').click()
    verify(p, '/about')
    p.goto(base + '/previews/cardinals')
    verify(p, '/previews/cardinals')
    p.locator('nav[aria-label="Preview pages"] a[href$="/player"]').click()
    verify(p, '/previews/cardinals/player')
    capture(p, 'WEB05-sample-footer', p.locator('footer'))
    p.locator('header a[aria-label="The Boss home"]').click()
    verify(p, '/')

with browser(390, 844) as p:
    p.goto(base + '/')
    verify(p, '/')
    p.get_by_role('button', name='Open navigation').click()
    menu = p.locator('#mobile-navigation')
    expect(menu).to_be_visible()
    capture(p, 'WEB05-menu')
    menu.locator('a[href="/engage"]').click()
    verify(p, '/engage')
