function animateBuilderFilter(items, before, duration = 240, exitsOnly = false) {
  if (!Element.prototype.animate) return
  for (const item of items) {
    const old = before.get(item)
    if (!item.getClientRects().length) {
      if (!old || item.dataset.elementExit === 'none' || (exitsOnly && !item.dataset.elementExit)) continue
      const snapshot = item.cloneNode(true)
      snapshot.removeAttribute('id')
      snapshot.removeAttribute('data-catalog-page-hidden')
      snapshot.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'))
      snapshot.inert = true
      snapshot.setAttribute('aria-hidden', 'true')
      Object.assign(snapshot.style, {
        position: 'fixed', inset: old.top + 'px auto auto ' + old.left + 'px',
        width: old.width + 'px', height: old.height + 'px', margin: '0', pointerEvents: 'none', zIndex: '2',
      })
      document.body.append(snapshot)
      const transition = animateElementExit(snapshot, 'shrink-out', duration * .625)
      if (transition) transition.finished.then(() => snapshot.remove(), () => snapshot.remove())
      else snapshot.remove()
      continue
    }
    if (exitsOnly) continue
    if (!old) item.animate([{ scale: .96, opacity: 0 }, { scale: 1, opacity: 1 }], { duration, easing: 'ease-out' })
    else {
      const next = item.getBoundingClientRect()
      const dx = old.left - next.left
      const dy = old.top - next.top
      if (dx || dy) item.animate([{ translate: dx + 'px ' + dy + 'px' }, { translate: '0 0' }], { duration, easing: 'ease-out' })
    }
  }
}

function initializeConstructionElements() {
  const main = document.querySelector('.builder-site :is(#content,[data-shared-catalog-content])')
  if (!main) return false
  for (const comparison of main.querySelectorAll('[data-builder-compare]')) {
    const range = comparison.querySelector('input[type=range]')
    if (!range) continue
    const update = () => comparison.style.setProperty('--compare-position', range.value + '%')
    range.addEventListener('input', update)
    range.addEventListener('focus', () => comparison.removeAttribute('data-compare-hint'))
    range.addEventListener('pointerdown', () => comparison.removeAttribute('data-compare-hint'))
    update()
  }
  for (const map of document.querySelectorAll('[data-builder-map]')) {
    const button = map.querySelector('[data-map-toggle]')
    const panel = button.nextElementSibling
    button.addEventListener('click', () => {
      const open = panel.hidden
      panel.hidden = !open
      button.setAttribute('aria-expanded', String(open))
      button.textContent = open ? 'Close interactive map' : 'Load interactive map'
      if (!open) {
        panel.replaceChildren()
        return
      }
      const frame = document.createElement('iframe')
      frame.src = map.dataset.builderMap
      frame.title = map.dataset.mapTitle
      frame.loading = 'lazy'
      frame.referrerPolicy = 'no-referrer'
      frame.width = '640'
      frame.height = '360'
      panel.append(frame)
    })
  }
  initializeVenueHours()
  for (const form of main.querySelectorAll('[data-builder-quote]')) initializeQuoteSteps(form)
  initializeMobileDocks()
  return true
}

function initializeVenueHours() {
  const week = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
  const footers = [...document.querySelectorAll('.builder-hours-footer')]
  const badges = [...document.querySelectorAll('[data-venue-hours]')].map((badge) => ({
    badge, hours: JSON.parse(badge.dataset.venueHours), fallback: badge.textContent,
  }))
  const update = () => {
    const now = new Date()
    const day = (element) => new Date(venueDate(now, element.dataset.hoursTimeZone) + 'T00:00:00Z').getUTCDay()
    for (const footer of footers) {
      const row = footer.querySelector('[data-office-day="' + day(footer) + '"]')
      const previous = footer.querySelector('[data-office-day][aria-current=date]')
      if (row === previous) continue
      previous?.removeAttribute('aria-current')
      previous?.querySelector('[data-hours-today]')?.remove()
      if (!row) continue
      row.setAttribute('aria-current', 'date')
      const label = document.createElement('span')
      label.dataset.hoursToday = ''
      label.textContent = ' (today)'
      row.firstElementChild.append(label)
    }
    for (const { badge, hours, fallback } of badges) {
      const index = day(badge)
      const hoursToday = hours[(index + 6) % 7]?.trim()
      const label = hoursToday ? week[index] + ' · ' + hoursToday : fallback
      if (badge.textContent !== label) badge.textContent = label
    }
  }
  update()
  if (footers.length || badges.length) {
    const timer = setInterval(update, 60000)
    window.addEventListener('pagehide', (event) => { if (!event.persisted) clearInterval(timer) })
    window.addEventListener('pageshow', update)
  }
}

