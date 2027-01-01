function startCatalogOrder() {
  const phone = matchMedia('(width < 640px)')
  const tablet = matchMedia('(max-width: 1023px)')
  const orderAttributes = ['desktop', 'tablet', 'phone'].map((device) => 'data-element-order-' + device)
  const orderedParents = new Map()
  document.querySelectorAll(orderAttributes.map((name) => '[' + name + ']').join(',')).forEach((node) => {
    let item = node
    while (item.parentElement?.matches('.ph-block, .cl-slide, .element-position-cell:only-child') &&
      item.parentElement.children.length === 1) item = item.parentElement
    const parent = item.parentElement
    if (!parent || parent.matches('body, #root')) return
    if (!orderedParents.has(parent)) orderedParents.set(parent, { children: [...parent.children], sources: new Map() })
    orderedParents.get(parent).sources.set(item, node)
  })
  function configureOrder() {
    const device = phone.matches ? 'phone' : tablet.matches ? 'tablet' : 'desktop'
    const focused = document.activeElement
    let changed = false
    for (const [parent, { children, sources }] of orderedParents) {
      const order = (item) => Number(sources.get(item)?.getAttribute('data-element-order-' + device)) || 0
      const arranged = [...children].sort((a, b) => order(a) - order(b))
      arranged.forEach((item, index) => {
        const next = parent.children[index]
        if (item === next) return
        if (typeof parent.moveBefore === 'function') parent.moveBefore(item, next ?? null)
        else parent.insertBefore(item, next ?? null)
        changed = true
      })
    }
    if (focused !== document.activeElement && focused?.isConnected) focused.focus({ preventScroll: true })
    if (changed) document.dispatchEvent(new Event('catalogorderchange'))
  }
  phone.addEventListener('change', configureOrder)
  tablet.addEventListener('change', configureOrder)
  configureOrder()

}

function animateElementExit(element, fallback, fallbackDuration = 220) {
  const key = element.dataset.elementExit || fallback
  if (!key || key === 'none' || !element.animate ||
      matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.dataset.motion === 'none' ||
      document.body.hasAttribute('data-decorative-paused')) return
  const frames = {
    'fade-out': [{ opacity: 1 }, { opacity: 0 }],
    'slide-away': [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 1.5rem' }],
    'shrink-out': [{ opacity: 1, scale: '1' }, { opacity: 0, scale: '.85' }],
    collapse: [{ clipPath: 'inset(0)' }, { clipPath: 'inset(0 0 100%)' }],
    'swipe-off': [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '45% 0' }],
  }[key]
  if (!frames) return
  const duration = Number(element.dataset.elementExitDuration) || fallbackDuration
  return element.animate(frames, { duration, easing: 'ease-out' })
}

