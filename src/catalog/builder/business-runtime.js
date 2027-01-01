function startBusinessElements() {
  if (!document.querySelector('.builder-site :is(#content,[data-shared-catalog-content])')) return false
  for (const bar of document.querySelectorAll('[data-builder-announcement]')) {
    const key = bar.dataset.announcementSession && location.href !== 'about:srcdoc'
      ? 'reUseMe:announcement:' + bar.dataset.announcementSession : ''
    if (key) {
      try { if (sessionStorage.getItem(key)) bar.hidden = true } catch { /* Page-only dismissal still works. */ }
    }
    bar.querySelector('[data-announcement-close]')?.addEventListener('click', () => {
      bar.hidden = true
      if (key) {
        try { sessionStorage.setItem(key, '1') } catch { /* Page-only dismissal still works. */ }
      }
      bar.closest('header')?.querySelector('.builder-brand[href]')?.focus({ preventScroll: true })
    })
  }

  const groups = [...document.querySelectorAll('[data-builder-menu]')]
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)')
  for (const menu of groups) {
    const toggle = menu.querySelector('summary')
    const navbar = menu.closest('[data-nav-mode]')
    const onDesktop = () => navbar ? navbar.dataset.navMode === 'expanded' : finePointer.matches
    let closeTimer
    let openedOnHover = false
    const close = () => {
      clearTimeout(closeTimer)
      openedOnHover = false
      menu.open = false
    }
    toggle?.addEventListener('click', (event) => {
      if (event.detail && openedOnHover && menu.open) event.preventDefault()
      openedOnHover = false
    })
    menu.addEventListener('pointerenter', () => {
      clearTimeout(closeTimer)
      if (!menu.open && menu.dataset.menuHover === 'true' && finePointer.matches && onDesktop()) {
        openedOnHover = true
        menu.open = true
      }
    })
    menu.addEventListener('pointerleave', () => {
      if (menu.dataset.menuHover === 'true' && finePointer.matches && onDesktop() && !menu.contains(document.activeElement)) {
        closeTimer = setTimeout(close, 160)
      }
    })
    menu.addEventListener('toggle', () => {
      if (!menu.open) openedOnHover = false
      if (menu.open) for (const peer of groups) if (peer !== menu && peer.closest('[data-nav-mode]') === navbar) peer.open = false
    })
    menu.addEventListener('click', (event) => {
      if (event.target.closest('a[href]')) close()
    })
    menu.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !menu.open) return
      event.preventDefault()
      event.stopPropagation()
      close()
      toggle?.focus()
    })
    document.addEventListener('pointerdown', (event) => {
      if (menu.open && onDesktop() && !menu.contains(event.target)) close()
    })
    menu.addEventListener('focusout', (event) => {
      if (menu.open && onDesktop() && event.relatedTarget && !menu.contains(event.relatedTarget)) close()
    })
  }

  if (document.body.dataset.builderPageMode === 'single') {
    const links = [...document.querySelectorAll('.builder-nav a[href^="#"]:not([data-page])')].flatMap((link) => {
      if (link.closest('dialog, [data-docs-palette]')) return []
      const target = document.getElementById(link.hash.slice(1))
      if (!target?.closest('main')) return []
      const article = target.closest('.builder-docs-article')
      const headings = article && /^H[1-6]$/.test(target.tagName)
        ? [...article.querySelectorAll('h1,h2,h3,h4,h5,h6')] : []
      const following = headings.slice(headings.indexOf(target) + 1)
        .filter((heading) => Number(heading.tagName[1]) <= Number(target.tagName[1]))
      return [{ link, target, following }]
    })
    function highlightSection() {
      const header = document.querySelector('header.builder-region')
      const buffer = document.body.dataset.builderStyle === 'developer-tool' ? 48 : 24
      const offset = Math.max(header?.getBoundingClientRect().bottom || 0, 0) + buffer
      const current = links.filter(({ target, following }) => {
        const end = following.find((heading) => heading.getClientRects().length)
        return target.getBoundingClientRect().top <= offset && (!end || end.getBoundingClientRect().top > offset)
      })
        .sort((a, b) => b.target.getBoundingClientRect().top - a.target.getBoundingClientRect().top)[0]
      for (const entry of links) {
        if (entry === current) entry.link.setAttribute('aria-current', 'location')
        else entry.link.removeAttribute('aria-current')
      }
    }
    let scheduled = false
    const update = () => {
      if (scheduled) return
      scheduled = true
      requestAnimationFrame(() => { scheduled = false; highlightSection() })
    }
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    highlightSection()
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const permitsMotion = () => !reduced.matches && document.body.dataset.motion !== 'none'
  document.addEventListener('click', (event) => {
    const button = event.target.closest('a.builder-BTN1, button.builder-BTN1')
    if (!button || document.body.dataset.builderStyle === 'firm' || !permitsMotion() || document.body.hasAttribute('data-decorative-paused') ||
      button.disabled || button.hasAttribute('aria-disabled') || button.hasAttribute('data-click-action') || button.hasAttribute('data-click-feedback')) return
    const bounds = button.getBoundingClientRect()
    const x = event.detail ? event.clientX - bounds.left : bounds.width / 2
    const y = event.detail ? event.clientY - bounds.top : bounds.height / 2
    const radius = Math.hypot(Math.max(x, bounds.width - x), Math.max(y, bounds.height - y))
    const ripple = document.createElement('span')
    ripple.className = 'builder-button-ripple'
    ripple.setAttribute('aria-hidden', 'true')
    ripple.style.cssText = 'inset:auto;left:' + (x - radius) + 'px;top:' + (y - radius) +
      'px;width:' + (2 * radius) + 'px;height:' + (2 * radius) + 'px'
    button.append(ripple)
    const animation = ripple.animate([{ transform: 'scale(.1)', opacity: .22 }, { transform: 'scale(1)', opacity: 0 }],
      { duration: ['store', 'downloads', 'fashion', 'electronics', 'grocery', 'saas', 'launch'].includes(document.body.dataset.builderStyle) ? 600 : 450, easing: 'ease-out' })
    animation.finished.then(() => ripple.remove(), () => ripple.remove())
  })

  for (const card of document.querySelectorAll('[data-builder-feature]')) {
    const clear = () => card.removeAttribute('data-card-pointer')
    card.addEventListener('pointermove', (event) => {
      if (!finePointer.matches || event.pointerType === 'touch' || !permitsMotion() || document.body.hasAttribute('data-decorative-paused')) return
      if (card.getAttribute('data-hover-effect') === 'none') return
      const box = card.getBoundingClientRect()
      const horizontal = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width))
      const vertical = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height))
      const tilt = Number(card.dataset.cardTilt)
      card.style.setProperty('--spot-x', horizontal * 100 + '%')
      card.style.setProperty('--spot-y', vertical * 100 + '%')
      card.style.setProperty('--tilt-x', (0.5 - vertical) * 2 * tilt + 'deg')
      card.style.setProperty('--tilt-y', (horizontal - 0.5) * 2 * tilt + 'deg')
      card.setAttribute('data-card-pointer', '')
    })
    card.addEventListener('pointerleave', clear)
    finePointer.addEventListener('change', clear)
    reduced.addEventListener('change', clear)
  }

  for (const card of document.querySelectorAll('[data-profile-socials=true]')) {
    card.querySelectorAll('.builder-BTN5').forEach((link, index) => link.style.setProperty('--profile-index', String(index)))
  }

  const videos = [...document.querySelectorAll('[data-decorative-video]')]
  if (document.querySelector('[data-mesh-motion=true], [data-profile-ring=true], [data-decorative-video], [data-builder-feature], [data-editorial-loop=true], [data-travel=true], [data-sticky-stack=true], [data-wave-drift=true], [data-plan-glow=true], [data-hero-zoom=true], [data-stage-float=true], [data-ambient=waves], [data-ambient=particles], [data-ambient=beams]:not([data-beams-static]), [data-particle-motion=true], [data-beam-motion=true], [data-collage-drift=true], [data-wave-footer=true], [data-ambient=shapes], [data-floating-shapes=true], [data-mesh-animated=true], [data-sweep=true], [data-film-pulse=true], [data-pinned-story][data-story-motion=true], [data-cutout-scale], [data-cutout-zoom=true], [data-device-float=true], [data-blob-morph=true], [data-waitlist-aurora=true]')) {
    const control = document.createElement('button')
    control.type = 'button'
    control.className = 'builder-motion-control'
    const container = document.querySelector('.builder-column-footer .builder-legal') ?? document.querySelector('footer.builder-region:not([hidden])')
      ?? document.getElementById('content')
    container.append(control)
    const sync = () => {
      const paused = document.body.hasAttribute('data-decorative-paused')
      control.hidden = !permitsMotion()
      control.setAttribute('aria-pressed', String(paused))
      control.textContent = paused ? 'Resume decorative motion' : 'Pause decorative motion'
      for (const video of videos) {
        if (permitsMotion() && !paused && !document.hidden) {
          if (!video.hasAttribute('src')) video.src = video.dataset.decorativeVideo
          video.muted = true
          void video.play().catch(() => {})
        } else video.pause()
      }
    }
    control.addEventListener('click', () => {
      document.body.toggleAttribute('data-decorative-paused')
      document.querySelectorAll('[data-card-pointer]').forEach((card) => card.removeAttribute('data-card-pointer'))
      sync()
    })
    reduced.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    sync()
  }

  const reveal = document.querySelectorAll('[data-arch-rise=true], [data-compare-hint=true], [data-local-motion=true], [data-profile-socials=true], [data-profile-ring=true]')
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.setAttribute('data-business-visible', '')
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.13 })
    reveal.forEach((node) => observer.observe(node))
  }
  return true
}

if (document.body.matches('.builder-site,[data-shared-catalog-page]') && !startBusinessElements()) {
  const observer = new MutationObserver(() => { if (startBusinessElements()) observer.disconnect() })
  const root = document.getElementById('root')
  if (root) observer.observe(root, { childList: true, subtree: true })
}