function initializeMobileDocks() {
  const docks = [...document.querySelectorAll('.builder-mobile-dock')]
  if (!docks.length) return
  const fixed = docks.filter((dock) => dock.dataset.dockFixed === 'true')
  const reserveSpace = () => {
    const height = Math.max(0, ...fixed.map((dock) => dock.offsetHeight))
    document.documentElement.style.setProperty('--mobile-dock-height', height ? height + 8 + 'px' : '0px')
  }
  const sizes = new ResizeObserver(reserveSpace)
  for (const dock of docks) {
    const viewport = matchMedia('(max-width: ' + dock.dataset.dockMax + 'px)')
    const update = () => dock.toggleAttribute('data-dock-visible', viewport.matches)
    dock.setAttribute('data-dock-managed', '')
    viewport.addEventListener('change', update)
    update()
    if (dock.dataset.dockFixed === 'true') sizes.observe(dock)
    if (dock.dataset.dockHighlight === 'true') initializeDockHighlight(dock)
  }
  reserveSpace()
}

function initializeDockHighlight(dock) {
  const links = [...dock.querySelectorAll('.builder-button[href]')]
  const currentPage = links.find((link) => link.getAttribute('aria-current') === 'page')
  const sections = links.flatMap((link) => {
    const destination = link.getAttribute('href')
    if (!destination.startsWith('#') || link.hasAttribute('data-page')) return []
    const section = document.getElementById(destination.slice(1))
    return section ? [{ link, section }] : []
  })
  let hovered
  let scheduled

  function update() {
    scheduled = undefined
    const visibleSection = sections.find(({ section }) => {
      const { top, bottom } = section.getBoundingClientRect()
      const midpoint = innerHeight * .42
      return bottom > top && top <= midpoint && bottom >= midpoint
    })?.link
    const current = visibleSection || currentPage
    for (const { link } of sections) {
      if (link === current && link !== currentPage) link.setAttribute('aria-current', 'location')
      else if (link !== currentPage) link.removeAttribute('aria-current')
    }
    const focused = links.find((link) => link.matches(':focus-visible'))
    const active = focused || hovered || current
    const rect = active?.getBoundingClientRect()
    const bounds = dock.getBoundingClientRect()
    const visible = !!rect?.width && !!bounds.width
    dock.toggleAttribute('data-dock-indicated', visible)
    if (!visible) return
    dock.style.setProperty('--dock-x', rect.left - bounds.left + 'px')
    dock.style.setProperty('--dock-y', rect.bottom - bounds.top - 3 + 'px')
    dock.style.setProperty('--dock-width', rect.width + 'px')
  }
  function schedule() {
    if (scheduled === undefined) scheduled = requestAnimationFrame(update)
  }
  for (const link of links) {
    link.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return
      hovered = link
      schedule()
    })
    link.addEventListener('pointerleave', () => { hovered = undefined; schedule() })
  }
  dock.addEventListener('focusin', schedule)
  dock.addEventListener('focusout', schedule)
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  window.addEventListener('hashchange', schedule)
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(dock)
  update()
}