function startElementInteractions(reduced) {
  const status = document.createElement('div')
  status.className = 'element-action-status'
  status.setAttribute('role', 'status')
  let clearStatus
  const animations = new WeakMap()
  const exits = new WeakMap()
  const toggles = [...document.querySelectorAll('[data-click-action="toggle"]')]
  function syncToggle(button) {
    const target = document.getElementById(button.dataset.clickTarget)
    if (target) button.setAttribute('aria-expanded', String(!target.hidden))
  }
  toggles.forEach(syncToggle)
  if (document.querySelector('[data-click-action]')) document.body.append(status)

  function announce(text, copied = false) {
    clearTimeout(clearStatus)
    status.toggleAttribute('data-copy-confirmed', copied)
    status.textContent = text
    clearStatus = setTimeout(() => {
      status.removeAttribute('data-copy-confirmed')
      status.textContent = ''
    }, 2200)
  }

  document.addEventListener('click', async (event) => {
    if (!(event.target instanceof Element)) return
    const control = event.target.closest('[data-click-action], [data-click-feedback]')
    if (!control) return
    if (!reduced.matches && document.body.dataset.motion !== 'none' && !document.body.hasAttribute('data-decorative-paused') && control.animate) {
      const effects = {
        press: [{ scale: '1' }, { scale: '.94', offset: .4 }, { scale: '1' }],
        pulse: [{ scale: '1' }, { scale: '1.07', offset: .42 }, { scale: '1' }],
        ripple: [{ boxShadow: '0 0 0 0 currentColor' }, { boxShadow: '0 0 0 13px transparent' }],
        'heart-burst': [{ scale: '1', boxShadow: '0 0 0 0 currentColor' }, { scale: '1.14', offset: .35 }, { scale: '1', boxShadow: '0 0 0 14px transparent' }],
        spring: [{ scale: '.94' }, { scale: '1.08', offset: .4 }, { scale: '.99', offset: .76 }, { scale: '1' }],
      }
      const frames = effects[control.dataset.clickFeedback]
      if (frames) {
        animations.get(control)?.cancel()
        const duration = Number.parseInt(control.style.getPropertyValue('--element-click-duration'), 10) || 420
        animations.set(control, control.animate(frames, { duration, easing: 'ease-out' }))
      }
    }
    if (control.dataset.clickAction === 'toggle') {
      const target = document.getElementById(control.dataset.clickTarget)
      if (!target || target.contains(control)) {
        announce('Choose a visible control and a different target element.')
        return
      }
      const pending = exits.get(target)
      if (pending) {
        exits.delete(target)
        pending.cancel()
        return
      }
      if (target.hidden) {
        target.hidden = false
        toggles.forEach(syncToggle)
        return
      }
      const hide = () => {
        if (target.contains(document.activeElement)) control.focus({ preventScroll: true })
        target.hidden = true
        toggles.forEach(syncToggle)
      }
      const exit = animateElementExit(target)
      if (exit) {
        exits.set(target, exit)
        const finish = () => {
          if (exits.get(target) !== exit) return
          exits.delete(target)
          hide()
        }
        exit.finished.then(finish, finish)
      } else hide()
    }
    if (control.dataset.clickAction === 'copy') {
      try {
        await navigator.clipboard.writeText(control.dataset.clickText || '')
        announce('Copied to clipboard.', true)
      } catch {
        announce('Clipboard access is unavailable here.')
      }
    }
  })

  for (const target of document.querySelectorAll('[data-hover-effect=magnetic],[data-hover-effect=spotlight]')) {
    target.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || reduced.matches || document.body.dataset.motion === 'none' ||
          document.body.hasAttribute('data-decorative-paused')) return
      const bounds = target.getBoundingClientRect()
      const x = bounds.width ? (event.clientX - bounds.left) / bounds.width : .5
      const y = bounds.height ? (event.clientY - bounds.top) / bounds.height : .5
      target.style.setProperty('--interaction-x', `${x * 100}%`)
      target.style.setProperty('--interaction-y', `${y * 100}%`)
      target.style.setProperty('--interaction-shift-x', `${(x - .5) * 8}px`)
      target.style.setProperty('--interaction-shift-y', `${(y - .5) * 8}px`)
    })
    target.addEventListener('pointerleave', () => ['x','y','shift-x','shift-y'].forEach((key) => target.style.removeProperty('--interaction-' + key)))
  }
  for (const target of document.querySelectorAll('[data-hover-effect=letter-roll]')) {
    if (target.matches('input,select,textarea') || target.textContent.trim().length > 140) continue
    const nodes = [...target.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim())
    if (!nodes.length) continue
    let index = 0
    for (const node of nodes) {
      const text = node.textContent
      const wrapper = document.createElement('span')
      wrapper.className = 'element-rolling-line'
      const original = document.createElement('span')
      original.className = 'element-roll-original'
      original.textContent = text
      const visual = document.createElement('span')
      visual.className = 'element-roll-letters'
      visual.setAttribute('aria-hidden', 'true')
      for (const part of text.split(/(\s+)/)) {
        if (!part.trim()) { visual.append(part); continue }
        const word = document.createElement('span')
        word.className = 'element-roll-word'
        const letters = typeof Intl.Segmenter === 'function'
          ? [...new Intl.Segmenter().segment(part)].map(({ segment }) => segment) : Array.from(part)
        for (const character of letters) {
          const letter = document.createElement('span')
          letter.textContent = character
          letter.style.setProperty('--roll-letter-delay', Math.min(index++, 18) * 16 + 'ms')
          word.append(letter)
        }
        visual.append(word)
      }
      wrapper.append(original, visual)
      node.replaceWith(wrapper)
    }
    target.setAttribute('data-letter-roll-ready', '')
  }
  for (const target of document.querySelectorAll('[data-hover-effect=border-trace]')) {
    if (target.matches('input,select,textarea,img')) continue
    if (getComputedStyle(target).position === 'static') target.classList.add('element-trace-anchor')
    const trace = document.createElement('span')
    trace.className = 'element-border-trace'
    trace.setAttribute('aria-hidden', 'true')
    target.append(trace)
  }
  const magnifiers = [...document.querySelectorAll('[data-hover-effect=magnify]')].flatMap((target) => {
    const source = target.matches('img') ? target : target.querySelector('img')
    return source ? [{ target, source }] : []
  })
  if (magnifiers.length) startImageMagnifiers(magnifiers)
}

