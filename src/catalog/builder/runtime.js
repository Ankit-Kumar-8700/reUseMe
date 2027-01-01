function startBuilderCart(seed) {
  const products = new Map(JSON.parse(seed.dataset.builderCatalog).map((product) => [product.id, product]))
  const storageKey = 'reuseme:cart:' + ([...products.keys()][0] || 'empty')
  const demo = location.href.startsWith('about:srcdoc')
  const money = new Intl.NumberFormat('en', { style: 'currency', currency: seed.dataset.currency })
  const panels = [...document.querySelectorAll('[data-builder-cart]')]
  const animatedCart = () => !matchMedia('(prefers-reduced-motion: reduce)').matches &&
    document.body.dataset.motion !== 'none' && !document.body.hasAttribute('data-decorative-paused')
  let toast
  let toastTimer
  function announce(message) {
    if (!toast) {
      toast = document.createElement('div')
      toast.className = 'store-toast'
      toast.setAttribute('role', 'status')
      document.body.append(toast)
    }
    toast.textContent = message
    toast.hidden = false
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { toast.hidden = true }, 3500)
  }
  function fly(button, image) {
    const badge = [...document.querySelectorAll('[data-cart-count]')].find((node) => node.getClientRects().length)
    const media = button.closest('[data-store-product]')?.querySelector('img')
    if (!badge || !media || !image || !animatedCart() || button.closest('[data-store-quick-motion=false]') ||
        badge.closest('[data-cart-motion=false]')) return
    const from = media.getBoundingClientRect()
    const to = badge.getBoundingClientRect()
    if (from.bottom <= 0 || to.bottom <= 0 || to.top >= innerHeight || !from.width) return
    const copy = document.createElement('img')
    copy.src = image
    copy.alt = ''
    copy.className = 'store-flying-product'
    copy.setAttribute('aria-hidden', 'true')
    copy.style.left = (from.left + from.width / 2 - 26) + 'px'
    copy.style.top = (from.top + from.height / 2 - 26) + 'px'
    document.body.append(copy)
    const x = to.left + to.width / 2 - (from.left + from.width / 2)
    const y = to.top + to.height / 2 - (from.top + from.height / 2)
    copy.animate([{ transform: 'scale(1)' }, { transform: `translate(${x}px,${y}px) scale(.2)`, opacity: 0 }],
      { duration: (Number(button.closest('[data-store-product]')?.dataset.storeMotionTime) || 260) * 2,
        easing: 'cubic-bezier(.22,.75,.3,1)' }).finished.then(() => copy.remove(), () => copy.remove())
  }
  const amount = (cents) => money.format(cents / 100)
  const clean = (values) => new Map(Array.isArray(values) ? values.filter((entry) =>
    Array.isArray(entry) && products.has(entry[0]) && Number.isInteger(entry[1]) && entry[1] >= 1 && entry[1] <= 99) : [])
  let cart = new Map()
  if (!demo) {
    try { cart = clean(JSON.parse(sessionStorage.getItem(storageKey) || '[]')) } catch { /* Use memory when storage is unavailable. */ }
  } else {
    window.addEventListener('message', (event) => {
      if (event.source !== parent || event.data?.type !== 'reuseme:cart-state') return
      cart = clean(event.data.entries)
      render()
    })
  }
  function change(id, quantity) {
    if (!products.has(id) || !Number.isInteger(quantity)) return
    if (quantity <= 0) cart.delete(id)
    else cart.set(id, Math.min(quantity, 99))
    const entries = [...cart]
    if (demo) parent.postMessage({ type: 'reuseme:cart-change', entries }, '*')
    else {
      try { sessionStorage.setItem(storageKey, JSON.stringify(entries)) } catch { /* Continue with memory. */ }
    }
    render(id)
  }
  function render(focus) {
    for (const panel of panels) {
      const active = document.activeElement
      const restore = panel.contains(active) && active?.dataset.product === focus
      const lines = panel.querySelector('[data-cart-lines]')
      lines.replaceChildren()
      let total = 0
      let count = 0
      let focusControl
      for (const [id, quantity] of cart) {
        const { name, price, image, base } = products.get(id)
        const row = document.createElement('div')
        row.className = 'builder-cart-row'
        const source = image || products.get(base)?.image
        if (source) {
          const photo = new Image(56, 56)
          photo.alt = ''
          photo.loading = 'lazy'
          photo.src = source
          row.append(photo)
        }
        const description = document.createElement('span')
        description.textContent = name + ' · ' + amount(price * quantity)
        if (panel.hasAttribute('data-checkout-summary')) {
          row.append(description, document.createTextNode('Quantity ' + quantity))
          lines.append(row)
          total += price * quantity
          count += quantity
          continue
        }
        const input = document.createElement('input')
        input.type = 'number'
        input.min = '1'
        input.max = '99'
        input.value = String(quantity)
        input.dataset.product = id
        input.dataset.cartControl = 'quantity'
        input.setAttribute('aria-label', 'Quantity for ' + name)
        input.addEventListener('change', () => {
          if (!input.validity.valid || !Number.isInteger(input.valueAsNumber)) { input.value = String(quantity); return }
          change(id, input.valueAsNumber)
        })
        const quantityControls = document.createElement('div')
        quantityControls.className = 'store-cart-quantity'
        for (const [offset, word] of [[-1, 'Decrease'], [1, 'Increase']]) {
          const step = document.createElement('button')
          step.type = 'button'
          step.textContent = offset < 0 ? '−' : '+'
          step.dataset.product = id
          step.dataset.cartControl = word
          step.disabled = offset < 0 ? quantity <= 1 : quantity >= 99
          step.setAttribute('aria-label', word + ' quantity for ' + name)
          step.addEventListener('click', () => change(id, quantity + offset))
          if (offset > 0) quantityControls.append(input)
          quantityControls.append(step)
          if (id === focus && active?.dataset.cartControl === word && !step.disabled) focusControl = step
        }
        const remove = document.createElement('button')
        remove.type = 'button'
        remove.textContent = 'Remove'
        remove.dataset.product = id
        remove.setAttribute('aria-label', 'Remove ' + name)
        remove.addEventListener('click', () => {
          if (!animatedCart() || panel.dataset.cartMotion === 'false') { change(id, 0); return }
          remove.disabled = true
          const height = row.getBoundingClientRect().height
          row.animate([{ opacity: 1, maxHeight: height + 'px' }, { opacity: 0, maxHeight: '0px', paddingBlock: '0' }],
            { duration: Number(panel.dataset.storeMotionTime) || 180, easing: 'ease-in', fill: 'forwards' }).finished.then(() => change(id, 0), () => change(id, 0))
        })
        row.append(description, quantityControls, remove)
        lines.append(row)
        if (id === focus && !focusControl) focusControl = input
        total += price * quantity
        count += quantity
      }
      const badge = panel.querySelector('[data-cart-count]')
      if (badge && badge.textContent !== String(count)) {
        badge.textContent = String(count)
        if (focus && animatedCart() && panel.dataset.cartMotion !== 'false') {
          badge.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.27)' }, { transform: 'scale(1)' }], Number(panel.dataset.storeMotionTime) || 250)
        }
      }
      panel.querySelector('[data-cart-total]').textContent = amount(total)
      panel.querySelector('[data-cart-empty]').hidden = count !== 0
      const checkout = panel.querySelector('[data-store-checkout]')
      if (checkout) checkout.disabled = !count
      if (restore) (focusControl ?? lines.querySelector('input') ?? panel.querySelector('[data-catalog-close], a[href]'))?.focus()
    }
  }
  document.querySelectorAll('[data-builder-add]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.builderAdd
      const product = products.get(id)
      if (!product) return
      const quantity = cart.get(id) ?? 0
      const input = button.closest('[data-store-product]')?.querySelector('[data-store-quantity]')
      if (input && (!input.reportValidity() || !Number.isInteger(input.valueAsNumber))) return
      const next = Math.min(99, quantity + (input?.valueAsNumber ?? 1))
      if (next !== quantity) change(id, next)
      const status = button.nextElementSibling
      const message = quantity === next ? 'The quantity limit is 99.' : 'Added to cart. Quantity ' + next + '.'
      if (button.closest('[data-store-product]')) {
        announce(message)
        if (next !== quantity) {
          fly(button, product.image || products.get(product.base)?.image)
          const card = button.closest('[data-store-add-motion],[data-store-add-bounce]')
          if (card && animatedCart() && card.dataset.storeQuickMotion !== 'false') {
            const frames = card.dataset.storeAddMotion === 'tada'
              ? [{ scale: '1' }, { scale: '.95', rotate: '-4deg' }, { scale: '1.1', rotate: '6deg' }, { scale: '1.09', rotate: '-6deg' }, { scale: '1' }]
              : [{ scale: '1' }, { scale: '.93' }, { scale: '1.06' }, { scale: '1' }]
            button.animate(frames, {
              duration: Number(card.dataset.storeMotionTime) || 300, easing: 'ease-out',
            })
          }
        }
      } else if (status) status.textContent = message
    })
  })
  for (const button of document.querySelectorAll('[data-store-checkout]')) {
    button.addEventListener('click', () => {
      if (!cart.size) return
      const result = button.nextElementSibling
      result.textContent = result.dataset.confirmation
    })
  }
  render()
}

