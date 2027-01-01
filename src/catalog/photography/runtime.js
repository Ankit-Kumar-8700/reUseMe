function initPhotoCarousel(carousel, reduced) {
  const slides = [...carousel.querySelectorAll(':scope > .ph-slides > [data-ph-slide]')]
  const segments = [...carousel.querySelectorAll('[data-ph-slide-to]')]
  const play = carousel.querySelector('[data-ph-play]')
  const previous = carousel.querySelector('[data-ph-prev]')
  const next = carousel.querySelector('[data-ph-next]')
  if (slides.length < 2) return
  const interval = Math.max(3000, Number(carousel.dataset.interval) * 1000 || 7000)
  const loop = carousel.dataset.loop !== 'false'
  let index = 0
  let paused = carousel.dataset.auto !== 'true'
  let hovering = false
  let focused = false
  let timer
  carousel.style.setProperty('--ph-interval', interval + 'ms')
  function schedule() {
    clearTimeout(timer)
    const playing = !paused && !reduced.matches && document.body.dataset.motion !== 'none' &&
      !hovering && !focused && !document.hidden && (loop || index < slides.length - 1)
    carousel.toggleAttribute('data-playing', playing)
    if (playing) timer = setTimeout(() => show(index + 1), interval)
    if (play) {
      play.hidden = reduced.matches || document.body.dataset.motion === 'none'
      play.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow')
      play.textContent = paused ? '▶' : 'Ⅱ'
    }
  }
  function show(target) {
    index = loop ? (target + slides.length) % slides.length : Math.max(0, Math.min(slides.length - 1, target))
    slides.forEach((slide, i) => {
      const active = i === index
      slide.classList.toggle('is-active', active)
      slide.inert = !active
      slide.setAttribute('aria-hidden', String(!active))
    })
    segments.forEach((segment, i) => segment.setAttribute('aria-current', String(i === index)))
    if (previous) previous.disabled = !loop && index === 0
    if (next) next.disabled = !loop && index === slides.length - 1
    schedule()
  }
  segments.forEach((button, i) => button.addEventListener('click', () => show(i)))
  previous?.addEventListener('click', () => show(index - 1))
  next?.addEventListener('click', () => show(index + 1))
  play?.addEventListener('click', () => { paused = !paused; schedule() })
  carousel.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') { hovering = true; schedule() } })
  carousel.addEventListener('pointerleave', () => { hovering = false; schedule() })
  carousel.addEventListener('focusin', () => { focused = true; schedule() })
  carousel.addEventListener('focusout', (event) => { focused = carousel.contains(event.relatedTarget); schedule() })
  document.addEventListener('visibilitychange', schedule)
  reduced.addEventListener('change', schedule)
  if (window.parent !== window) window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.data?.type !== 'reuseme:selection') return
    const i = slides.findIndex((slide) => [...slide.querySelectorAll('[data-studio-element]')].some((node) => node.dataset.studioElement === event.data.element))
    if (i >= 0) show(i)
  })
  show(0)
}