function startImageMagnifiers(magnifiers) {
  const lens = document.createElement('div')
  const zoomed = document.createElement('img')
  lens.className = 'element-image-lens'
  lens.hidden = true
  lens.setAttribute('aria-hidden', 'true')
  zoomed.alt = ''
  lens.append(zoomed)
  document.body.append(lens)
  let active
  let cursor
  let point = [.5,.5]
  function hide() { lens.hidden = true; active = undefined }
  function show(target, source, x, y) {
    if (!source.complete || !source.naturalWidth) return
    const frame = source.getBoundingClientRect()
    const diameter = Math.min(140, frame.width, frame.height)
    if (diameter < 32) return
    const scale = (Number(target.dataset.magnification) || 225) / 100
    const crop = getComputedStyle(source)
    const left = Math.max(frame.left, Math.min(frame.right - diameter, frame.left + frame.width * x - diameter / 2))
    const top = Math.max(frame.top, Math.min(frame.bottom - diameter, frame.top + frame.height * y - diameter / 2))
    const url = source.currentSrc || source.src
    if (zoomed.src !== url) zoomed.src = url
    Object.assign(lens.style, { width: diameter + 'px', height: diameter + 'px', left: left + 'px', top: top + 'px' })
    Object.assign(zoomed.style, { width: frame.width * scale + 'px', height: frame.height * scale + 'px',
      left: diameter / 2 - frame.width * x * scale + 'px', top: diameter / 2 - frame.height * y * scale + 'px',
      objectFit: crop.objectFit, objectPosition: crop.objectPosition })
    active = target
    point = [x,y]
    lens.hidden = false
  }
  function showAtPointer() {
    if (!cursor) return
    const { target, source, clientX, clientY } = cursor
    const frame = source.getBoundingClientRect()
    const x = (clientX - frame.left) / frame.width
    const y = (clientY - frame.top) / frame.height
    if (x >= 0 && x <= 1 && y >= 0 && y <= 1) show(target, source, x, y)
    else hide()
  }
  for (const { target, source } of magnifiers) {
    if (!target.matches('a,button,[tabindex]') && !target.querySelector('a,button,[tabindex]')) {
      target.tabIndex = 0
      target.setAttribute('aria-description', 'Use arrow keys to move the magnifier. Escape closes it.')
    }
    target.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return
      cursor = { target, source, clientX: event.clientX, clientY: event.clientY }
      showAtPointer()
    })
    source.addEventListener('load', () => { if (cursor?.source === source) showAtPointer() })
    target.addEventListener('pointerleave', () => {
      if (cursor?.target === target) cursor = undefined
      if (active === target) hide()
    })
    target.addEventListener('focusin', (event) => {
      if (event.target.matches(':focus-visible')) show(target, source, .5, .5)
    })
    target.addEventListener('focusout', (event) => { if (active === target && !target.contains(event.relatedTarget)) hide() })
    target.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && active === target) { cursor = undefined; hide(); return }
      const directions = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }
      if (event.defaultPrevented || !Object.hasOwn(directions, event.key)) return
      const [x,y] = active === target ? point : [.5,.5]
      const [dx,dy] = directions[event.key]
      event.preventDefault()
      show(target, source, Math.min(.95, Math.max(.05, x + dx * .1)), Math.min(.95, Math.max(.05, y + dy * .1)))
    })
  }
  window.addEventListener('scroll', () => {
    if (cursor) showAtPointer()
    else hide()
  }, { passive: true, capture: true })
  window.addEventListener('resize', () => { cursor = undefined; hide() })
}

