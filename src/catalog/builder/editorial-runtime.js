function initializeEditorialElements() {
  const main = document.querySelector('.builder-site :is(#content,[data-shared-catalog-content])')
  if (!main) return false
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const wide = matchMedia('(min-width: 1024px)')
  const fine = matchMedia('(pointer: fine) and (hover: hover)')
  const motion = () => !reduced.matches && document.body.dataset.motion !== 'none'
  for (const item of document.querySelectorAll('[data-magnetic],[data-work-cursor]')) {
    function reset() {
      item.style.removeProperty('--magnetic-x')
      item.style.removeProperty('--magnetic-y')
      item.removeAttribute('data-pointer-active')
    }
    item.addEventListener('pointermove', (event) => {
      if (!motion() || !fine.matches || event.pointerType === 'touch' ||
        document.body.hasAttribute('data-decorative-paused') || item.dataset.hoverEffect === 'none') return
      const box = item.getBoundingClientRect()
      const x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width))
      const y = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height))
      const strength = Number(item.dataset.magnetic) || 0
      item.style.setProperty('--magnetic-x', (x - .5) * 2 * strength + 'px')
      item.style.setProperty('--magnetic-y', (y - .5) * 2 * strength + 'px')
      item.style.setProperty('--view-x', x * 100 + '%')
      item.style.setProperty('--view-y', y * 100 + '%')
      item.setAttribute('data-pointer-active', '')
    })
    item.addEventListener('pointerleave', reset)
    reduced.addEventListener('change', reset)
    fine.addEventListener('change', reset)
  }

  const quotes = main.querySelectorAll('[data-word-quote]')
  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue
        target.setAttribute('data-quote-visible', '')
        reveal.unobserve(target)
      }
    }, { threshold: .08 })
    quotes.forEach((quote) => reveal.observe(quote))
  }

  for (const card of main.querySelectorAll('[data-card-reveal]')) {
    const button = card.querySelector('[data-card-disclosure]')
    const label = (open) => {
      card.toggleAttribute('data-card-expanded', open)
      button.setAttribute('aria-expanded', String(open))
      button.textContent = open ? 'Hide details' : 'Show details'
    }
    label(false)
    button.hidden = false
    card.setAttribute('data-card-ready', '')
    button.addEventListener('click', () => label(!card.hasAttribute('data-card-expanded')))
    card.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !card.hasAttribute('data-card-expanded') || event.defaultPrevented) return
      label(false)
      button.focus()
    })
  }

  for (const gallery of main.querySelectorAll('.builder-travel')) {
    const stage = gallery.querySelector('.builder-travel-stage')
    const track = gallery.querySelector('.builder-travel-items')
    const controls = gallery.querySelector('.builder-travel-buttons')
    const back = gallery.querySelector('[data-travel-back]')
    const next = gallery.querySelector('[data-travel-next]')
    const range = () => Math.max(0, track.scrollWidth - track.clientWidth)
    const sync = () => {
      back.disabled = track.scrollLeft < 2
      next.disabled = track.scrollLeft >= range() - 2
    }
    function resize() {
      controls.hidden = !wide.matches || range() < 2
      const driven = wide.matches && motion() && gallery.dataset.travel === 'true' && range() >= 2
      gallery.toggleAttribute('data-travel-ready', driven)
      gallery.style.setProperty('--travel-distance', (driven ? range() : 0) + 'px')
      sync()
    }
    function drive() {
      if (!gallery.hasAttribute('data-travel-ready') || gallery.matches(':focus-within') ||
        document.body.hasAttribute('data-decorative-paused')) return
      const offset = parseFloat(getComputedStyle(stage).top) || 0
      const amount = Math.max(0, Math.min(range(), offset - gallery.getBoundingClientRect().top))
      track.scrollLeft = amount
    }
    let queued = false
    window.addEventListener('scroll', () => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => { queued = false; drive() })
    }, { passive: true })
    const move = (sign) => track.scrollBy({ left: sign * (track.firstElementChild?.getBoundingClientRect().width || 300), behavior: motion() ? 'smooth' : 'instant' })
    back.addEventListener('click', () => move(-1))
    next.addEventListener('click', () => move(1))
    track.addEventListener('scroll', sync, { passive: true })
    reduced.addEventListener('change', resize)
    wide.addEventListener('change', resize)
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(resize)
      observer.observe(track)
      for (const child of track.children) observer.observe(child)
    }
    resize()
  }

  for (const stack of main.querySelectorAll('[data-sticky-stack=true]')) {
    const cards = [...stack.querySelector('.builder-stack-items').children]
    let queued = false
    const update = () => {
      queued = false
      if (!wide.matches || !motion()) return
      cards.slice(0, -1).forEach((card, index) => {
        const gap = cards[index + 1].getBoundingClientRect().top - card.getBoundingClientRect().top
        const amount = .06 * Math.max(0, 1 - gap / Math.max(1, card.offsetHeight))
        card.style.setProperty('--stack-scale', String(1 - amount))
      })
    }
    window.addEventListener('scroll', () => {
      if (queued || !wide.matches || !motion()) return
      queued = true
      requestAnimationFrame(update)
    }, { passive: true })
    update()
  }

  for (const form of main.querySelectorAll('[data-question-validation]')) {
    const steps = [...form.querySelectorAll('[data-question-step]')]
    const stages = [...form.querySelectorAll('[data-booking-stage]')]
    const panels = stages.length ? stages : steps
    const meter = form.querySelector('.builder-question-meter')
    const progress = meter?.querySelector('progress')
    const position = meter?.querySelector('[data-question-position]')
    const controls = form.querySelector('.builder-question-controls')
    const back = controls?.querySelector('[data-question-back]')
    const next = controls?.querySelector('[data-question-next]')
    const submit = form.querySelector('button[type=submit]')
    let current = 0
    let invalidFocusQueued = false
    const fields = (step) => [...step.querySelectorAll('input,select,textarea')]
    const activePanels = () => panels.filter((panel) => !panel.hasAttribute('data-condition-hidden') &&
      (!stages.length || steps.some((step) => panel.contains(step) && !step.hasAttribute('data-condition-hidden'))))
    function fieldError(step, message) {
      const error = step.querySelector('[data-question-error]')
      error.textContent = message
      error.hidden = !message
      for (const input of fields(step)) {
        const descriptions = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== error.id)
        if (message && !input.validity.valid) {
          input.setAttribute('aria-invalid', 'true')
          descriptions.push(error.id)
        } else input.removeAttribute('aria-invalid')
        if (descriptions.length) input.setAttribute('aria-describedby', descriptions.join(' '))
        else input.removeAttribute('aria-describedby')
      }
    }
    function show(index, focus) {
      if (!meter) return
      const available = activePanels()
      const selected = panels[index]
      const active = available.includes(selected) ? selected : available.findLast((panel) => panels.indexOf(panel) < index) ?? available[0]
      if (!active) return
      current = panels.indexOf(active)
      const positionIndex = available.indexOf(active)
      panels.forEach((panel) => { panel.hidden = panel !== active })
      back.hidden = positionIndex === 0
      next.hidden = positionIndex === available.length - 1
      submit.hidden = !next.hidden
      progress.max = available.length
      progress.value = positionIndex + 1
      position.textContent = (stages.length ? 'Step ' : 'Question ') + (positionIndex + 1) + ' of ' + available.length
      if (focus) (stages.length ? active.querySelector('legend')
        : active.querySelector(':is(input,select,textarea):not(:disabled)'))?.focus()
    }
    function advance() {
      if (form.dataset.submissionState === 'sending') return
      const invalid = fields(panels[current]).find((field) => !field.validity.valid)
      if (invalid) invalid.reportValidity()
      else {
        const nextPanel = activePanels().find((panel) => panels.indexOf(panel) > current)
        if (nextPanel) show(panels.indexOf(nextPanel), true)
      }
    }
    back?.addEventListener('click', () => {
      const previous = activePanels().findLast((panel) => panels.indexOf(panel) < current)
      if (previous) show(panels.indexOf(previous), true)
    })
    next?.addEventListener('click', advance)
    form.addEventListener('reuseme:conditions', () => show(current, false))
    form.addEventListener('keydown', (event) => {
      if (!meter || event.defaultPrevented || event.key !== 'Enter' || event.isComposing ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || next.hidden) return
      const control = event.target
      const acceptsEnter = control.matches(stages.length ? 'input:not([type=checkbox],[type=radio])' : 'input,select')
      if (!acceptsEnter || !panels[current].contains(control)) return
      if (control.matches('select') && CSS.supports('selector(select:open)') && control.matches(':open')) return
      event.preventDefault()
      if (!event.repeat) advance()
    })
    form.addEventListener('submit', (event) => {
      if (!meter || next.hidden) return
      event.preventDefault()
      event.stopImmediatePropagation()
      advance()
    }, true)
    form.addEventListener('invalid', (event) => {
      const input = event.target
      const step = input.closest('[data-question-step]')
      const index = panels.findIndex((panel) => panel.contains(step))
      if (index < 0) return
      event.preventDefault()
      const error = step.querySelector('[data-question-error]')
      fieldError(step, error.dataset.errorMessage.trim() || input.validationMessage)
      if (invalidFocusQueued) return
      invalidFocusQueued = true
      if (index !== current) show(index, false)
      queueMicrotask(() => {
        invalidFocusQueued = false
        input.focus()
      })
    }, true)
    const clearCorrected = (event) => {
      const step = event.target.closest('[data-question-step]')
      if (step && fields(step).every((input) => input.validity.valid)) fieldError(step, '')
    }
    form.addEventListener('input', clearCorrected)
    form.addEventListener('change', clearCorrected)
    form.addEventListener('reset', () => {
      steps.forEach((step) => fieldError(step, ''))
      show(0, false)
    })
    if (location.href === 'about:srcdoc') window.addEventListener('message', (event) => {
      if (event.source !== parent || event.data?.type !== 'reuseme:selection' || !event.data.scroll) return
      const index = panels.findIndex((step) => [...step.querySelectorAll('[data-studio-element]')].some(
        (child) => child.dataset.studioElement === event.data.element))
      if (index >= 0) show(index, false)
    })
    if (meter) meter.hidden = controls.hidden = false
    show(0, false)
  }
  return true
}

if (document.body.matches('.builder-site,[data-shared-catalog-page]') && !initializeEditorialElements()) {
  const observer = new MutationObserver(() => { if (initializeEditorialElements()) observer.disconnect() })
  observer.observe(document.body, { childList: true, subtree: true })
}