function initPhotoLightbox(reduced) {
  const dialog = document.createElement('dialog')
  dialog.className = 'ph-lightbox'
  dialog.setAttribute('aria-label', 'Photograph viewer')
  dialog.innerHTML = '<div class="ph-lightbox-head"><span data-counter></span><button type="button" data-close aria-label="Close photograph">×</button></div><div class="ph-lightbox-picture"><button type="button" data-prev aria-label="Previous image">←</button><img alt=""><button type="button" data-next aria-label="Next image">→</button></div><p data-caption></p>'
  document.body.append(dialog)
  const picture = dialog.querySelector('img')
  const counter = dialog.querySelector('[data-counter]')
  const caption = dialog.querySelector('[data-caption]')
  let items = []
  let index = 0
  let opener
  let startX
  function show(step = 0) {
    index = (index + step + items.length) % items.length
    const item = items[index].querySelector('img')
    picture.src = item.currentSrc || item.src
    picture.alt = item.alt
    caption.textContent = items[index].querySelector('strong')?.textContent ?? ''
    counter.textContent = (index + 1) + ' / ' + items.length
    dialog.querySelector('[data-prev]').hidden = items.length === 1
    dialog.querySelector('[data-next]').hidden = items.length === 1
  }
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-ph-lightbox]')
    if (!button || !button.querySelector('img')) return
    const item = button.closest('[data-ph-item]')
    const group = item.closest('[data-ph-gallery], .ph-masonry') ?? item.parentElement
    items = [...group.querySelectorAll('[data-ph-item]:not([hidden])')].filter((entry) => entry.querySelector('img'))
    index = items.indexOf(item)
    if (index < 0) return
    opener = button
    show()
    dialog.showModal()
    if (item.dataset.lightboxMotion !== 'false' && !reduced.matches && document.body.dataset.motion !== 'none' && picture.animate) {
      const origin = button.getBoundingClientRect()
      const target = picture.getBoundingClientRect()
      if (target.width && target.height) picture.animate([
        { transform: `translate(${origin.left + origin.width / 2 - target.left - target.width / 2}px, ${origin.top + origin.height / 2 - target.top - target.height / 2}px) scale(${Math.min(.8, origin.width / target.width)})` },
        { transform: 'none' },
      ], { duration: Math.min(2000, Math.max(100, Number(item.dataset.lightboxDuration) || 280)), easing: 'ease-out' })
    }
    dialog.querySelector('[data-close]').focus()
  })
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close())
  dialog.querySelector('[data-prev]').addEventListener('click', () => show(-1))
  dialog.querySelector('[data-next]').addEventListener('click', () => show(1))
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }))
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close() })
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') show(-1)
    if (event.key === 'ArrowRight') show(1)
  })
  dialog.addEventListener('touchstart', (event) => { startX = event.changedTouches[0]?.clientX }, { passive: true })
  dialog.addEventListener('touchend', (event) => {
    const distance = event.changedTouches[0].clientX - startX
    if (Math.abs(distance) > 45 && items.length > 1) show(distance > 0 ? -1 : 1)
    startX = undefined
  }, { passive: true })
}