function startResponsiveNavigation(navbar) {
  if (!navbar) return
  const toggle = navbar.querySelector('.pf-menu-toggle')
  const panel = navbar.querySelector('.pf-nav-panel')
  const heading = navbar.querySelector('.pf-menu-heading')
  const close = navbar.querySelector('.pf-menu-close')
  const scrim = navbar.querySelector('.pf-menu-scrim')
  if (!toggle || !panel || !heading || !close || !scrim) return
  if (navbar.hasAttribute('data-full-menu-reveal')) {
    panel.querySelectorAll('nav a, nav button').forEach((item, index) => {
      item.style.setProperty('--full-menu-index', String(Math.min(index, 12)))
    })
  }
  const phone = matchMedia('(max-width: ' + (Number(navbar.dataset.navbarPhoneMax) || 720) + 'px)')
  const tablet = matchMedia('(max-width: ' + (Number(navbar.dataset.navbarTabletMax) || 1023) + 'px)')
  let mode
  let expanded = false
  function setOpen(open, restoreFocus = false) {
    expanded = open && mode !== 'expanded'
    const sidebar = mode === 'sidebar' && expanded
    toggle.setAttribute('aria-expanded', String(expanded))
    toggle.setAttribute('aria-label', expanded ? 'Close navigation' : 'Open navigation')
    panel.hidden = mode !== 'expanded' && !expanded
    heading.hidden = !sidebar
    scrim.hidden = !sidebar
    if (sidebar) {
      panel.setAttribute('role', 'dialog')
      panel.setAttribute('aria-label', 'Navigation menu')
      panel.setAttribute('aria-modal', 'true')
    } else {
      panel.removeAttribute('role')
      panel.removeAttribute('aria-label')
      panel.removeAttribute('aria-modal')
    }
    document.body.classList.toggle('pf-sidebar-open', sidebar)
    document.querySelectorAll('body > main, body > footer, #root > main, #root > footer, [data-site-region="footer"]').forEach((part) => {
      part.inert = sidebar
    })
    if (sidebar) close.focus()
    else if (restoreFocus && mode !== 'expanded') toggle.focus()
  }
  function syncViewport() {
    const next = phone.matches ? navbar.dataset.navbarPhone : tablet.matches ? navbar.dataset.navbarTablet : navbar.dataset.navbarDesktop || 'expanded'
    if (!next || mode === next) return
    const restoreFocus = expanded && panel.contains(document.activeElement)
    mode = next
    navbar.dataset.navMode = mode
    setOpen(false, restoreFocus)
  }
  toggle.addEventListener('click', () => setOpen(!expanded, expanded))
  close.addEventListener('click', () => setOpen(false, true))
  scrim.addEventListener('click', () => setOpen(false, true))
  panel.addEventListener('click', (event) => {
    if (expanded && event.target.closest('a[href]')) {
      const link = event.target.closest('a[href]')
      setOpen(false, link.target === '_blank')
    }
  })
  document.addEventListener('pointerdown', (event) => {
    if (expanded && mode === 'dropdown' && !navbar.contains(event.target)) setOpen(false)
  })
  document.addEventListener('keydown', (event) => {
    if (!expanded) return
    if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false, true)
    } else if (event.key === 'Tab' && mode === 'sidebar') {
      const focusable = [...panel.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])')]
        .filter((node) => node.getClientRects().length)
      const first = focusable[0] ?? close
      const last = focusable.at(-1) ?? close
      const active = document.activeElement
      if (!panel.contains(active) || (event.shiftKey ? active === first : active === last)) {
        event.preventDefault()
        const next = event.shiftKey ? last : first
        next.focus()
      }
    }
  })
  phone.addEventListener('change', syncViewport)
  tablet.addEventListener('change', syncViewport)
  syncViewport()
  const sticky = navbar.closest('[data-site-region="header"]') ?? navbar
  const measureOffset = () => {
    const top = Number.parseFloat(getComputedStyle(sticky).top) || 0
    document.body.style.setProperty('--navbar-scroll-offset', `${Math.ceil(sticky.getBoundingClientRect().height + top + 14)}px`)
  }
  if ('ResizeObserver' in window) new ResizeObserver(measureOffset).observe(sticky)
  measureOffset()
}

