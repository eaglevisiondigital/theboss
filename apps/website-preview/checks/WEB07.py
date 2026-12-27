from site_preview import browser, base, capture, verify, expect

for width in (1440, 390):
    with browser(width, 990) as p:
        p.goto(base + '/')
        images = []
        p.on("response", lambda r: images.append((r.url, r.status)) if r.request.resource_type == 'image' else None)
        p.locator('footer a[href="/sports-teams"]').click()
        verify(p, '/sports-teams')
        examples = p.get_by_role('region', name='Sports examples')
        for example in ('swimming', 'track and field', 'cheerleading', 'soccer'):
            expect(examples).to_contain_text(example)
        image = examples.locator('img')
        source = base + '/images/approved/engage-hero.png'
        assert (source, 200) in images, images
        assert image.evaluate("i=>i.complete && i.naturalWidth > 0 && i.currentSrc") == source
        assert not any(not url.startswith(base + '/') for url, _ in images)
        print('PASS', width, examples.inner_text(), source, image.evaluate("i=>[i.naturalWidth,i.naturalHeight]"))
        capture(p, 'WEB07-sports-' + str(width), examples)