function initializeQuoteSteps(form) {
  const steps = [...form.querySelectorAll('[data-quote-step]')]
  const review = steps.at(-1)
  const summary = review.querySelector('[data-quote-summary]')
  const progress = form.querySelector('.builder-form-progress')
  const next = form.querySelector('[data-quote-next]')
  const back = form.querySelector('[data-quote-back]')
  const error = form.querySelector('[data-quote-error]')
  const photo = form.querySelector('[data-quote-photo]')
  const last = steps.length - 1
  let current = 0
  const availableSteps = () => steps.filter((step) => step === review || !step.hasAttribute('data-condition-hidden') &&
    !!step.querySelector(':is(input,select,textarea):not(:disabled)'))

  function summarize() {
    const values = []
    for (const step of steps.slice(0, last)) {
      for (const control of step.querySelectorAll('input, select, textarea')) {
        if (control.disabled || ['radio', 'checkbox'].includes(control.type) && !control.checked) continue
        const answer = control.type === 'file' ? control.files[0]?.name : control.value
        if (!answer) continue
        const label = control.type === 'radio' ? control.closest('.ph-booking-choices')?.querySelector('legend') : control.labels?.[0]
        values.push([(label?.textContent || control.name).trim(), answer])
      }
    }
    if (!values.length) values.push(['Details', 'No details were entered.'])
    summary.replaceChildren(...values.flatMap(([label, answer]) => {
      const term = document.createElement('dt')
      term.textContent = label
      const description = document.createElement('dd')
      description.textContent = answer
      return [term, description]
    }))
  }
  function show(index, focus = true) {
    const available = availableSteps()
    const active = available.includes(steps[index]) ? steps[index] : available.findLast((step) => steps.indexOf(step) < index) ?? available[0]
    current = steps.indexOf(active)
    steps.forEach((step, position) => {
      step.hidden = step !== active
      const indicator = progress.children[position]
      indicator.hidden = !available.includes(step)
      indicator.toggleAttribute('data-quote-complete', position < current)
      if (position === current) indicator.setAttribute('aria-current', 'step')
      else indicator.removeAttribute('aria-current')
    })
    progress.style.setProperty('--quote-count', String(available.length))
    back.hidden = active === available[0]
    next.hidden = current === last
    error.hidden = true
    if (current === last) summarize()
    if (focus) active.querySelector('legend').focus()
  }
  function validatePhoto() {
    if (!photo) return
    const file = photo.files[0]
    const max = Number(photo.dataset.quotePhoto)
    photo.setCustomValidity(file && (file.size > max * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
      ? 'Choose a JPEG, PNG or WebP image up to ' + max + ' MB.' : '')
  }
  function validate(index) {
    validatePhoto()
    const invalid = [...steps[index].querySelectorAll('input, select, textarea')].find((control) => !control.checkValidity())
    if (!invalid) return true
    if (index !== current) show(index, false)
    error.textContent = invalid.closest('[data-quote-invalid]')?.dataset.quoteInvalid || invalid.validationMessage
    error.hidden = false
    invalid.focus()
    invalid.reportValidity()
    return false
  }
  const advance = () => {
    if (current >= last || form.dataset.submissionState === 'sending' || !validate(current)) return
    const nextStep = availableSteps().find((step) => steps.indexOf(step) > current)
    if (nextStep) show(steps.indexOf(nextStep))
  }
  next.addEventListener('click', advance)
  back.addEventListener('click', () => {
    const previous = availableSteps().findLast((step) => steps.indexOf(step) < current)
    if (previous && form.dataset.submissionState !== 'sending') show(steps.indexOf(previous))
  })
  form.addEventListener('reuseme:conditions', () => show(current, false))
  form.addEventListener('input', () => { error.hidden = true })
  form.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || current === last || !event.target.matches('input:not([type=file])')) return
    event.preventDefault()
    advance()
  })
  form.addEventListener('submit', (event) => {
    if (current === last && steps.slice(0, last).every((_, index) => validate(index))) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }, true)
  form.addEventListener('reset', () => show(0))
  if (location.href.startsWith('about:srcdoc')) window.addEventListener('message', (event) => {
    if (event.source !== parent || event.data?.type !== 'reuseme:selection' || !event.data.scroll) return
    const index = steps.findIndex((step) => [...step.querySelectorAll('[data-studio-element]')]
      .some((item) => item.dataset.studioElement === event.data.element))
    if (index >= 0) show(index, false)
  })
  form.setAttribute('data-quote-ready', '')
  progress.hidden = false
  form.querySelector('.builder-quote-controls').hidden = false
  show(0, false)
}

if (document.body.matches('.builder-site,[data-shared-catalog-page]') && !initializeConstructionElements()) {
  const observer = new MutationObserver(() => { if (initializeConstructionElements()) observer.disconnect() })
  observer.observe(document.body, { childList: true, subtree: true })
}