function startPortfolio() {
  const main = document.getElementById('content')
  if (!main || !document.body.classList.contains('pf-site')) return false
  const motion = document.querySelector('[data-motion]')?.dataset.motion
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  startCatalogOrder()
  startCatalogDialogs()
  startSharedTextAnimations()
  startCatalogLists()
  startCatalogNav()
  startCatalogAmbient()
  startElementInteractions(reduced)
  startClickAnimations(reduced)
  document.querySelectorAll('.pf-nav').forEach(startResponsiveNavigation)
  function toggleLabel(button, paused, description) {
    button.textContent = paused ? '▶' : 'Ⅱ'
    button.setAttribute('aria-label', (paused ? 'Play ' : 'Pause ') + description)
  }
  main.querySelectorAll('[data-role-toggle]').forEach((toggle) => {
    const word = toggle.parentElement.querySelector('[data-role-word]')
    const roles = JSON.parse(word.dataset.roles || '[]')
    let roleIndex = 0
    let timer
    let paused = false
    function update() {
      clearInterval(timer)
      toggle.hidden = motion === 'none' || reduced.matches || roles.length < 2
      if (!toggle.hidden && !paused) timer = setInterval(() => {
        if (document.hidden || toggle.parentElement.matches(':focus-within, :hover')) return
        word.classList.remove('is-rising')
        word.textContent = roles[++roleIndex % roles.length]
        requestAnimationFrame(() => requestAnimationFrame(() => word.classList.add('is-rising')))
      }, 3300)
    }
    toggle.addEventListener('click', () => {
      paused = !paused
      toggleLabel(toggle, paused, 'rotating roles')
      update()
    })
    reduced.addEventListener('change', update)
    update()
  })

  main.querySelectorAll('.pf-skills').forEach((carousel) => {
    const tracks = [...carousel.querySelectorAll('.pf-marquee')]
    const [marquee] = tracks
    if (!marquee) return
    const toggle = carousel.querySelector('[data-marquee-toggle]')
    const strip = carousel.querySelector('.pf-skip-scroll')
    const option = (key) => carousel.closest('[data-carousel-' + key + ']')?.getAttribute('data-carousel-' + key)
    const builder = carousel.classList.contains('builder-marquee')
    const label = builder ? strip?.getAttribute('aria-label') || 'highlights' : 'skills strip'
    const hasItems = !builder || marquee.querySelectorAll('ul:first-child > li').length > 1
    if (builder && strip && 'ResizeObserver' in window) {
      const resize = () => {
        for (const track of tracks) {
          const [original, copy] = track.children
          if (!original || !copy) continue
          const cycle = original.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0)
          if (!cycle) continue
          track.style.setProperty('--marquee-cycle', cycle + 'px')
          const count = Math.min(16, Math.max(2, Math.ceil(strip.clientWidth / cycle) + 1))
          while (track.children.length > count) track.lastElementChild.remove()
          while (track.children.length < count) track.append(copy.cloneNode(true))
        }
      }
      const observer = new ResizeObserver(resize)
      observer.observe(strip)
      tracks.forEach((track) => { if (track.firstElementChild) observer.observe(track.firstElementChild) })
      resize()
    }
    const autoplay = option('auto') !== 'false'
    const manualPlay = option('controls') !== 'false'
    const loop = option('loop') !== 'false'
    let paused = false
    for (const track of tracks) {
      track.style.animationDuration = (Number(option('interval')) || 25) + 's'
      if (!loop) track.style.animationIterationCount = '1'
    }
    function update() {
      const active = hasItems && motion !== 'none' && !reduced.matches && (autoplay || manualPlay)
      if (toggle) {
        toggle.hidden = !active
        toggleLabel(toggle, paused, label)
      }
      for (const track of tracks) {
        track.classList.toggle('is-moving', active)
        track.classList.toggle('is-paused', paused)
      }
    }
    paused = !autoplay
    toggle?.addEventListener('click', () => { paused = !paused; update() })
    strip?.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
      event.preventDefault()
      paused = true
      update()
      strip.scrollBy(event.key === 'ArrowLeft' ? -120 : 120, 0)
    })
    marquee.addEventListener('animationend', () => {
      if (loop) return
      paused = true
      tracks.forEach((track) => track.classList.remove('is-moving'))
      if (toggle) toggleLabel(toggle, true, label)
    })
    reduced.addEventListener('change', update)
    update()
  })

  const timeline = main.querySelector('.pf-timeline')
  const sectionLinks = document.body.classList.contains('builder-site')
    ? [] : document.querySelectorAll('.pf-nav nav a[href^="#"]:not([data-page])')
  for (const group of document.querySelectorAll('[data-animation-sequence]')) {
    const descendants = [...group.querySelectorAll('[data-element-trigger="scroll"],[data-element-trigger="load"]')]
      .filter((child) => child.parentElement.closest('[data-animation-sequence]') === group && child.dataset.elementAnimation !== 'none')
      .sort((left, right) => Number(left.dataset.animationOrder || 0) - Number(right.dataset.animationOrder || 0))
    descendants.forEach((child, index) => child.style.setProperty('--element-sequence-delay', `${index * Number(group.dataset.animationSequence)}ms`))
  }
  if ('IntersectionObserver' in window) {
    const observers = new Map()
    function observerFor(offset) {
      if (observers.has(offset)) return observers.get(offset)
      const reveal = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          if (motion !== 'none' && !reduced.matches) {
            entry.target.classList.add(entry.target.dataset.elementTrigger === 'scroll' ? 'element-entered' : 'is-entering')
          }
          reveal.unobserve(entry.target)
        }
      }, { threshold: 0.12, rootMargin: offset ? '0px 0px -' + Math.min(offset, Math.round(innerHeight / 2)) + 'px' : '0px' })
      observers.set(offset, reveal)
      return reveal
    }
    document.querySelectorAll('[data-reveal], [data-element-trigger="scroll"]').forEach((element) =>
      observerFor(Number(element.dataset.animationOffset) || 0).observe(element))
  }

  function updateScroll() {
    if (timeline) {
      const box = timeline.getBoundingClientRect()
      const progress = Math.max(0, Math.min(1, (innerHeight * .85 - box.top) / Math.max(box.height, 1)))
      timeline.style.setProperty('--timeline-progress', (motion === 'none' || reduced.matches ? 1 : progress).toString())
    }
    const current = [...sectionLinks].reverse().find((link) => {
      const section = document.getElementById(link.hash.slice(1))
      return section && section.getBoundingClientRect().top < innerHeight * .52
    })
    sectionLinks.forEach((link) => { if (link === current) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current') })
  }
  window.addEventListener('scroll', updateScroll, { passive: true })
  window.addEventListener('resize', updateScroll)
  reduced.addEventListener('change', updateScroll)
  updateScroll()

  main.querySelectorAll('[data-copy]').forEach((copy) => {
    copy.hidden = false
    copy.addEventListener('click', async () => {
      const status = copy.parentElement.querySelector('[data-copy-status]')
      try {
        await navigator.clipboard.writeText(copy.dataset.copy)
        status.textContent = 'Email address copied.'
        copy.textContent = 'Copied'
        setTimeout(() => { copy.textContent = 'Copy email' }, 1800)
      } catch {
        const range = document.createRange()
        const selection = window.getSelection()
        range.selectNodeContents(copy.previousElementSibling)
        selection?.removeAllRanges()
        selection?.addRange(range)
        status.textContent = 'Email address selected. Use your copy shortcut.'
      }
    })
  })

  document.querySelectorAll('form.pf-form').forEach((form) => {
    const submit = form.querySelector('button[type="submit"]')
    const endpoint = form.dataset.endpoint
    const status = form.querySelector('[data-form-status]')
    if (!submit || !status) return
    form.addEventListener('submit', async (event) => {
      event.preventDefault()
      if (!endpoint || submit.disabled) return
      submit.disabled = true
      const quoteControls = [...form.querySelectorAll('[data-quote-back], [data-quote-next]')]
      quoteControls.forEach((button) => { button.disabled = true })
      form.dataset.submissionState = 'sending'
      submit.setAttribute('aria-busy', 'true')
      status.textContent = form.dataset.sending || 'Sending…'
      try {
        const values = new FormData(form)
        const photo = form.querySelector('[data-quote-photo]')
        if (photo && !photo.files.length) values.delete(photo.name)
        const local = form.hasAttribute('data-local-form')
        const headers = {}
        if (local) {
          const tokenResponse = await fetch(endpoint + '/token', { credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000) })
          if (!tokenResponse.ok) throw new Error('Form verification could not start.')
          const { token } = await tokenResponse.json()
          if (typeof token !== 'string') throw new Error('Form verification could not start.')
          headers['X-ReuseMe-Form-Token'] = token
        }
        const response = await fetch(endpoint, {
          method: 'POST', body: form.hasAttribute('data-form-multipart') ? values : new URLSearchParams(values), credentials: local ? 'same-origin' : 'omit', redirect: 'error', headers,
          signal: AbortSignal.timeout(15000),
        })
        if (!response.ok) throw new Error('Form request failed.')
        form.dataset.submissionState = 'success'
        status.textContent = form.dataset.success || 'Message sent.'
        form.reset()
        if (form.hasAttribute('data-waitlist-confetti')) form.dispatchEvent(new Event('reuseme:form-success'))
      } catch {
        form.dataset.submissionState = 'error'
        status.textContent = form.dataset.error || 'The message could not be sent.'
      } finally {
        submit.disabled = false
        quoteControls.forEach((button) => { button.disabled = false })
        submit.removeAttribute('aria-busy')
      }
    })
    submit.disabled = !endpoint
  })
  return true
}