function startBuilder() {
  const root = document.querySelector('.builder-site :is(#content,[data-shared-catalog-content])')
  if (!root) return false
  const site = root.closest('.builder-site')
  startDownloadElements()
  startFashionElements()
  startGroceryElements()
  startStaySearch(root)
  startPhotoParallaxFallback(root)
  startWeekSchedules(site)
  startBuilderLightboxes(root)
  startLibraryVariants(site)
  startLibraryLayouts(root)
  startLibraryOverlays(root)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const motion = () => !reduced.matches && document.body.dataset.motion !== 'none'
  const catalog = root.querySelector('[data-builder-catalog]')
  if (catalog) startBuilderCart(catalog)

  root.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const link = event.target.closest('a[data-request-field][href^="#"]:not([data-page])')
    if (!link) return
    const section = document.getElementById(link.getAttribute('href').slice(1))
    const field = section?.querySelector('form')?.elements.namedItem(link.dataset.requestField)
    if (!(field instanceof HTMLTextAreaElement || (field instanceof HTMLInputElement && field.type === 'text')) ||
        field.disabled || field.readOnly || !field.getClientRects().length) return
    const item = link.dataset.requestItem.trim().replace(/\s+/g, ' ')
    const previous = field.value
    const separator = previous && !previous.endsWith('\n') ? (field instanceof HTMLTextAreaElement ? '\n' : ', ') : ''
    const next = previous + separator + item
    if (item && !previous.split(field instanceof HTMLTextAreaElement ? '\n' : ', ').some((line) => line.trim() === item) &&
        (field.maxLength === -1 || next.length <= field.maxLength)) {
      field.value = next
      field.dispatchEvent(new Event('input', { bubbles: true }))
    }
    requestAnimationFrame(() => field.focus({ preventScroll: true }))
  })

  document.querySelectorAll('[data-builder-carousel]').forEach((carousel) => {
    const track = carousel.querySelector('.builder-slides')
    const allSlides = [...track.children]
    let slides = allSlides
    const actions = carousel.querySelector('.builder-carousel-actions')
    const progress = carousel.querySelector('.builder-quote-progress')
    const interval = Math.max(2, Number(carousel.dataset.interval)) * 1000
    const center = carousel.hasAttribute('data-center-carousel')
    const multiCard = carousel.hasAttribute('data-timed-carousel')
    const timed = center || multiCard
    const dots = []
    const segmented = carousel.hasAttribute('data-store-promotions') || carousel.hasAttribute('data-scenic-progress')
    if (segmented) carousel.style.setProperty('--builder-cycle', interval + 'ms')
    const canFade = carousel.dataset.fade === 'true'
    let fade = false
    if (canFade && !carousel.hasAttribute('data-library-carousel-deck')) {
      carousel.style.setProperty('--builder-slide-duration', (carousel.dataset.smooth === 'true' ? Number(carousel.dataset.duration) : 0) + 'ms')
    }
    let current = 0
    let timer
    let traveling
    let clockStarted
    let elapsed = 0
    let pointerDown = false
    let playing = carousel.dataset.auto === 'true'
    const loop = carousel.dataset.loop === 'true'
    const scrollLimit = () => track.scrollWidth - track.clientWidth
    const offset = (slide) => {
      const start = slide.offsetLeft - slides[0].offsetLeft
      return multiCard ? Math.min(start, scrollLimit()) : start
    }
    const lastSlide = () => {
      if (!slides.length) return 0
      if (fade) return slides.length - 1
      const limit = scrollLimit()
      return slides.reduce((last, slide, index) => {
        const distance = offset(slide)
        const reachable = multiCard ? distance > offset(slides[last]) + 1 : distance <= limit + 1
        return reachable ? index : last
      }, 0)
    }
    const auto = (reset = false) => {
      clearTimeout(timer)
      const active = playing && slides.length > 1 && motion() && !document.hidden && !carousel.matches(':hover, :focus-within') &&
        !document.body.hasAttribute('data-decorative-paused') && !pointerDown && (!multiCard || scrollLimit() > 1)
      if (timed) {
        if (clockStarted !== undefined) elapsed += performance.now() - clockStarted
        if (reset === true) elapsed = 0
        clockStarted = undefined
        const bar = progress?.firstElementChild
        if (bar) {
          bar.style.transition = 'none'
          bar.style.transform = 'scaleX(' + Math.min(1, elapsed / interval) + ')'
        }
        if (active) {
          const remaining = Math.max(0, interval - elapsed)
          if (bar) {
            void bar.offsetWidth
            bar.style.transition = `transform ${remaining}ms linear`
            bar.style.transform = 'scaleX(1)'
          }
          clockStarted = performance.now()
          timer = setTimeout(() => { go(current + 1, true); auto(true) }, remaining)
        }
        return
      }
      if (segmented) {
        dots.forEach((dot) => dot.removeAttribute('data-progress-running'))
        if (active && dots[current]) {
          void dots[current].offsetWidth
          dots[current].setAttribute('data-progress-running', '')
        }
      }
      if (progress) {
        progress.removeAttribute('data-progress-running')
        progress.style.setProperty('--builder-cycle', interval + 'ms')
        if (active) {
          void progress.offsetWidth
          progress.setAttribute('data-progress-running', '')
        }
      }
      if (active) {
        timer = setTimeout(() => { go(current + 1, true); auto() }, interval)
      }
    }
    function button(label, text, action) {
      const control = document.createElement('button')
      control.type = 'button'
      control.setAttribute('aria-label', label)
      control.textContent = text
      control.addEventListener('click', action)
      actions.append(control)
      return control
    }
    const sync = (index) => {
      current = index
      dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === current)))
      if (center) allSlides.forEach((slide) => slide.toggleAttribute('data-center-current', slide === slides[current]))
      if (segmented) allSlides.forEach((slide) => slide.toggleAttribute('data-carousel-current', slide === slides[current]))
      if (canFade) allSlides.forEach((slide) => {
        slide.inert = fade && slide !== slides[current]
        if (fade) slide.setAttribute('aria-hidden', String(slide !== slides[current]))
        else slide.removeAttribute('aria-hidden')
      })
    }
    function stopTravel() {
      if (traveling === undefined) return
      cancelAnimationFrame(traveling)
      traveling = undefined
      carousel.removeAttribute('data-center-scrolling')
    }
    function moveTimedSlide(destination) {
      stopTravel()
      const start = track.scrollLeft
      if (!motion() || carousel.dataset.smooth !== 'true' || Math.abs(start - destination) < 1 ||
          document.body.hasAttribute('data-decorative-paused')) {
        track.scrollTo({ left: destination, behavior: 'instant' })
        return
      }
      const duration = Number(carousel.dataset.duration) || 800
      const curve = carousel.dataset.centerEasing
      const easeOut = (value) => 1 - (1 - value) ** 3
      const ease = {
        ease: (value) => 1 - (1 - value) ** 2,
        'ease-in-out': (value) => value * value * (3 - 2 * value),
        'ease-out': easeOut,
        linear: (value) => value,
      }[curve] ?? easeOut
      const startTime = performance.now()
      carousel.setAttribute('data-center-scrolling', '')
      function move(now) {
        const time = Math.max(0, Math.min(1, (now - startTime) / duration))
        if (!motion() || document.body.hasAttribute('data-decorative-paused') || time >= 1) {
          track.scrollTo({ left: destination, behavior: 'instant' })
          stopTravel()
          return
        }
        const eased = ease(time)
        track.scrollTo({ left: start + (destination - start) * eased, behavior: 'instant' })
        traveling = requestAnimationFrame(move)
      }
      traveling = requestAnimationFrame(move)
    }
    function go(index, automatic = false) {
      const maxIndex = lastSlide()
      if (!maxIndex) return
      if (index > maxIndex && automatic && !loop) {
        playing = false
        updatePlay()
        auto()
      }
      const next = loop ? (index + maxIndex + 1) % (maxIndex + 1) : Math.min(maxIndex, Math.max(index, 0))
      sync(next)
      if (timed) moveTimedSlide(offset(slides[next]))
      else if (!fade) track.scrollTo({ left: offset(slides[next]), behavior: motion() && carousel.dataset.smooth === 'true' ? 'smooth' : 'instant' })
      if (!automatic) auto(true)
    }
    if (carousel.dataset.arrows === 'true') {
      button('Previous slide', '←', () => go(current - 1))
      button('Next slide', '→', () => go(current + 1))
    }
    if (carousel.dataset.dots === 'true') allSlides.forEach((_, index) => {
      const dot = button('Show slide ' + (index + 1), String(index + 1), () => go(index))
      dots.push(dot)
    })
    const play = carousel.dataset.play === 'true' && carousel.dataset.auto === 'true'
      ? button('Pause carousel', 'Pause', () => { playing = !playing; updatePlay(); auto() }) : undefined
    function updatePlay() {
      if (!play) return
      carousel.toggleAttribute('data-carousel-paused', !playing)
      play.textContent = playing ? 'Pause' : 'Play'
      play.setAttribute('aria-label', play.textContent + ' carousel')
      play.hidden = !motion()
    }
    const viewport = () => {
      const selected = slides[current]
      const fadeAtWidth = canFade && Number(getComputedStyle(track).getPropertyValue('--slides').trim()) === 1
      const modeChanged = fadeAtWidth !== fade
      fade = fadeAtWidth
      carousel.toggleAttribute('data-fade-ready', fade)
      const next = allSlides.filter((slide) => getComputedStyle(slide).display !== 'none')
      const changed = next.length !== slides.length || next.some((slide, index) => slide !== slides[index])
      slides = next
      carousel.toggleAttribute('data-carousel-empty', slides.length === 0)
      const last = scrollLimit()
      const finalSlide = lastSlide()
      const navigable = slides.length > 1 && (fade || last >= 2)
      dots.forEach((dot, index) => { dot.hidden = index >= slides.length || index > finalSlide })
      if (changed || modeChanged) {
        stopTravel()
        sync(Math.min(finalSlide, Math.max(0, slides.indexOf(selected))))
        if (!fade && slides[current]) track.scrollTo({ left: offset(slides[current]), behavior: 'instant' })
      } else if (current > finalSlide) sync(finalSlide)
      track.toggleAttribute('tabindex', navigable)
      if (navigable) track.tabIndex = 0
      actions.hidden = !navigable
      if (progress) progress.hidden = !navigable
      updatePlay()
      if (changed || modeChanged || multiCard) auto(changed || modeChanged)
    }
    track.addEventListener('scroll', () => {
      if (fade || traveling !== undefined) return
      const nearest = slides.reduce((best, slide, index) =>
        Math.abs(offset(slide) - track.scrollLeft) < Math.abs(offset(slides[best]) - track.scrollLeft) ? index : best, 0)
      if (timed && current !== nearest) auto(true)
      sync(nearest)
    }, { passive: true })
    if (timed) {
      track.addEventListener('pointerdown', () => { pointerDown = true; stopTravel(); auto() }, { passive: true })
      track.addEventListener('wheel', stopTravel, { passive: true })
      function release() {
        if (!pointerDown) return
        pointerDown = false
        auto()
      }
      window.addEventListener('pointerup', release)
      window.addEventListener('pointercancel', release)
      new MutationObserver(() => auto()).observe(document.body, {
        attributes: true, attributeFilter: ['data-motion','data-decorative-paused'],
      })
    }
    if (center && !fade) {
      carousel.setAttribute('data-center-touch', '')
      let swipe
      track.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'touch' && event.isPrimary) {
          swipe = { id: event.pointerId, x: event.clientX, y: event.clientY }
        }
      }, { passive: true })
      window.addEventListener('pointerup', (event) => {
        if (swipe?.id !== event.pointerId) return
        const dx = event.clientX - swipe.x
        const dy = event.clientY - swipe.y
        swipe = undefined
        if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) go(current + (dx < 0 ? 1 : -1))
      }, { passive: true })
      window.addEventListener('pointercancel', (event) => {
        if (swipe?.id === event.pointerId) swipe = undefined
      }, { passive: true })
    }
    if (canFade) {
      let start
      track.addEventListener('touchstart', (event) => {
        start = fade && event.touches.length === 1 ? [event.touches[0].clientX, event.touches[0].clientY] : undefined
      }, { passive: true })
      track.addEventListener('touchend', (event) => {
        if (!fade || !start || !event.changedTouches[0]) return
        const dx = event.changedTouches[0].clientX - start[0]
        const dy = event.changedTouches[0].clientY - start[1]
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(current + (dx < 0 ? 1 : -1))
        start = undefined
      }, { passive: true })
    }
    if (carousel.dataset.deckSwipe === 'true') {
      let drag
      let settling
      const animate = () => motion() && !document.body.hasAttribute('data-decorative-paused')
      const interactive = 'a,button,input,select,textarea,label,summary,[contenteditable]'
      track.addEventListener('pointerdown', (event) => {
        if (!event.isPrimary || event.button !== 0 || event.target.closest(interactive) ||
            (!fade && event.pointerType === 'touch') || !lastSlide() || settling) return
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, slide: slides[current], distance: 0 }
        pointerDown = true
        auto()
      })
      window.addEventListener('pointermove', (event) => {
        if (!drag || event.pointerId !== drag.id) return
        const distance = event.clientX - drag.x
        if (Math.abs(distance) < 8 || Math.abs(distance) < Math.abs(event.clientY - drag.y)) return
        drag.distance = distance
        if (!fade || !animate()) return
        track.setAttribute('data-deck-dragging', '')
        drag.slide.style.setProperty('--deck-drag', distance + 'px')
      })
      function finishDrag(event) {
        if (!drag || event.pointerId !== drag.id) return
        const { slide, distance } = drag
        drag = undefined
        track.removeAttribute('data-deck-dragging')
        slide.style.removeProperty('--deck-drag')
        pointerDown = false
        const next = current + (distance < 0 ? 1 : -1)
        const move = event.type === 'pointerup' && Math.abs(distance) >= 40 && (loop || (next >= 0 && next <= lastSlide()))
        if (!fade || !animate() || !distance) {
          if (move) go(next)
          else auto()
          return
        }
        const width = track.clientWidth
        settling = slide.animate([
          { translate: distance + 'px 0' },
          { translate: move ? Math.sign(distance) * width + 'px 0' : '0 0', opacity: move ? 0 : 1 },
        ], { duration: Math.min(420, Number(carousel.dataset.duration) || 220), easing: 'ease-out', fill: 'forwards' })
        const animation = settling
        const done = () => {
          settling = undefined
          if (move && slide === slides[current]) go(next)
          else auto()
          animation.cancel()
        }
        animation.finished.then(done, done)
      }
      window.addEventListener('pointerup', finishDrag)
      window.addEventListener('pointercancel', finishDrag)
    }
    if (carousel.classList.contains('builder-CAR7')) {
      track.addEventListener('click', (event) => {
        if (event.target.closest('a,button,input,select')) return
        const index = slides.indexOf(event.target.closest('.builder-slide'))
        if (index >= 0) go(index)
      })
    }
    if (carousel.classList.contains('builder-CAR10')) {
      let downAt = 0
      let tapX = 0
      track.addEventListener('pointerdown', (event) => {
        if (!event.isPrimary || event.button !== 0 || event.target.closest('a,button,input,select')) return
        downAt = performance.now()
        tapX = event.clientX
        pointerDown = true
        auto()
      }, { passive: true })
      window.addEventListener('pointerup', (event) => {
        if (!pointerDown) return
        pointerDown = false
        if (track.contains(event.target) && performance.now() - downAt < 320 && Math.abs(event.clientX - tapX) < 16) {
          const box = track.getBoundingClientRect()
          go(current + (event.clientX < (box.left + box.right) / 2 ? -1 : 1))
        }
        auto()
      }, { passive: true })
      window.addEventListener('pointercancel', () => { if (pointerDown) { pointerDown = false; auto() } }, { passive: true })
    }
    if (location.href.startsWith('about:srcdoc')) window.addEventListener('message', (event) => {
      if (event.source !== parent || event.data?.type !== 'reuseme:selection' || !event.data.scroll) return
      const selected = slides.findIndex((slide) => [...slide.querySelectorAll('[data-studio-element]')]
        .some((node) => node.dataset.studioElement === event.data.element))
      if (selected >= 0) go(selected)
    })
    track.addEventListener('keydown', (event) => {
      if (event.target !== track || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
      event.preventDefault()
      go(current + (event.key === 'ArrowRight' ? 1 : -1))
    })
    for (const event of ['mouseenter', 'mouseleave', 'focusin', 'focusout']) carousel.addEventListener(event, () => setTimeout(auto))
    document.addEventListener('visibilitychange', auto)
    reduced.addEventListener('change', () => { updatePlay(); auto() })
    if ('ResizeObserver' in window) new ResizeObserver(viewport).observe(track)
    window.addEventListener('resize', viewport)
    new MutationObserver(viewport).observe(track, { subtree: true, attributes: true, attributeFilter: ['hidden'] })
    viewport(); sync(0); auto()
  })

  const browseControls = [...document.querySelectorAll('[data-store-browse][data-browse-target]:not([hidden])')]
  document.querySelectorAll('[data-builder-collection]').forEach((collection) => {
    if (collection.hasAttribute('data-python-pagination')) return
    const items = [...collection.querySelectorAll('[data-builder-list-item]')].filter((item) =>
      item.dataset.builderListItem === collection.dataset.builderCollection && !item.hidden)
    const controls = libraryResultsControls(collection, items, {
      reset, go(index) { current = index; update(true, true) }, more,
    })
    const size = controls.size || Number(collection.dataset.size)
    const single = controls.override ? controls.increase : document.body.dataset.builderPageMode === 'single' || collection.hasAttribute('data-load-in-batches')
    const browse = (kind) => browseControls.find((node) =>
      node.dataset.storeBrowse === kind && node.dataset.browseTarget === collection.dataset.builderCollection)
    const sidebarControl = browse('BROWSE3')
    const sortControl = browse('BROWSE4')
    const chipsControl = browse('BROWSE9')
    const categoryControls = browseControls.filter((control) =>
      control.dataset.storeBrowse === 'BROWSE2' && control.dataset.browseTarget === collection.dataset.builderCollection)
    const linkedSearch = [...document.querySelectorAll('[data-library-search-target]:not([hidden])')].filter((control) =>
      control.dataset.librarySearchTarget === collection.dataset.builderCollection)
    const blogWidgets = [...document.querySelectorAll('[data-library-blog-target]:not([hidden])')].filter((control) =>
      control.dataset.libraryBlogTarget === collection.id)
    const linkedStay = [...document.querySelectorAll('[data-stay-collection]')].some((control) => control.dataset.stayCollection === collection.id)
    const builtInShop = collection.hasAttribute('data-store-shop') && !collection.hasAttribute('data-store-explicit-controls')
    const hasSidebar = builtInShop || !!sidebarControl
    const hasSort = builtInShop || !!sortControl
    const hasChips = builtInShop || !!chipsControl
    const shop = hasSidebar || hasSort || hasChips || collection.hasAttribute('data-store-shop')
    const categories = new Set(items.map((item) => item.dataset.listCategory).filter(Boolean))
    const locations = new Set(items.map((item) => item.dataset.listLocation).filter(Boolean))
    const itemFormats = new Map(items.filter((item) => item.dataset.storeFormats).map((item) => [item, JSON.parse(item.dataset.storeFormats)]))
    const formats = new Set([...itemFormats.values()].flat().filter(Boolean))
    const showSearch = collection.dataset.search === 'true'
    const showFilters = (collection.dataset.filters === 'true' || !!sidebarControl || categoryControls.length > 0) && categories.size > 0
    if (!controls.enabled && !linkedSearch.length && !blogWidgets.length && !linkedStay &&
        ((!items.length && !shop) || (items.length <= size && !showSearch && !showFilters && !shop))) return
    const widgets = document.createElement('div')
    widgets.className = 'builder-collection-controls'
    const grid = collection.querySelector('.builder-grid')
    const search = document.createElement('input')
    search.type = 'search'
    search.placeholder = 'Search items'
    search.setAttribute('aria-label', 'Search items')
    const filter = document.createElement('select')
    filter.setAttribute('aria-label', 'Filter by category')
    filter.add(new Option('All categories', ''))
    for (const category of categories) filter.add(new Option(category, category))
    const categoryButtons = []
    const phone = matchMedia('(width < 640px)')
    const tablet = matchMedia('(640px <= width < 1024px)')
    const visibleOnDevice = (item) => !item.hasAttribute(phone.matches ? 'data-hide-mobile' : tablet.matches ? 'data-hide-tablet' : 'data-hide-desktop')
    const useChips = collection.dataset.filterStyle === 'chips' || categoryControls.length > 0
    const selected = new Set()
    const selectedFormats = new Set()
    const activeFilters = document.createElement('div')
    activeFilters.className = 'store-active-filters'
    activeFilters.setAttribute('role', 'group')
    activeFilters.setAttribute('aria-label', chipsControl?.dataset.browseLabel || 'Active filters')
    const sort = document.createElement('select')
    sort.setAttribute('aria-label', sortControl?.dataset.browseLabel || 'Sort products')
    const sortChoices = [['Featured', 'default'], ['Price low to high', 'low'], ['Price high to low', 'high'], ['Name A–Z', 'name']]
    for (const [label, value] of sortChoices) {
      sort.add(new Option(label, value))
    }
    const markSort = () => {
      sortChoices.forEach(([label, value], index) => { sort.options[index].text = (sort.value === value ? '✓ ' : '') + label })
    }
    const saved = document.createElement('input')
    saved.type = 'checkbox'
    let wishlist = new Set()
    const checkboxes = new Map()
    const formatCheckboxes = new Map()
    function makeChips(control) {
      const group = document.createElement('div')
      group.className = 'builder-filter-chips'
      group.setAttribute('role', 'group')
      group.setAttribute('aria-label', control?.dataset.browseLabel || 'Filter by category')
      for (const option of filter.options) {
        const chip = document.createElement('button')
        chip.type = 'button'
        const label = option.value ? option.text : control?.dataset.browseAll || option.text
        chip.textContent = label
        chip.dataset.category = option.value
        chip.addEventListener('click', () => { filter.value = option.value; reset() })
        categoryButtons.push({ chip, label, counted: control?.dataset.browseCounts === 'true' })
        group.append(chip)
      }
      return group
    }
    function mountControl(control, ...parts) {
      if (!control) { widgets.append(...parts); return }
      if (control.hasAttribute('data-browse-embedded')) widgets.append(control)
      control.querySelector('[data-store-browse-controls]').append(...parts)
    }
    if (showSearch) widgets.append(search)
    if (showFilters) {
      if (categoryControls.length) categoryControls.forEach((control) => mountControl(control, makeChips(control)))
      else if (!hasSidebar && !collection.hasAttribute('data-store-explicit-controls')) widgets.append(useChips ? makeChips() : filter)
    }
    if (hasSidebar) {
      const sidebar = document.createElement('aside')
      sidebar.className = 'store-filter-sidebar'
      const group = document.createElement('details')
      group.open = true
      const labelGroup = document.createElement('summary')
      labelGroup.textContent = sidebarControl?.dataset.browsePlaceholder || 'Categories'
      group.append(labelGroup)
      const filters = document.createElement('fieldset')
      filters.setAttribute('aria-label', labelGroup.textContent)
      for (const category of showFilters ? categories : []) {
        const label = document.createElement('label')
        const input = document.createElement('input')
        input.type = 'checkbox'
        input.addEventListener('change', () => {
          if (input.checked) selected.add(category)
          else selected.delete(category)
          reset()
        })
        checkboxes.set(category, input)
        label.append(input, category + ' (' + items.filter((item) => item.dataset.listCategory === category).length + ')')
        filters.append(label)
      }
      if (checkboxes.size) { group.append(filters); sidebar.append(group) }
      if (formats.size) {
        const formatGroup = document.createElement('details')
        formatGroup.open = true
        const formatTitle = document.createElement('summary')
        formatTitle.textContent = 'File formats'
        const formatFields = document.createElement('fieldset')
        formatFields.setAttribute('aria-label', 'File formats')
        for (const format of formats) {
          const label = document.createElement('label')
          const input = document.createElement('input')
          input.type = 'checkbox'
          input.addEventListener('change', () => {
            if (input.checked) selectedFormats.add(format)
            else selectedFormats.delete(format)
            reset()
          })
          formatCheckboxes.set(format, input)
          const count = items.filter((item) => itemFormats.get(item)?.includes(format)).length
          label.append(input, format + ' (' + count + ')')
          formatFields.append(label)
        }
        formatGroup.append(formatTitle, formatFields)
        sidebar.append(formatGroup)
      }
      const savedGroup = document.createElement('details')
      savedGroup.open = true
      const savedTitle = document.createElement('summary')
      savedTitle.textContent = 'Wishlist'
      const savedLabel = document.createElement('label')
      savedLabel.append(saved, 'Saved products')
      savedGroup.append(savedTitle, savedLabel)
      sidebar.append(savedGroup)
      saved.addEventListener('change', reset)
      const resetFilters = document.createElement('button')
      resetFilters.type = 'button'
      resetFilters.textContent = 'Clear all filters'
      resetFilters.addEventListener('click', () => {
        clearFilters()
        reset()
      })
      sidebar.append(resetFilters)
      document.addEventListener('store:wishlist', (event) => {
        wishlist = new Set(event.detail)
        if (saved.checked) reset()
      })
      const sheet = document.createElement('dialog')
      sheet.className = 'store-filter-sheet'
      sheet.setAttribute('aria-label', 'Filter products')
      const close = document.createElement('button')
      close.type = 'button'
      close.textContent = 'Done'
      close.addEventListener('click', () => sheet.close())
      sheet.append(close)
      document.body.append(sheet)
      const open = document.createElement('button')
      open.type = 'button'
      open.className = 'store-filter-open'
      open.textContent = sidebarControl?.dataset.browseLabel || 'Filters'
      open.setAttribute('aria-haspopup', 'dialog')
      const embedded = !sidebarControl || sidebarControl.hasAttribute('data-browse-embedded') || collection.contains(sidebarControl)
      const shell = document.createElement('div')
      if (embedded) {
        const gridShell = document.createElement('div')
        gridShell.className = 'store-shop-layout'
        const results = document.createElement('div')
        results.className = 'store-shop-results'
        grid.before(gridShell)
        results.append(grid)
        gridShell.append(shell, results)
        if (sidebarControl) shell.append(sidebarControl)
      }
      const desktopHost = sidebarControl?.querySelector('[data-store-browse-controls]') ?? shell
      desktopHost.append(sidebar)
      if (sidebarControl && !embedded) desktopHost.prepend(open)
      else widgets.append(open)
      open.addEventListener('click', () => {
        sheet.prepend(sidebar)
        sheet.showModal()
      })
      sheet.addEventListener('close', () => {
        desktopHost.append(sidebar)
        if (open.getClientRects().length) open.focus()
      })
      const desktop = matchMedia('(min-width: 768px)')
      desktop.addEventListener('change', () => { if (desktop.matches && sheet.open) sheet.close() })
    }
    if (hasSort) {
      mountControl(sortControl, sort)
      markSort()
      sort.addEventListener('change', () => { markSort(); reset() })
    }
    if (hasChips) mountControl(chipsControl, activeFilters)
    if (widgets.childNodes.length) grid.before(widgets)
    const status = document.createElement('p')
    status.setAttribute('role', 'status')
    status.className = 'builder-collection-status'
    const pagination = document.createElement('nav')
    pagination.className = 'builder-pagination'
    pagination.setAttribute('aria-label', 'Page of results')
    const loadMore = document.createElement('button')
    loadMore.type = 'button'
    loadMore.className = 'builder-load-more'
    loadMore.textContent = 'Load more'
    collection.append(status)
    if (!controls.override) collection.append(single ? loadMore : pagination)
    let locationFilter = ''
    let stayCriteria
    const availability = new Map(items.filter((item) => item.dataset.listStay).map((item) => [item, JSON.parse(item.dataset.listStay)]))
    const searchable = new Map(items.map((item) => [item, `${item.textContent} ${item.dataset.listCategory || ''} ${item.dataset.listLocation || ''}`.toLowerCase()]))
    const blogTopics = blogWidgets.flatMap((widget) => {
      const featured = widget.querySelector('[data-library-featured]')
      const articles = items.filter((item) => item.dataset.component === 'CARD9').slice(0, Number(widget.dataset.libraryBlogCount))
      featured.hidden = !articles.length
      for (const article of articles) {
        const line = document.createElement('li')
        const title = article.querySelector('h2,h3,h4')?.textContent.trim() || 'Article'
        const href = article.querySelector('a.builder-button[href]')?.getAttribute('href')
        if (href) {
          const link = document.createElement('a')
          link.textContent = title
          link.href = href
          line.append(link)
        } else line.textContent = title
        featured.querySelector('ul').append(line)
      }
      const topics = widget.querySelector('[data-library-blog-topics]')
      if (!topics || !categories.size) return []
      return ['', ...categories].map((name) => {
        const button = libraryControlButton(name || 'All topics', () => { filter.value = name; reset() })
        topics.append(button)
        return { button, name }
      })
    })
    const linkedInputs = linkedSearch.map((control) => {
      const input = control.querySelector('[data-library-query]')
      const list = control.querySelector('datalist')
      const category = control.querySelector('[data-library-search-category]')
      const location = control.querySelector('[data-library-search-location]')
      const titles = new Set(items.map((item) => item.querySelector('h2,h3,h4')?.textContent.trim()).filter(Boolean))
      list.append(...[...titles].slice(0, 100).map((title) => new Option(title)))
      control.querySelector('[data-library-search-unavailable]').hidden = true
      input.disabled = false
      input.addEventListener('input', () => { search.value = input.value; reset() })
      if (category && categories.size) {
        category.append(...[...categories].map((name) => new Option(name)))
        category.hidden = false
        category.addEventListener('change', () => { filter.value = category.value; reset() })
      }
      if (location && locations.size) {
        location.append(...[...locations].map((name) => new Option(name)))
        location.hidden = false
        location.addEventListener('change', () => { locationFilter = location.value; reset() })
      }
      return { input, category, location }
    })
    let current = 0
    function clearFilters() {
      selected.clear()
      checkboxes.forEach((input) => { input.checked = false })
      selectedFormats.clear()
      formatCheckboxes.forEach((input) => { input.checked = false })
      saved.checked = false
      filter.value = ''
      search.value = ''
      locationFilter = ''
      if (stayCriteria) collection.dispatchEvent(new Event('reuseme:stay-cleared'))
      stayCriteria = undefined
    }
    function filterChips() {
      activeFilters.replaceChildren()
      function removable(label, remove) {
        const chip = document.createElement('button')
        chip.type = 'button'
        chip.textContent = label + ' ×'
        chip.setAttribute('aria-label', 'Remove ' + label + ' filter')
        chip.addEventListener('click', () => {
          remove()
          reset()
          const next = activeFilters.querySelector('button') ?? (hasSort ? sort : collection.querySelector('.store-filter-open') ?? checkboxes.values().next().value ?? search)
          next.focus()
        })
        activeFilters.append(chip)
      }
      for (const category of selected) removable(category, () => {
        selected.delete(category)
        if (checkboxes.has(category)) checkboxes.get(category).checked = false
      })
      for (const format of selectedFormats) removable(format, () => {
        selectedFormats.delete(format)
        formatCheckboxes.get(format).checked = false
      })
      if (saved.checked) removable('Saved products', () => { saved.checked = false })
      if (search.value.trim()) removable(search.value.trim(), () => { search.value = '' })
      if (locationFilter) removable(locationFilter, () => { locationFilter = '' })
      if (selected.size > 0 || selectedFormats.size > 0 || saved.checked || search.value.trim() || locationFilter) {
        const clear = document.createElement('button')
        clear.type = 'button'
        clear.textContent = chipsControl?.dataset.browsePlaceholder || 'Clear all'
        clear.addEventListener('click', () => {
          clearFilters()
          reset()
          const next = hasSort ? sort : collection.querySelector('.store-filter-open') ?? checkboxes.values().next().value ?? search
          next.focus()
        })
        activeFilters.append(clear)
      }
    }
    function matchingItems() {
      const query = search.value.trim().toLowerCase()
      const stayMatches = (item) => {
        if (!stayCriteria) return true
        const limits = availability.get(item)
        const available = stayCriteria.month
          ? (!limits?.from || limits.from.slice(0, 7) <= stayCriteria.month) && (!limits?.until || limits.until.slice(0, 7) >= stayCriteria.month)
          : (!limits?.from || limits.from <= stayCriteria.arrival) && (!limits?.until || limits.until >= stayCriteria.departure)
        return (!stayCriteria.location || item.dataset.listLocation === stayCriteria.location) && available &&
          (!limits?.guests || limits.guests >= stayCriteria.guests)
      }
      const matches = items.filter((item) => controls.matches(item) && visibleOnDevice(item) && searchable.get(item).includes(query) &&
        stayMatches(item) &&
        (!locationFilter || item.dataset.listLocation === locationFilter) &&
        (!filter.value || item.dataset.listCategory === filter.value) &&
        (!selected.size || selected.has(item.dataset.listCategory)) &&
        (!selectedFormats.size || itemFormats.get(item)?.some((format) => selectedFormats.has(format))) &&
        (!saved.checked || wishlist.has(item.dataset.storeProduct)))
      if (sort.value === 'name') return matches.sort((a, b) => (a.querySelector('h3')?.textContent ?? '').localeCompare(b.querySelector('h3')?.textContent ?? ''))
      if (sort.value === 'low' || sort.value === 'high') {
        const direction = sort.value === 'low' ? 1 : -1
        return matches.sort((a, b) => direction * (Number(a.dataset.storePrice || 0) - Number(b.dataset.storePrice || 0)))
      }
      return matches
    }
    function update(focus = false, interactive = false) {
      for (const { button, name } of blogTopics) button.setAttribute('aria-pressed', String(filter.value === name))
      for (const { input, category, location } of linkedInputs) {
        if (input.value !== search.value) input.value = search.value
        if (category) category.value = filter.value
        if (location) location.value = locationFilter
      }
      const matches = matchingItems()
      const pages = Math.ceil(matches.length / size)
      const first = single ? 0 : current * size
      const last = Math.min((current + 1) * size, matches.length)
      const visible = new Set(matches.slice(first, last))
      const animated = interactive && (useChips || shop) && collection.dataset.filterMotion === 'true' && motion() &&
        !document.body.hasAttribute('data-decorative-paused')
      const customExits = interactive && motion() && items.some((item) => item.dataset.elementExit && item.dataset.elementExit !== 'none')
      const before = animated || customExits
        ? new Map(items.filter((item) => item.getClientRects().length).map((item) => [item, item.getBoundingClientRect()])) : undefined
      if (shop) {
        const ordered = [...matches, ...items.filter((item) => !matches.includes(item))]
        const blocks = new Set(ordered.map((item) => {
          const block = item.closest('.element-placement') ?? item
          return block.parentElement === grid ? block : null
        }))
        for (const block of blocks) if (block) grid.append(block)
        if (hasChips) filterChips()
      }
      items.forEach((item) => item.toggleAttribute('data-catalog-page-hidden', !visible.has(item)))
      if (before) animateBuilderFilter(items, before, Number(collection.dataset.filterDuration) || 240, !animated)
      const counts = new Map()
      if (categoryButtons.some(({ counted }) => counted)) {
        const deviceItems = items.filter(visibleOnDevice)
        counts.set('', deviceItems.length)
        for (const item of deviceItems) {
          const category = item.dataset.listCategory
          if (category) counts.set(category, (counts.get(category) || 0) + 1)
        }
      }
      for (const { chip, label, counted } of categoryButtons) {
        chip.setAttribute('aria-pressed', String(chip.dataset.category === filter.value))
        if (counted) chip.textContent = label + ' (' + (counts.get(chip.dataset.category) ?? 0) + ')'
      }
      status.textContent = matches.length ? 'Showing ' + (first + 1) + '–' + last + ' of ' + matches.length : collection.dataset.emptyMessage || 'No matching items.'
      controls.update(current, first, last, matches.length, pages)
      if (controls.override) return
      if (single) {
        loadMore.hidden = last >= matches.length
        return
      }
      pagination.hidden = pages <= 1
      pagination.replaceChildren()
      for (let index = 0; pages > 1 && index < pages; index++) {
        const button = document.createElement('button')
        button.type = 'button'
        button.textContent = String(index + 1)
        button.setAttribute('aria-label', 'Results page ' + (index + 1))
        if (index === current) button.setAttribute('aria-current', 'page')
        button.addEventListener('click', () => { current = index; update(true, true) })
        pagination.append(button)
      }
      if (focus) pagination.children[current]?.focus()
    }
    function more(focus, stagger = false) {
      const nextIndex = (current + 1) * size
      const ready = matchingItems().slice(nextIndex, nextIndex + size)
      const [next] = ready
      if (!next) return
      current++
      update()
      if (stagger && motion() && !document.body.hasAttribute('data-decorative-paused')) {
        ready.forEach((item, index) => item.animate([{ opacity: 0, translate: '0 .5rem' }, { opacity: 1, translate: 'none' }],
          { duration: 260, delay: Math.min(320, index * 55), fill: 'backwards', easing: 'ease-out' }))
      }
      if (focus) {
        if (!next.hasAttribute('tabindex')) next.setAttribute('tabindex', '-1')
        next.focus()
      }
    }
    loadMore.addEventListener('click', () => more(true))
    function reset() { current = 0; update(false, true) }
    collection.addEventListener('reuseme:stay-filter', (event) => {
      stayCriteria = event.detail ?? undefined
      if (!stayCriteria) collection.dispatchEvent(new Event('reuseme:stay-cleared'))
      reset()
    })
    search.addEventListener('input', reset)
    filter.addEventListener('change', reset)
    if (shop) {
      const parameters = new URLSearchParams(location.search)
      const category = parameters.get('category')
      const initialFormat = parameters.get('format')
      if (checkboxes.has(category)) {
        selected.add(category)
        checkboxes.get(category).checked = true
      }
      if (formatCheckboxes.has(initialFormat)) {
        selectedFormats.add(initialFormat)
        formatCheckboxes.get(initialFormat).checked = true
      }
      document.addEventListener('store:category', (event) => {
        const category = event.detail
        if (typeof category === 'string' && category.startsWith('format:') && formatCheckboxes.has(category.slice(7))) {
          const format = category.slice(7)
          clearFilters()
          selectedFormats.add(format)
          formatCheckboxes.get(format).checked = true
          reset()
          return
        }
        if (!checkboxes.has(category)) return
        clearFilters()
        selected.add(category)
        checkboxes.forEach((input, label) => { input.checked = label === category })
        reset()
      })
    }
    for (const breakpoint of [phone, tablet]) breakpoint.addEventListener('change', () => {
      current = 0
      update()
    })
    update()
    function showItemContaining(target) {
      const item = target && items.find((entry) => entry.contains(target))
      if (!item || !visibleOnDevice(item) || !item.hasAttribute('data-catalog-page-hidden')) return false
      let matchIndex = matchingItems().indexOf(item)
      if (matchIndex < 0) {
        clearFilters()
        matchIndex = matchingItems().indexOf(item)
      }
      if (matchIndex < 0) return false
      current = Math.floor(matchIndex / size)
      update()
      return true
    }
    function showLinkedItem() {
      const target = document.getElementById(location.hash.slice(1))
      if (showItemContaining(target)) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }))
    }
    document.addEventListener('reuseme:reveal-item', (event) => showItemContaining(event.detail))
    window.addEventListener('hashchange', showLinkedItem)
    showLinkedItem()
  })

  document.querySelectorAll('[data-builder-tabs]').forEach((wrapper) => {
    const group = document.createElement('div')
    const panels = [...wrapper.querySelectorAll('[data-builder-tab]')].filter((panel) =>
      panel.closest('[data-builder-tabs]') === wrapper && !panel.hidden)
    if (!panels.length) return
    group.className = 'builder-tab-list'
    group.setAttribute('role', 'tablist')
    group.setAttribute('aria-label', wrapper.getAttribute('aria-label') || 'Tabs')
    const vertical = wrapper.classList.contains('library-vertical-tabs')
    const narrow = vertical ? matchMedia('(width < 640px)') : undefined
    const accordion = vertical ? panels.map((panel, index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'library-vertical-accordion'
      button.textContent = panel.dataset.builderTab
      button.id = panel.id + '-disclosure'
      button.setAttribute('aria-controls', panel.id)
      button.addEventListener('click', () => activate(index === activeTab ? -1 : index))
      panel.before(button)
      return button
    }) : []
    let activeTab = 0
    if (vertical) group.setAttribute('aria-orientation', 'vertical')
    const buttons = panels.map((panel, index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.id = panel.id + '-tab'
      button.setAttribute('role', 'tab')
      button.setAttribute('aria-controls', panel.id)
      button.textContent = panel.dataset.builderTab
      panel.setAttribute('role', 'tabpanel')
      panel.setAttribute('aria-labelledby', button.id)
      panel.tabIndex = 0
      button.addEventListener('click', () => activate(index))
      button.addEventListener('keydown', (event) => {
        const target = ({ [vertical ? 'ArrowDown' : 'ArrowRight']: index + 1, [vertical ? 'ArrowUp' : 'ArrowLeft']: index - 1,
          Home: 0, End: panels.length - 1 })[event.key]
        if (target === undefined) return
        event.preventDefault()
        const next = (target + panels.length) % panels.length
        activate(next)
        buttons[next].focus({ preventScroll: wrapper.hasAttribute('data-menu-tabs') })
      })
      group.append(button)
      return button
    })
    function activate(active) {
      activeTab = active
      buttons.forEach((button, index) => {
        button.setAttribute('aria-selected', String(index === active))
        button.tabIndex = index === active ? 0 : -1
        panels[index].hidden = index !== active
        if (vertical) {
          panels[index].setAttribute('role', narrow.matches ? 'region' : 'tabpanel')
          panels[index].setAttribute('aria-labelledby', narrow.matches ? accordion[index].id : button.id)
          accordion[index].setAttribute('aria-expanded', String(index === active))
        }
      })
      if (wrapper.hasAttribute('data-menu-tabs')) {
        const edge = group.getBoundingClientRect()
        const tab = buttons[active].getBoundingClientRect()
        if (tab.left < edge.left || tab.right > edge.right) {
          group.scrollBy({ left: tab.left < edge.left ? tab.left - edge.left - 8 : tab.right - edge.right + 8, behavior: 'instant' })
        }
      }
    }
    wrapper.querySelector('[data-builder-tab-panels]').before(group)
    activate(0)
    narrow?.addEventListener('change', () => activate(Math.max(0, activeTab)))
    if (location.href.startsWith('about:srcdoc')) window.addEventListener('message', (event) => {
      if (event.source !== parent || event.data?.type !== 'reuseme:selection' || !event.data.scroll) return
      const selected = panels.findIndex((panel) => panel.dataset.studioElement === event.data.element ||
        [...panel.querySelectorAll('[data-studio-element]')].some((node) => node.dataset.studioElement === event.data.element))
      if (selected >= 0) activate(selected)
    })
  })

  startDocsElements()
  startWaitlistElements()
  document.querySelectorAll('[data-builder-count]').forEach((node) => {
    if (!motion() || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const started = performance.now()
      const end = Number(node.dataset.builderCount)
      function frame(now) {
        const progress = motion() ? Math.min(1, (now - started) / (Number(node.dataset.countDuration) || 850)) : 1
        node.textContent = String(Math.round(end * progress))
        if (progress < 1) requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    })
    observer.observe(node)
  })

  document.querySelectorAll('[data-builder-share]').forEach((button) => {
    button.addEventListener('click', async () => {
      const status = button.parentElement.querySelector('[role="status"]')
      if (window.location.href === 'about:srcdoc') { status.textContent = 'Sharing is available in the exported website.'; return }
      const url = window.location.href
      try {
        switch (button.dataset.builderShare) {
          case 'email': window.location.href = 'mailto:?body=' + encodeURIComponent(url); break
          case 'native': if (navigator.share) { await navigator.share({ title: document.title, url }); break }
          // Browsers without a share sheet can copy the link.
          case 'copy': await navigator.clipboard.writeText(url); status.textContent = 'Link copied.'; break
        }
      } catch { status.textContent = 'Could not share this link.' }
    })
  })
  document.querySelectorAll('dialog').forEach((dialog) => dialog.addEventListener('close', () => dialog.querySelector('video')?.pause()))
  return true
}

if (document.body.matches('.builder-site,[data-shared-catalog-page]') && !startBuilder()) {
  const observer = new MutationObserver(() => { if (startBuilder()) observer.disconnect() })
  const root = document.getElementById('root')
  if (root) observer.observe(root, { childList: true, subtree: true })
}