function startPhotography() {
  if (!document.body.matches('.ph-site, .dev-site') || !document.getElementById('content')) return false
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  document.querySelectorAll('.ph-nav').forEach((nav) => {
    const dialog = nav.querySelector(':scope > dialog')
    const open = nav.querySelector('[data-ph-menu-open]')
    const close = dialog?.querySelector('[data-ph-menu-close]')
    if (!dialog || !open || !close) return
    open.addEventListener('click', () => {
      const button = open.getBoundingClientRect()
      dialog.style.setProperty('--ph-menu-x', button.left + button.width / 2 + 'px')
      dialog.style.setProperty('--ph-menu-y', button.top + button.height / 2 + 'px')
      dialog.showModal()
      open.setAttribute('aria-expanded', 'true')
      close.focus()
    })
    close.addEventListener('click', () => dialog.close())
    dialog.addEventListener('click', (event) => { if (event.target.closest('nav a')) dialog.close() })
    dialog.addEventListener('close', () => { open.setAttribute('aria-expanded', 'false'); open.focus({ preventScroll: true }) })
  })
  document.querySelectorAll('[data-ph-carousel]').forEach((carousel) => initPhotoCarousel(carousel, reduced))
  document.querySelectorAll('[data-ph-gallery]').forEach((gallery) => {
    const filters = gallery.querySelector('[data-ph-filters]')
    const items = [...gallery.querySelectorAll('[data-ph-item]:not([hidden])')].filter((item) => item.closest('[data-ph-gallery]') === gallery)
    const categories = [...new Set(items.map((item) => item.dataset.category.trim()).filter(Boolean))]
    const choices = [gallery.dataset.allLabel, ...categories]
    const empty = gallery.querySelector('[data-ph-gallery-empty]')
    const duration = Math.min(2000, Math.max(100, Number(gallery.dataset.filterDuration) || 250))
    let request = 0
    const animations = new Set()
    function animate(item, frames) {
      const animation = item.animate(frames, { duration, easing: 'ease-out', fill: 'both' })
      animations.add(animation)
      return animation
    }
    choices.forEach((label, index) => {
      const chip = document.createElement('button')
      chip.type = 'button'
      chip.textContent = label
      chip.setAttribute('aria-pressed', String(!index))
      chip.addEventListener('click', async () => {
        const current = ++request
        animations.forEach((animation) => animation.cancel())
        animations.clear()
        const wanted = new Set(items.filter((item) => !index || item.dataset.category.trim() === label))
        const before = new Map(items.filter((item) => !item.hidden).map((item) => [item, item.getBoundingClientRect()]))
        const motion = gallery.dataset.filterMotion !== 'false' && !reduced.matches &&
          document.body.dataset.motion !== 'none' && typeof gallery.animate === 'function'
        Array.from(filters.children).forEach((child) => child.setAttribute('aria-pressed', String(child === chip)))
        const outgoing = []
        for (const item of items) {
          item.inert = !wanted.has(item)
          if (motion && before.has(item) && !wanted.has(item)) {
            outgoing.push(animate(item, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: .86 }]))
          }
        }
        if (outgoing.length) await Promise.allSettled(outgoing.map((animation) => animation.finished))
        if (current !== request) return
        for (const item of items) item.hidden = !wanted.has(item)
        for (const animation of outgoing) { animation.cancel(); animations.delete(animation) }
        empty.hidden = wanted.size > 0
        if (!motion) return
        for (const item of wanted) {
          const from = before.get(item)
          const to = item.getBoundingClientRect()
          if (from && from.left === to.left && from.top === to.top) continue
          const animation = animate(item, from
            ? [{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px)` }, { transform: 'none' }]
            : [{ opacity: 0, scale: .95 }, { opacity: 1, scale: 1 }])
          animation.finished.then(() => {
            animations.delete(animation)
            animation.cancel()
          }, () => {})
        }
      })
      filters.append(chip)
    })
    empty.hidden = items.length > 0
  })
  if (document.querySelector('[data-ph-lightbox]')) initPhotoLightbox(reduced)
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
        target.classList.add('is-visible')
        observer.unobserve(target)
      })
    }, { threshold: .12 })
    document.querySelectorAll('.ph-story-rows .ph-photo, [data-ph-quote], .ph-gallery-item').forEach((node) => observer.observe(node))
    document.querySelectorAll('[data-ph-quote]').forEach((quote) => [...quote.children]
      .forEach((word, index) => word.style.setProperty('--ph-delay', Math.min(30, index) * Number(quote.dataset.phQuote) + 'ms')))
  }
  document.querySelectorAll('form[data-ph-booking]').forEach((form) => {
    const submit = form.querySelector('[type="submit"]')
    const status = form.querySelector('[data-ph-form-status]')
    if (!submit || !status) return
    submit.disabled = !form.dataset.endpoint
    form.addEventListener('submit', async (event) => {
      event.preventDefault()
      if (submit.disabled || !form.dataset.endpoint) return
      submit.disabled = true
      status.textContent = 'Sending…'
      try {
        const response = await fetch(form.dataset.endpoint, {
          method: 'POST', body: new URLSearchParams(new FormData(form)), credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(15000),
        })
        if (!response.ok) throw new Error('Enquiry failed')
        status.textContent = form.dataset.success || 'Your enquiry was sent.'
        form.reset()
      } catch {
        status.textContent = form.dataset.error || 'The enquiry could not be sent.'
      } finally { submit.disabled = false }
    })
  })
  return true
}

if (!startPhotography() && document.body.matches('.ph-site, .dev-site')) {
  const root = document.getElementById('root')
  if (root) {
    const observer = new MutationObserver(() => { if (startPhotography()) observer.disconnect() })
    observer.observe(root, { childList: true, subtree: true })
  }
}