if (!startPortfolio() && document.body.classList.contains('pf-site')) {
  const observer = new MutationObserver(() => { if (startPortfolio()) observer.disconnect() })
  const root = document.getElementById('root')
  if (root) observer.observe(root, { childList: true, subtree: true })
}

function startCatalogDialogs() {
  const openers = new WeakMap()
  document.querySelectorAll('[data-catalog-dialog]').forEach((dialog) => {
    dialog.querySelector('[data-catalog-close]').addEventListener('click', () => dialog.close())
    dialog.addEventListener('close', () => openers.get(dialog)?.focus({ preventScroll: true }))
  })
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-catalog-open]')
    const dialog = button && document.getElementById(button.dataset.catalogOpen)
    if (!(dialog instanceof HTMLDialogElement) || dialog.open) return
    event.preventDefault()
    if (dialog.closest('[data-catalog-page-hidden]')) {
      document.dispatchEvent(new CustomEvent('reuseme:reveal-item', { detail: dialog }))
    }
    openers.set(dialog, button)
    dialog.showModal()
    dialog.dispatchEvent(new CustomEvent('reuseme:dialog-opened', { bubbles: true, detail: button }))
  })
}

function startClickAnimations(reduced) {
  function play(event) {
    if (reduced.matches || document.body.dataset.motion === 'none') return
    const target = event.target.closest('[data-element-trigger="click"]')
    if (!target || (event.type === 'keydown' && (event.key !== 'Enter' || event.target !== target ||
      target.matches('a, button, input, summary')))) return
    target.classList.remove('element-entered')
    void target.offsetWidth
    target.classList.add('element-entered')
  }
  document.addEventListener('click', play)
  document.addEventListener('keydown', play)
}

