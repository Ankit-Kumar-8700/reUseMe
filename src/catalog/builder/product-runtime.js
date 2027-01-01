;(() => {
  const site = document.querySelector('.builder-site')
  if (!site) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const motion = () => !reduced.matches && site.dataset.motion !== 'none' && !site.hasAttribute('data-decorative-paused')

  const stages = [...site.querySelectorAll('[data-stage-scroll=true]')]
  if (stages.length) {
    let frame
    function updateStages() {
      if (frame !== undefined) return
      frame = requestAnimationFrame(() => {
        frame = undefined
        for (const stage of stages) {
          const { top, height } = stage.getBoundingClientRect()
          const distance = Math.max(height * .6, 1)
          const progress = motion() ? Math.max(0, Math.min(1, (innerHeight * .5 - top) / distance)) : 1
          stage.style.setProperty('--stage-progress', String(progress))
        }
      })
    }
    window.addEventListener('scroll', updateStages, { passive: true })
    window.addEventListener('resize', updateStages)
    reduced.addEventListener('change', updateStages)
    new MutationObserver(updateStages).observe(site, { attributes: true, attributeFilter: ['data-motion','data-decorative-paused'] })
    updateStages()
  }

  for (const countdown of site.querySelectorAll('[data-countdown]')) {
    const end = Date.parse(countdown.dataset.countdown)
    if (!Number.isFinite(end)) continue
    const clock = countdown.querySelector('[data-countdown-tiles]')
    const tiles = [...clock.querySelectorAll('[data-countdown-tile]')].map((digit) => ({ digit, flip: undefined }))
    const summary = countdown.querySelector('[data-countdown-summary]')
    const ended = countdown.querySelector('[data-countdown-ended]')
    const units = ['day', 'hour', 'minute', 'second']
    const style = getComputedStyle(countdown)
    const duration = parseFloat(style.getPropertyValue('--countdown-flip-time')) || 320
    const offset = -82 * Number(style.getPropertyValue('--countdown-strength') || 1)
    const timing = { duration, easing: style.getPropertyValue('--countdown-ease').trim() || 'ease-out',
      delay: parseFloat(style.getPropertyValue('--countdown-delay')) || 0,
      iterations: Number(style.getPropertyValue('--countdown-repeat')) || 1 }
    const stopFlips = () => {
      for (const tile of tiles) {
        tile.flip?.cancel()
        tile.flip = undefined
      }
    }
    const syncMotion = () => { if (!motion()) stopFlips() }
    const motionObserver = new MutationObserver(syncMotion)
    motionObserver.observe(site, { attributes: true, attributeFilter: ['data-motion','data-decorative-paused'] })
    reduced.addEventListener('change', syncMotion)
    function tick() {
      const remaining = end - Date.now()
      if (remaining <= 0) {
        stopFlips()
        motionObserver.disconnect()
        reduced.removeEventListener('change', syncMotion)
        clock.hidden = true
        if (summary) summary.hidden = true
        ended.hidden = false
        return
      }
      const seconds = Math.ceil(remaining / 1000)
      const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
      tiles.forEach((tile, index) => {
        const text = String(values[index]).padStart(2, '0')
        if (text === tile.digit.textContent) return
        tile.digit.textContent = text
        if (offset && !clock.hidden && motion() && countdown.dataset.countdownFlip === 'true') {
          // Long sequences can span several ticks. Keep the digit current while its flip finishes.
          if (tile.flip?.pending || tile.flip?.playState === 'running') return
          tile.flip = tile.digit.animate?.([{ transform: 'rotateX(' + offset + 'deg)' }, { transform: 'rotateX(0)' }], timing)
        }
      })
      clock.hidden = false
      if (summary) {
        summary.textContent = values.map((value, index) => value + ' ' + units[index] + (value === 1 ? '' : 's')).join(', ')
        summary.hidden = false
      }
      setTimeout(tick, remaining % 1000 || 1000)
    }
    tick()
  }

  const checks = [...site.querySelectorAll('input[data-compare-product]')]
  const compareLinks = [...site.querySelectorAll('a[data-compare-link]')]
  if (!checks.length && !compareLinks.length) return
  const valid = new Set(JSON.parse(site.querySelector('[data-compare-catalog]')?.dataset.compareCatalog || '[]'))
  const preview = location.href.startsWith('about:srcdoc')
  const key = 'reuseme:product-comparison'
  const clean = (items) => Array.isArray(items) ? [...new Set(items.filter((id) => valid.has(id)))].slice(0, 3) : []
  let selected = new Set()
  if (!preview) {
    try { selected = new Set(clean(JSON.parse(sessionStorage.getItem(key) || '[]'))) } catch {}
  }
  const status = document.createElement('p')
  status.className = 'builder-sr'
  status.setAttribute('role', 'status')
  site.append(status)
  const tables = [...site.querySelectorAll('[data-compare-table]')]
  const columns = [...site.querySelectorAll('[data-compare-column]')]
  const groupHeadings = [...site.querySelectorAll('[data-compare-group]')]
  for (const checkbox of checks) {
    const control = checkbox.closest('.store-compare-check')
    if (control) control.hidden = false
  }
  for (const picker of site.querySelectorAll('[data-compare-picker]')) picker.hidden = false
  for (const link of compareLinks) {
    const count = document.createElement('span')
    count.setAttribute('data-compare-count', '')
    link.append(count)
  }
  function update(message) {
    for (const checkbox of checks) checkbox.checked = selected.has(checkbox.dataset.compareProduct)
    for (const cell of columns) cell.hidden = !selected.has(cell.dataset.compareColumn)
    for (const heading of groupHeadings) heading.colSpan = selected.size + 1
    for (const table of tables) table.hidden = !selected.size
    for (const empty of site.querySelectorAll('[data-compare-empty]')) empty.hidden = !!selected.size
    for (const count of site.querySelectorAll('[data-compare-count]')) count.textContent = selected.size ? ' (' + selected.size + ')' : ''
    if (message) status.textContent = message
  }
  function save() {
    const entries = [...selected]
    if (preview) parent.postMessage({ type: 'reuseme:compare-change', entries }, '*')
    else {
      try { sessionStorage.setItem(key, JSON.stringify(entries)) } catch {}
    }
  }
  for (const checkbox of checks) checkbox.addEventListener('change', () => {
    const id = checkbox.dataset.compareProduct
    if (!valid.has(id)) return
    if (!checkbox.checked) selected.delete(id)
    else if (selected.size < 3) selected.add(id)
    else {
      checkbox.checked = false
      status.textContent = 'You can compare up to three products. Remove one to add another.'
      return
    }
    update(selected.size + ' selected for comparison.')
    save()
  })
  for (const button of site.querySelectorAll('[data-compare-clear]')) button.addEventListener('click', () => {
    selected.clear()
    update('Comparison cleared.')
    save()
  })
  if (preview) window.addEventListener('message', (event) => {
    if (event.source !== parent || event.data?.type !== 'reuseme:compare-state') return
    selected = new Set(clean(event.data.entries))
    update()
  })
  update()
})()
