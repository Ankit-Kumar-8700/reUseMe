(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const phone = matchMedia('(max-width: 719px)')
  const motion = () => !reduced.matches && document.body.dataset.motion !== 'none' &&
    !document.body.hasAttribute('data-decorative-paused')

  for (const workflow of document.querySelectorAll('[data-workflow]')) {
    const controls = workflow.querySelector('[data-workflow-controls]')
    const buttons = [...controls.querySelectorAll('[role=tab]')]
    const panels = [...workflow.querySelectorAll(':scope > .builder-workflow-panels > [data-workflow-panel]')]
    if (!panels.length) continue
    const disclosures = panels.map((panel) => panel.querySelector(':scope > details'))
    const summaries = disclosures.map((disclosure) => disclosure.querySelector(':scope > summary'))
    const compact = matchMedia('(width < ' + (Number(workflow.dataset.workflowBreakpoint) || 720) + 'px)')
    const pause = controls.querySelector('[data-workflow-pause]')
    const progress = controls.querySelector('.builder-workflow-progress i')
    const interval = Number(workflow.dataset.workflowInterval) * 1000
    const autoplay = workflow.dataset.workflowAuto === 'true' && panels.length > 1
    let current = 0
    let playing = autoplay
    let visible = !('IntersectionObserver' in window)
    let timer, progressAnimation

    function resetClock() {
      clearTimeout(timer)
      progressAnimation?.cancel()
      pause.textContent = playing ? 'Pause tabs' : 'Play tabs'
      pause.hidden = !autoplay || !motion()
      const active = playing && !compact.matches && visible && motion() && !document.hidden &&
        !workflow.matches(':hover') && !workflow.contains(document.activeElement)
      if (!active) return
      progressAnimation = progress.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], interval)
      timer = setTimeout(() => select((current + 1) % panels.length), interval)
    }

    function select(index) {
      current = index
      controls.hidden = compact.matches
      panels.forEach((panel, position) => {
        const selected = position === current
        const disclosure = disclosures[position]
        panel.hidden = !compact.matches && !selected
        summaries[position].hidden = !compact.matches
        disclosure.open = selected
        if (compact.matches) {
          panel.removeAttribute('role')
          panel.removeAttribute('aria-labelledby')
          panel.removeAttribute('tabindex')
        } else {
          panel.setAttribute('role', 'tabpanel')
          panel.setAttribute('aria-labelledby', buttons[position].id)
          panel.tabIndex = selected ? 0 : -1
        }
        buttons[position].setAttribute('aria-selected', String(selected))
        buttons[position].tabIndex = selected ? 0 : -1
      })
      resetClock()
    }

    buttons.forEach((button, index) => {
      button.addEventListener('click', () => { playing = false; select(index) })
      button.addEventListener('keydown', (event) => {
        const locations = { ArrowLeft: (index + buttons.length - 1) % buttons.length,
          ArrowRight: (index + 1) % buttons.length, Home: 0, End: buttons.length - 1 }
        if (!Object.hasOwn(locations, event.key)) return
        event.preventDefault()
        playing = false
        select(locations[event.key])
        buttons[current].focus()
      })
    })
    summaries.forEach((summary, index) => summary.addEventListener('click', () => {
      if (compact.matches && !disclosures[index].open) {
        current = index
        disclosures.forEach((other, position) => { if (position !== index) other.open = false })
      }
    }))
    pause.addEventListener('click', () => { playing = !playing; resetClock() })
    compact.addEventListener('change', () => {
      const focused = document.activeElement
      const focusControl = controls.contains(focused) || focused === panels[current]
      const focusSummary = summaries.includes(focused)
      select(current)
      if (compact.matches && focusControl) summaries[current].focus({ preventScroll: true })
      if (!compact.matches && focusSummary) buttons[current].focus({ preventScroll: true })
    })
    reduced.addEventListener('change', resetClock)
    document.addEventListener('visibilitychange', resetClock)
    for (const event of ['mouseenter', 'mouseleave', 'focusin', 'focusout']) {
      workflow.addEventListener(event, () => setTimeout(resetClock))
    }
    new MutationObserver(resetClock).observe(document.body, { attributes: true, attributeFilter: ['data-motion','data-decorative-paused'] })
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      resetClock()
    }).observe(workflow)
    if (location.href.startsWith('about:srcdoc')) window.addEventListener('message', ({ source, data }) => {
      if (source !== parent || data?.type !== 'reuseme:selection') return
      const index = panels.findIndex((panel) => [...panel.querySelectorAll('[data-studio-element]')]
        .some(({ dataset }) => dataset.studioElement === data.element))
      if (index >= 0) { playing = false; select(index) }
    })
    select(0)
  }

  const charts = document.querySelectorAll('[data-chart]')
  if ('IntersectionObserver' in window && charts.length) {
    const observe = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) if (isIntersecting) {
        target.setAttribute('data-chart-visible', '')
        observe.unobserve(target)
      }
    })
    charts.forEach((chart) => observe.observe(chart))
  }

  for (const wall of document.querySelectorAll('[data-wall-motion=true]')) {
    for (const column of wall.querySelectorAll(':scope > .builder-wall-columns > *')) {
      const source = column.matches('[data-wall-column-duration]') ? column : column.querySelector('[data-wall-column-duration]')
      const duration = Number(source?.dataset.wallColumnDuration)
      if (duration) column.style.setProperty('--wall-column-cycle', duration + 's')
    }
    const button = wall.querySelector('[data-wall-pause]')
    const update = () => { button.hidden = !motion() || phone.matches }
    button.addEventListener('click', () => {
      const paused = wall.toggleAttribute('data-wall-paused')
      button.textContent = paused ? 'Play testimonials' : 'Pause testimonials'
    })
    reduced.addEventListener('change', update)
    phone.addEventListener('change', update)
    new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ['data-motion','data-decorative-paused'] })
    update()
  }
})()