function startCatalogLists() {
  const paged = document.body.dataset.siteLayout === 'pages'
  document.querySelectorAll('[data-catalog-list]').forEach((list) => {
    const items = () => [...list.querySelectorAll('[data-catalog-item]')].filter((item) => item.closest('[data-catalog-list]') === list)
    const size = Number(list.closest('[data-catalog-size]')?.dataset.catalogSize) || 6
    if (items().length <= size) return
    const category = (item) => item.getAttribute('data-catalog-category') ?? item.querySelector('[data-catalog-category]')?.getAttribute('data-catalog-category') ?? ''
    const categories = [...new Set(items().map(category).filter(Boolean))]
    const controls = document.createElement('div')
    controls.className = 'catalog-list-controls'
    const status = document.createElement('p')
    status.setAttribute('role', 'status')
    const navigation = document.createElement('nav')
    navigation.setAttribute('aria-label', paged ? 'Pages of results' : 'Browse more results')
    let filter = ''
    let current = 0
    const select = paged && list.dataset.catalogList !== 'filtered' && categories.length > 1 ? document.createElement('select') : undefined
    if (select) {
      const label = document.createElement('label')
      label.textContent = 'Filter by category '
      select.add(new Option('All categories', ''))
      categories.forEach((value) => select.add(new Option(value, value)))
      select.addEventListener('change', () => { filter = select.value; current = 0; render() })
      label.append(select)
      controls.append(label)
    }
    controls.append(navigation, status)
    if (list.matches('[data-cl-carousel], [data-ph-gallery]')) list.append(controls)
    else list.after(controls)
    function render(focus) {
      const all = items()
      const eligible = all.filter((item) => !item.hidden && (!filter || category(item) === filter))
      const pages = Math.ceil(eligible.length / size)
      current = Math.min(current, Math.max(0, pages - 1))
      const start = paged ? current * size : 0
      const end = Math.min((current + 1) * size, eligible.length)
      const visible = new Set(eligible.slice(start, end))
      all.forEach((item) => item.toggleAttribute('data-catalog-page-hidden', !visible.has(item)))
      status.textContent = eligible.length ? 'Showing ' + (start + 1) + '–' + end + ' of ' + eligible.length : 'No matching items.'
      navigation.replaceChildren()
      if (paged && pages > 1) {
        for (let i = 0; i < pages; i++) {
          const button = document.createElement('button')
          button.type = 'button'
          button.textContent = String(i + 1)
          button.setAttribute('aria-label', 'Page ' + (i + 1))
          if (i === current) button.setAttribute('aria-current', 'page')
          button.addEventListener('click', () => { current = i; render(i) })
          navigation.append(button)
        }
      } else if (!paged && end < eligible.length) {
        const button = document.createElement('button')
        button.type = 'button'
        button.textContent = 'Load more'
        button.addEventListener('click', () => { current++; render(0) })
        navigation.append(button)
      }
      if (focus !== undefined) {
        const next = navigation.children[focus] || eligible[start]
        if (next) {
          if (!next.matches('button')) next.tabIndex = -1
          next.focus({preventScroll:true})
        }
      }
      document.dispatchEvent(new Event('cataloglistchange'))
    }
    if (list.dataset.catalogList === 'filtered') {
      const observer = new MutationObserver(() => { current = 0; render() })
      items().forEach((item) => observer.observe(item, { attributes:true, attributeFilter:['hidden'] }))
    }
    document.addEventListener('catalogorderchange', () => render())
    render()
  })
}

