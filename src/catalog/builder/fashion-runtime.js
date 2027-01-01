function startFashionElements() {
  const site = document.body
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const connection = navigator.connection
  const motion = () => !reduced.matches && site.dataset.motion !== 'none' && !site.hasAttribute('data-decorative-paused')
  for (const hero of site.querySelectorAll('[data-campaign]')) {
    const film = hero.querySelector('video[data-campaign-source]')
    const control = hero.querySelector('[data-campaign-play]')
    if (!film || !control) continue
    let visible = !('IntersectionObserver' in window)
    let wantsPlayback = hero.dataset.campaignAutoplay === 'true'
    let failed = false
    let starting = false
    film.muted = true
    film.defaultMuted = true
    const allowed = () => motion() && !connection?.saveData
    function sync() {
      const canPlay = allowed() && !failed
      hero.toggleAttribute('data-campaign-saving', !!connection?.saveData)
      hero.toggleAttribute('data-campaign-still', !wantsPlayback || !canPlay)
      control.hidden = !canPlay
      const shouldPlay = canPlay && visible && wantsPlayback && !document.hidden
      if (!shouldPlay) film.pause()
      else if (film.paused && !starting) {
        if (!film.hasAttribute('src')) film.src = film.dataset.campaignSource
        starting = true
        film.play().catch(() => {}).finally(() => {
          starting = false
          if (!allowed() || !visible || !wantsPlayback || document.hidden) film.pause()
        })
      }
      if (!canPlay) {
        hero.removeAttribute('data-campaign-playing')
        hero.removeAttribute('data-campaign-frame')
      }
    }
    function update() {
      const playing = !film.paused && !film.ended
      hero.toggleAttribute('data-campaign-playing', playing)
      hero.toggleAttribute('data-campaign-frame', allowed() && !failed && (playing || film.currentTime > 0))
      control.textContent = playing ? 'Pause campaign video' : 'Play campaign video'
    }
    control.addEventListener('click', () => {
      wantsPlayback = film.paused
      if (film.ended) film.currentTime = 0
      sync()
    })
    film.addEventListener('pause', update)
    film.addEventListener('playing', update)
    film.addEventListener('ended', () => { wantsPlayback = false; update(); sync() })
    film.addEventListener('error', () => { failed = true; sync() })
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    }, { threshold: .15 }).observe(hero)
    document.addEventListener('visibilitychange', sync)
    reduced.addEventListener('change', sync)
    connection?.addEventListener?.('change', sync)
    new MutationObserver(sync).observe(site, { attributes: true, attributeFilter: ['data-decorative-paused','data-motion'] })
    sync()
  }
  for (const nav of site.querySelectorAll('[data-campaign-nav]')) {
    const shell = nav.closest('header')
    if (shell && site.querySelector('main > .builder-block:first-of-type [data-campaign]')) {
      shell.setAttribute('data-campaign-header', '')
      const sync = () => {
        shell.style.setProperty('--campaign-header-height', nav.offsetHeight + 'px')
        shell.toggleAttribute('data-campaign-scrolled', scrollY > 50)
      }
      window.addEventListener('scroll', sync, { passive: true })
      if ('ResizeObserver' in window) new ResizeObserver(sync).observe(nav)
      sync()
    }
    const sections = [...nav.querySelectorAll('nav a[href^="#"]:not([data-page],[aria-current=page])')].flatMap((link) => {
      const target = document.getElementById(link.hash.slice(1))
      return target?.closest('main') ? [{ link, target }] : []
    })
    if (sections.length) {
      let frame
      function sync() {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => {
          const edge = (shell?.getBoundingClientRect().bottom ?? 0) + 24
          const current = sections.filter(({ target }) => target.getBoundingClientRect().top <= edge)
            .sort((a, b) => b.target.getBoundingClientRect().top - a.target.getBoundingClientRect().top)[0]
          for (const entry of sections) {
            if (entry === current) entry.link.setAttribute('aria-current', 'location')
            else entry.link.removeAttribute('aria-current')
          }
        })
      }
      window.addEventListener('scroll', sync, { passive: true })
      window.addEventListener('hashchange', sync)
      sync()
    }
  }
  const curtains = site.querySelectorAll('[data-fashion-curtain]')
  if (curtains.length && 'IntersectionObserver' in window && Element.prototype.animate) {
    const directions = { left: 'translateX(-100%)', right: 'translateX(100%)', up: 'translateY(-100%)', down: 'translateY(100%)' }
    const running = new Set()
    const stop = () => { if (!motion()) for (const animation of running) animation.cancel() }
    reduced.addEventListener('change', stop)
    new MutationObserver(stop).observe(site, { attributes: true, attributeFilter: ['data-motion','data-decorative-paused'] })
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        observer.unobserve(target)
        if (!motion() || target.matches(':focus-within')) continue
        const { curtainMs, curtainDelay, curtainEasing, fashionCurtain, curtainRepeat, curtainColor, curtainOpacity } = target.dataset
        const mask = document.createElement('span')
        mask.className = 'builder-curtain-mask'
        mask.setAttribute('aria-hidden', 'true')
        const panel = document.createElement('span')
        panel.className = 'builder-curtain-panel'
        panel.style.backgroundColor = curtainColor || 'var(--page-primary)'
        panel.style.opacity = curtainOpacity ?? '1'
        mask.append(panel)
        target.append(mask)
        const animation = panel.animate([{ transform: 'translate(0)' }, { transform: directions[fashionCurtain] }], {
          duration: Number(curtainMs) || 680, delay: Number(curtainDelay) || 0, easing: curtainEasing || 'ease-out',
          iterations: Number(curtainRepeat) || 1, fill: 'backwards',
        })
        running.add(animation)
        const release = () => animation.cancel()
        target.addEventListener('focusin', release, { once: true })
        function cleanup() {
          running.delete(animation)
          mask.remove()
          target.removeEventListener('focusin', release)
        }
        animation.finished.then(cleanup, cleanup)
      }
    }, { threshold: .16 })
    curtains.forEach((item) => observer.observe(item))
  }
  const wordmarks = site.querySelectorAll('[data-footer-fill=true]')
  if (wordmarks.length && 'IntersectionObserver' in window && motion()) {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        target.setAttribute('data-footer-filled', '')
        observer.unobserve(target)
      }
    }, { threshold: .28 })
    for (const wordmark of wordmarks) {
      wordmark.setAttribute('data-footer-fill-ready', '')
      observer.observe(wordmark)
    }
  }
  for (const rail of site.querySelectorAll('.builder-expanding-rail')) {
    for (const panel of rail.children) {
      if (!panel.matches('[tabindex]') && !panel.querySelector('a[href],button:not(:disabled),input:not(:disabled),summary,[tabindex="0"]')) panel.tabIndex = 0
    }
    rail.addEventListener('keydown', (event) => {
      if (event.target !== rail || rail.scrollWidth <= rail.clientWidth || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return
      event.preventDefault()
      const distance = rail.clientWidth * .85
      const next = { ArrowLeft: rail.scrollLeft - distance, ArrowRight: rail.scrollLeft + distance, Home: 0, End: rail.scrollWidth }[event.key]
      rail.scrollTo({ left: next, behavior: motion() ? 'smooth' : 'instant' })
    })
  }
  for (const gallery of site.querySelectorAll('.builder-justified-photos')) {
    const tiles = [...gallery.children].map((tile) => {
      const image = tile.querySelector('img[width][height]')
      const ratio = Number(image?.getAttribute('width')) / Number(image?.getAttribute('height'))
      const aspect = Number.isFinite(ratio) && ratio > 0 ? ratio : 1
      tile.style.setProperty('--tile-ratio', String(aspect))
      return { tile, aspect }
    })
    function justify() {
      const width = gallery.clientWidth
      if (!width || gallery.hasAttribute('data-arrangement')) return
      const style = getComputedStyle(gallery)
      const gap = parseFloat(style.columnGap) || 0
      const target = Math.min(parseFloat(style.getPropertyValue('--gallery-row')) || 245, width * .68)
      let row = []
      let ratios = 0
      let previousHeight
      function placeRow(final = false) {
        if (!row.length) return
        const naturalHeight = (width - gap * (row.length - 1) - .1) / ratios
        const height = final ? Math.min(previousHeight ?? target, naturalHeight)
          : Math.min(target * 1.2, naturalHeight)
        for (const { tile, aspect } of row) {
          tile.style.setProperty('--gallery-tile-width', (aspect * height).toFixed(3) + 'px')
        }
        previousHeight = height
        row = []
        ratios = 0
      }
      for (const item of tiles) {
        if (getComputedStyle(item.tile).display === 'none') continue
        const withNext = (ratios + item.aspect) * target + gap * row.length
        const withoutNext = ratios * target + gap * (row.length - 1)
        if (row.length && withNext > width && Math.abs(width - withoutNext) <= Math.abs(width - withNext)) placeRow()
        row.push(item)
        ratios += item.aspect
      }
      placeRow(true)
    }
    justify()
    if ('ResizeObserver' in window) new ResizeObserver(justify).observe(gallery)
    window.addEventListener('resize', justify)
    new MutationObserver(justify).observe(gallery, { subtree: true, attributes: true, attributeFilter: ['hidden'] })
  }
  const hotspots = [...site.querySelectorAll('details[data-look-hotspot]')]
  if (!hotspots.length) return
  for (const point of hotspots) point.addEventListener('toggle', () => {
    if (!point.open) return
    const stage = point.closest('[data-hotspot-stage]')
    if (stage) point.toggleAttribute('data-hotspot-above', point.querySelector('summary').getBoundingClientRect().top >
      stage.getBoundingClientRect().top + stage.clientHeight * .5)
    for (const other of hotspots) if (other !== point && other.closest('[data-hotspot-stage]') === point.closest('[data-hotspot-stage]')) other.open = false
  })
  document.addEventListener('click', (event) => {
    for (const point of hotspots) if (point.open && !point.contains(event.target)) point.open = false
  })
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    const point = event.target.closest('[data-look-hotspot][open]')
    if (!point) return
    point.open = false
    point.querySelector('summary').focus()
  })
  document.addEventListener('reuseme:reveal-item', (event) => {
    const point = event.detail?.closest('[data-look-hotspot]')
    if (point && point !== event.detail) point.open = true
  })
}
