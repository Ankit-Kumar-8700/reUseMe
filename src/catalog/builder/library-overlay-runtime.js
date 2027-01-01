function startLibraryOverlays(root) {
  const site = root.closest('.builder-site')
  const useMotion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && site.dataset.motion !== 'none' && !document.body.hasAttribute('data-decorative-paused')
  const preview = location.href.startsWith('about:srcdoc')
  function storage(get, key, value) {
    if (preview) return
    try { return get ? sessionStorage.getItem(key) : sessionStorage.setItem(key, value) } catch { /* Optional persistence. */ }
  }
  const closing = new WeakSet()
  function close(dialog, override) {
    if (!dialog.open || closing.has(dialog)) return
    const effect = override ?? dialog.dataset.libraryExit
    if (!useMotion() || effect === 'none' || !effect) {
      dialog.style.removeProperty('--library-exit-origin')
      dialog.close()
      return
    }
    closing.add(dialog)
    dialog.dataset.libraryLeaving = effect
    dialog.style.setProperty('--library-exit-time', `${Number(dialog.dataset.libraryExitTime) || 220}ms`)
    const animation = dialog.getAnimations().find(({ animationName }) => animationName === `library-${effect}`)
    const finish = () => {
      dialog.close()
      delete dialog.dataset.libraryLeaving
      dialog.style.removeProperty('--library-exit-origin')
      closing.delete(dialog)
    }
    if (animation) animation.finished.then(finish, finish)
    else finish()
  }
  for (const dialog of site.querySelectorAll('dialog[data-library-exit]')) {
    dialog.querySelector('[data-catalog-close]').addEventListener('click', (event) => {
      event.stopImmediatePropagation()
      close(dialog)
    }, { capture: true })
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(dialog) })
    if (dialog.dataset.libraryCloseOutside === 'true') {
      function outside(event) {
        const box = dialog.getBoundingClientRect()
        return event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)
      }
      let beganOutside = false
      dialog.addEventListener('pointerdown', (event) => { beganOutside = outside(event) })
      dialog.addEventListener('click', (event) => {
        if (beganOutside && outside(event)) close(dialog)
        beganOutside = false
      })
    }
    const handle = dialog.querySelector('[data-library-sheet-handle]')
    if (!handle) continue
    let pointer
    let start = 0
    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return
      pointer = event.pointerId
      start = event.clientY
      handle.setPointerCapture(pointer)
    })
    handle.addEventListener('pointermove', (event) => {
      if (event.pointerId === pointer) dialog.style.translate = `0 ${Math.max(0, event.clientY - start)}px`
    })
    const release = (event) => {
      if (event.pointerId !== pointer) return
      pointer = undefined
      const distance = event.clientY - start
      dialog.style.removeProperty('translate')
      if (event.type === 'pointerup' && distance > 80) {
        dialog.style.setProperty('--library-exit-origin', `${distance}px`)
        close(dialog, 'slide-away')
      }
    }
    handle.addEventListener('pointerup', release)
    handle.addEventListener('pointercancel', release)
  }
  for (const popover of site.querySelectorAll('[data-library-popover]')) {
    const button = popover.querySelector('button')
    const panel = popover.querySelector('[popover]')
    const candidate = document.getElementById(popover.dataset.libraryPopoverTrigger)
    const external = candidate?.matches('button:not(:disabled),a[href]') && !popover.contains(candidate) ? candidate : undefined
    const native = typeof panel.showPopover === 'function'
    let opener = button
    const synchronize = (open) => [button, external].filter(Boolean).forEach((control) =>
      control.setAttribute('aria-expanded', String(open && opener === control)))
    if (external) {
      external.setAttribute('aria-controls', panel.id)
      external.addEventListener('click', (event) => {
        event.preventDefault()
        event.stopImmediatePropagation()
        if (native) {
          if (panel.matches(':popover-open') && opener === external) panel.hidePopover()
          else { opener = external; panel.showPopover({ source: external }); position() }
        } else {
          panel.hidden = !panel.hidden && opener === external
          opener = external
          synchronize(!panel.hidden)
          if (!panel.hidden) position()
        }
      }, { capture: true })
    }
    synchronize(false)
    button.addEventListener('click', () => { opener = button })
    if (!native) {
      panel.hidden = true
      button.addEventListener('click', () => { panel.hidden = !panel.hidden; synchronize(!panel.hidden); if (!panel.hidden) position() })
      document.addEventListener('click', (event) => {
        if (!popover.contains(event.target) && !external?.contains(event.target)) { panel.hidden = true; synchronize(false) }
      })
      panel.addEventListener('keydown', (event) => { if (event.key === 'Escape') { panel.hidden = true; synchronize(false); opener.focus() } })
      continue
    }
    function position() {
      const box = opener.getBoundingClientRect()
      const width = panel.offsetWidth
      const height = panel.offsetHeight
      const side = popover.dataset.libraryOverlaySide
      const x = side === 'left' ? box.left : side === 'center' ? (box.left + box.right - width) / 2 : box.right - width
      panel.style.left = Math.max(8, Math.min(x, innerWidth - width - 8)) + 'px'
      const vertical = popover.dataset.libraryOverlayVertical
      const below = box.bottom + height + 8 <= innerHeight
      const above = box.top - height - 8 >= 0
      const useAbove = vertical === 'above' ? above || !below : !below && above
      const y = useAbove ? box.top - height - 6 : box.bottom + 6
      panel.style.top = Math.max(8, Math.min(y, innerHeight - height - 8)) + 'px'
    }
    panel.addEventListener('toggle', (event) => { synchronize(event.newState === 'open'); if (event.newState === 'open') position() })
    window.addEventListener('resize', () => { if (panel.matches(':popover-open')) position() })
    window.addEventListener('scroll', () => { if (panel.matches(':popover-open')) position() }, { passive: true })
  }
  for (const tip of site.querySelectorAll('[data-tooltip-delay]')) {
    let timer
    const button = tip.querySelector('button')
    tip.setAttribute('data-tooltip-managed', '')
    const hide = () => { clearTimeout(timer); tip.removeAttribute('data-tooltip-visible') }
    function show(delay) {
      clearTimeout(timer)
      timer = setTimeout(() => tip.setAttribute('data-tooltip-visible', ''), delay)
    }
    tip.addEventListener('pointerenter', (event) => { if (event.pointerType !== 'touch') show(Number(tip.dataset.tooltipDelay)) })
    tip.addEventListener('pointerleave', () => { if (!tip.matches(':focus-within')) hide(); else show(0) })
    tip.addEventListener('focusin', () => show(0))
    tip.addEventListener('focusout', (event) => { if (!tip.contains(event.relatedTarget)) hide() })
    button.addEventListener('click', () => show(0))
    tip.addEventListener('keydown', (event) => { if (event.key === 'Escape') hide() })
  }
  for (const host of site.querySelectorAll('[data-library-toast]')) {
    const panel = host.querySelector('[data-library-toast-panel]')
    const launch = host.querySelector('[data-library-toast-open]')
    const undo = host.querySelector('[data-library-toast-undo]')
    const target = document.getElementById(host.dataset.libraryTarget)
    const progress = panel.querySelector('progress')
    const duration = Number(host.dataset.toastTime)
    let timer
    let remaining = duration
    let last
    let hiddenBefore
    const topLayer = typeof panel.showPopover === 'function'
    if (!topLayer) { panel.removeAttribute('popover'); site.append(panel) }
    undo.hidden = !target
    const stop = () => { clearInterval(timer); timer = undefined }
    function hide(focus = false) {
      stop()
      if (focus || panel.contains(document.activeElement)) launch.focus()
      if (topLayer && panel.matches(':popover-open')) panel.hidePopover()
      panel.hidden = true
    }
    function resume() {
      if (timer || panel.hidden || panel.matches(':hover,:focus-within')) return
      last = performance.now()
      timer = setInterval(() => {
        const now = performance.now()
        remaining = Math.max(0, remaining - now + last)
        last = now
        progress.value = 100 * remaining / duration
        if (!remaining) hide()
      }, 50)
    }
    launch.addEventListener('click', () => {
      if (target && panel.hidden) { hiddenBefore = target.hidden; target.hidden = true }
      remaining = duration
      progress.value = 100
      panel.hidden = false
      if (topLayer && !panel.matches(':popover-open')) panel.showPopover()
      resume()
    })
    panel.addEventListener('pointerenter', stop)
    panel.addEventListener('pointerleave', resume)
    panel.addEventListener('focusin', stop)
    panel.addEventListener('focusout', () => setTimeout(resume))
    undo.addEventListener('click', () => { if (target) target.hidden = hiddenBefore; hide(true) })
    host.querySelector('[data-library-toast-close]').addEventListener('click', () => hide(true))
  }
  for (const banner of site.querySelectorAll('[data-library-consent]')) {
    const key = `reuseme:consent:${banner.parentElement.id}`
    const saved = storage(true, key)
    const manage = banner.parentElement.querySelector('[data-library-consent-manage]')
    const options = [...banner.querySelectorAll('[data-library-consent-option]')]
    function closeBanner(focus) {
      banner.hidden = true
      manage.hidden = false
      manage.setAttribute('aria-expanded', 'false')
      if (focus) manage.focus({ preventScroll: true })
    }
    function synchronize(choices) {
      options.forEach((input) => { input.checked = choices?.[input.dataset.libraryConsentOption] === true })
    }
    function notify(choices) { document.dispatchEvent(new CustomEvent('reuseme:consent', { detail: choices })) }
    if (saved !== null && saved !== undefined) {
      try { const choices = JSON.parse(saved); synchronize(choices); notify(choices); closeBanner(false) } catch { /* Show preferences again. */ }
    }
    manage.addEventListener('click', () => {
      if (!banner.hidden) { closeBanner(true); return }
      banner.hidden = false
      manage.setAttribute('aria-expanded', 'true')
      banner.querySelector('details').open = true
      options[0]?.focus({ preventScroll: true })
    })
    banner.querySelectorAll('[data-library-consent-value]').forEach((button) => button.addEventListener('click', () => {
      const mode = button.dataset.libraryConsentValue
      const choices = Object.fromEntries(options.map((input) =>
        [input.dataset.libraryConsentOption, mode === 'optional' || (mode === 'custom' && input.checked)]))
      storage(false, key, JSON.stringify(choices))
      notify(choices)
      synchronize(choices)
      closeBanner(true)
    }))
  }
  if (!preview) for (const offer of site.querySelectorAll('[data-library-one-time]')) {
    const key = `reuseme:offer:${offer.id}`
    const dialog = offer.querySelector('dialog')
    const launch = offer.querySelector('[data-catalog-open]')
    const perVisit = offer.dataset.libraryOfferFrequency !== 'page'
    const trigger = offer.dataset.libraryOfferTrigger
    let seen = perVisit && storage(true, key) === 'true'
    function mark() {
      seen = true
      if (perVisit) storage(false, key, 'true')
      document.removeEventListener('click', reveal)
      window.removeEventListener('scroll', reveal)
    }
    function reveal(event) {
      if (!event.isTrusted || seen || document.querySelector('dialog[open]')) return
      if (event.type === 'scroll') {
        if (scrollY < 240) return
      } else if (!(event.target instanceof Element) || offer.contains(event.target) ||
        event.target.closest('a,button,input,select,textarea,summary')) return
      mark()
      launch.click()
    }
    if (!seen && trigger === 'interaction') document.addEventListener('click', reveal)
    if (!seen && trigger === 'scroll') window.addEventListener('scroll', reveal, { passive: true })
    dialog.addEventListener('reuseme:dialog-opened', mark)
  }
  for (const quote of site.querySelectorAll('[data-library-quote-estimator]')) {
    const money = new Intl.NumberFormat('en', { style: 'currency', currency: quote.dataset.libraryCurrency })
    quote.addEventListener('change', () => {
      const cents = [...quote.querySelectorAll('[data-library-quote-choice]:checked')]
        .reduce((sum, input) => sum + Number(input.dataset.libraryQuoteChoice), Number(quote.dataset.libraryBase))
      quote.querySelector('[data-library-quote-total]').value = money.format(cents / 100)
    })
  }
}