function startCatalogAmbient() {
  if (document.body.dataset.ambient !== 'aurora' || document.body.dataset.motion === 'none') return
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'catalog-ambient-toggle'
  button.textContent = 'Pause background motion'
  button.setAttribute('aria-pressed', 'false')
  document.querySelector('footer')?.append(button)
  button.addEventListener('click', () => {
    const paused = button.getAttribute('aria-pressed') !== 'true'
    button.setAttribute('aria-pressed', String(paused))
    button.textContent = paused ? 'Resume background motion' : 'Pause background motion'
    document.body.toggleAttribute('data-ambient-paused', paused)
  })
}

function startCatalogNav() {
  const sectionLinks = [...document.querySelectorAll('[data-cl-active-section][href^="#"]')].map((link) =>
    [link, document.getElementById(link.getAttribute('href').slice(1))]).filter(([, section]) => section)
  if (sectionLinks.length) {
    let scheduled = false
    const markCurrent = () => {
      let current
      for (const pair of sectionLinks) {
        const top = pair[1].getBoundingClientRect().top
        if (top <= innerHeight * .32 && (!current || top >= current[1].getBoundingClientRect().top)) current = pair
      }
      sectionLinks.forEach(([link]) => {
        if (link === current?.[0]) link.setAttribute('aria-current', 'location')
        else if (document.body.dataset.siteLayout === 'pages') link.setAttribute('aria-current', 'page')
        else link.removeAttribute('aria-current')
      })
      scheduled = false
    }
    addEventListener('scroll', () => {
      if (!scheduled) { scheduled = true; requestAnimationFrame(markCurrent) }
    }, { passive: true })
    markCurrent()
  }
}
