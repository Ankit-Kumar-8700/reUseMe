;(() => {
  const site = document.querySelector('.builder-site')
  if (!site) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const canMove = () => !reduced.matches && site.dataset.motion !== 'none' && !site.hasAttribute('data-decorative-paused')
  for (const video of site.querySelectorAll('.builder-video-card dialog video')) {
    video.closest('dialog').addEventListener('close', () => video.pause())
  }

  for (const gallery of site.querySelectorAll('[data-finish-gallery]')) {
    const frames = [...gallery.querySelectorAll(':scope > .builder-finish-stage > [data-finish-frame]')]
    const buttons = [...gallery.querySelectorAll(':scope > .builder-finish-swatches > [data-finish-choice]')]
    const status = gallery.querySelector('[data-finish-status]')
    for (const button of buttons) button.disabled = button.hasAttribute('data-finish-unavailable')
    function select(index, announce) {
      frames.forEach((frame, position) => {
        frame.toggleAttribute('data-finish-active', position === index)
        frame.inert = position !== index
        if (position === index) frame.removeAttribute('aria-hidden')
        else frame.setAttribute('aria-hidden', 'true')
      })
      buttons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index && !button.disabled)))
      if (announce) status.textContent = buttons[index].textContent.trim() + ' selected'
    }
    const available = buttons.filter((button) => !button.disabled)
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => select(index, true))
      button.addEventListener('keydown', (event) => {
        const current = available.indexOf(button)
        if (current < 0) return
        const next = {
          ArrowLeft: (current + available.length - 1) % available.length,
          ArrowRight: (current + 1) % available.length, Home: 0, End: available.length - 1,
        }[event.key]
        if (next === undefined) return
        event.preventDefault()
        const target = available[next]
        target.focus()
        select(Number(target.dataset.finishChoice), true)
      })
    })
    if (location.href.startsWith('about:srcdoc')) window.addEventListener('message', ({ source, data }) => {
      if (source !== parent || data?.type !== 'reuseme:selection') return
      const index = frames.findIndex((frame) => [...frame.querySelectorAll('[data-studio-element]')]
        .some(({ dataset }) => dataset.studioElement === data.element))
      if (index >= 0) select(index, false)
    })
  }

  for (const specs of site.querySelectorAll('[data-spec-sort=true]')) {
    const table = specs.querySelector('table')
    const buttons = [...table.querySelectorAll('thead button')]
    const body = table.tBodies[0]
    const original = [...body.rows]
    const compare = new Intl.Collator(document.documentElement.lang || 'en', { numeric: true, sensitivity: 'base' })
    let active = -1
    let descending = false
    for (const button of buttons) {
      button.disabled = false
      button.addEventListener('click', () => {
        const column = Number(button.dataset.specColumn)
        descending = active === column && !descending
        active = column
        const direction = descending ? -1 : 1
        const read = (row) => row.cells[column].lastElementChild?.textContent.trim() ?? row.cells[column].textContent.trim()
        const ordered = [...original].sort((a, b) => direction * compare.compare(read(a), read(b)))
        for (const item of buttons) item.parentElement.removeAttribute('aria-sort')
        button.parentElement.setAttribute('aria-sort', descending ? 'descending' : 'ascending')
        body.append(...ordered)
      })
    }
  }

  const stories = [...site.querySelectorAll('[data-pinned-story]')].map((story) => ({
    story, steps: [...story.querySelectorAll('[data-story-step]')],
    wide: matchMedia('(min-width: ' + (Number(story.dataset.storyBreakpoint) || 980) + 'px)'),
  }))
  const heroes = [...site.querySelectorAll('[data-cutout-scale]')]
  let clock
  function update() {
    clock = undefined
    for (const hero of heroes) {
      const progress = canMove() ? Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / Math.max(1, hero.offsetHeight * .65))) : 1
      const initial = Number(hero.dataset.cutoutScale) / 100
      hero.style.setProperty('--cutout-scale', String(initial + (1 - initial) * progress))
    }
    for (const { story, steps, wide } of stories) {
      const pinned = wide.matches && canMove() && story.dataset.storyMotion === 'true' && steps.length > 0 && !!story.querySelector('.builder-pinned-media')
      story.toggleAttribute('data-story-pinned', pinned)
      if (!pinned) {
        steps.forEach((step) => step.removeAttribute('data-story-current'))
        story.style.removeProperty('--story-phase')
        continue
      }
      const middle = innerHeight * .52
      const active = steps.reduce((best, step) => {
        const distance = (item) => Math.abs(item.getBoundingClientRect().top + item.offsetHeight / 2 - middle)
        return distance(step) < distance(best) ? step : best
      }, steps[0])
      steps.forEach((step) => step.toggleAttribute('data-story-current', step === active))
      story.style.setProperty('--story-phase', active.dataset.storyStep)
    }
  }
  const queue = () => { if (clock === undefined) clock = requestAnimationFrame(update) }
  if (stories.length || heroes.length) {
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    reduced.addEventListener('change', queue)
    new MutationObserver(queue).observe(site, { attributes: true, attributeFilter: ['data-motion', 'data-decorative-paused'] })
    update()
  }
})()
