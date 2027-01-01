function libraryControlButton(label, click, attributes = {}) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = label
  for (const [key, value] of Object.entries(attributes)) button.setAttribute(key, value)
  button.addEventListener('click', click)
  return button
}

function libraryResultsControls(collection, items, actions) {
  const controls = [...document.querySelectorAll('[data-catalog-results-control]')].filter((control) =>
    !control.hidden && (control.dataset.catalogTarget
      ? control.dataset.catalogTarget === collection.id : control.closest('[data-builder-collection]') === collection))
  const pagers = controls.filter((control) => /^PAGE[1345789]$/.test(control.dataset.catalogResultsControl))
  const pager = pagers[0]
  const kind = pager?.dataset.catalogResultsControl
  let initial = ''
  let low = 0
  let high = Infinity
  let priceFiltered = false
  const name = (item) => (item.querySelector('h2,h3,h4')?.textContent || item.textContent).trim()
  const priced = items.filter((item) => item.dataset.storePrice !== undefined || item.dataset.catalogPrice !== undefined)
  const prices = priced.map((item) => Number(item.dataset.storePrice ?? item.dataset.catalogPrice))
  const priceOf = (item) => Number(item.dataset.storePrice ?? item.dataset.catalogPrice)
  for (const control of controls) {
    const body = control.querySelector('[data-catalog-control-body]')
    const hint = control.querySelector('[data-catalog-control-hint]')
    const applies = !pagers.includes(control) || control.dataset.catalogResultsControl === kind
    hint.hidden = applies || !control.hasAttribute('data-catalog-control-preview')
    if (!applies) {
      hint.textContent = 'This collection already uses a different pagination style.'
      continue
    }
    if (control.dataset.catalogResultsControl === 'BROWSE6') {
      const buttons = ['Grid', 'List'].map((label) => {
        const button = libraryControlButton(label, () => select(label, true), { 'aria-label': label })
        const icon = document.createElement('span')
        icon.className = 'library-view-' + label.toLowerCase()
        icon.setAttribute('aria-hidden', 'true')
        button.prepend(icon)
        return button
      })
      function select(label, animate = false) {
        const before = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches &&
          !document.body.matches('[data-motion=none],[data-decorative-paused]') ?
          new Map(items.filter((item) => item.getClientRects().length).map((item) => [item, item.getBoundingClientRect()])) : undefined
        collection.toggleAttribute('data-library-list', label === 'List')
        buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.getAttribute('aria-label') === label)))
        if (before) animateBuilderFilter(items, before, 240)
      }
      body.append(...buttons)
      select(control.dataset.listDefault === 'true' ? 'List' : 'Grid')
    }
    if (control.dataset.catalogResultsControl === 'PAGE6') {
      const letters = new Set(items.map((item) => name(item).slice(0, 1).toUpperCase()))
      const buttons = ['', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((letter) => {
        const button = libraryControlButton(letter || 'All', () => {
          initial = letter
          buttons.forEach((candidate) => candidate.setAttribute('aria-pressed', String(candidate === button)))
          actions.reset()
        }, { 'aria-pressed': String(!letter) })
        button.disabled = !!letter && !letters.has(letter)
        return button
      })
      body.append(...buttons)
    }
    if (control.dataset.catalogResultsControl === 'BROWSE5' && prices.length) {
      const min = Math.min(...prices)
      const max = Math.max(...prices)
      const money = new Intl.NumberFormat(undefined, { style: 'currency', currency: control.dataset.libraryCurrency || 'USD' })
      const chart = document.createElement('div')
      chart.className = 'library-price-distribution'
      chart.setAttribute('aria-hidden', 'true')
      const bins = Array(10).fill(0)
      prices.forEach((price) => bins[Math.min(9, Math.floor(10 * (price - min) / Math.max(1, max - min)))]++)
      bins.forEach((count) => {
        const bar = document.createElement('span')
        bar.style.blockSize = `${10 + count / Math.max(1, ...bins) * 90}%`
        chart.append(bar)
      })
      body.append(chart)
      const track = document.createElement('div')
      track.className = 'library-price-track'
      body.append(track)
      const range = ['Minimum price','Maximum price'].map((label, index) => {
        const wrapper = document.createElement('label')
        const input = document.createElement('input')
        const value = document.createElement('output')
        input.type = 'range'
        input.min = String(min / 100)
        input.max = String(max / 100)
        input.step = '.01'
        input.value = String((index ? max : min) / 100)
        input.disabled = min === max
        input.id = `${control.id}-price-${index}`
        wrapper.htmlFor = input.id
        wrapper.id = input.id + '-label'
        input.setAttribute('aria-labelledby', wrapper.id)
        value.setAttribute('for', input.id)
        track.append(input)
        wrapper.textContent = label
        body.append(wrapper, value)
        return { input, value }
      })
      function updateBounds(source) {
        const [start, end] = range.map(({ input }) => input)
        if (start.valueAsNumber > end.valueAsNumber) {
          if (source === start) start.value = end.value
          else end.value = start.value
        }
        low = Math.round(start.valueAsNumber * 100)
        high = Math.round(end.valueAsNumber * 100)
        priceFiltered = low !== min || high !== max
        track.style.setProperty('--range-start', `${100 * (low - min) / Math.max(1, max - min)}%`)
        track.style.setProperty('--range-end', `${min === max ? 100 : 100 * (high - min) / (max - min)}%`)
        range.forEach(({ input, value }) => {
          value.value = money.format(input.valueAsNumber)
          input.setAttribute('aria-valuetext', value.value)
        })
      }
      range.forEach(({ input }) => input.addEventListener('input', () => { updateBounds(input); actions.reset() }))
      updateBounds()
    } else if (control.dataset.catalogResultsControl === 'BROWSE5') {
      body.textContent = 'Add priced items to filter by price.'
    }
  }

  const inc = ['PAGE3','PAGE4','PAGE7'].includes(kind)
  const watching = new Map()
  const grid = collection.querySelector('.builder-grid')
  let pending
  let placeholders = []
  function update(current, first, last, count, pages) {
    if (pending) cancelAnimationFrame(pending)
    pending = undefined
    for (const placeholder of placeholders) placeholder.remove()
    placeholders = []
    grid.removeAttribute('aria-busy')
    for (const control of pagers.filter((entry) => entry.dataset.catalogResultsControl === kind)) {
      const body = control.querySelector('[data-catalog-control-body]')
      const hadFocus = body.contains(document.activeElement)
      watching.get(control)?.disconnect()
      body.replaceChildren()
      if (inc) {
        if (kind === 'PAGE7') {
          const progress = document.createElement('progress')
          progress.max = Math.max(1, count)
          progress.value = last
          progress.setAttribute('aria-label', `${last} of ${count} results shown`)
          body.append(progress, `${last} of ${count}`)
        }
        if (last < count) {
          function showMore(focus) {
            if (pending) return
            if (matchMedia('(prefers-reduced-motion: reduce)').matches ||
                document.body.dataset.motion === 'none' || document.body.hasAttribute('data-decorative-paused')) {
              actions.more(focus)
              return
            }
            if (kind === 'PAGE4') {
              const visibleItem = items.find((item) => item.getClientRects().length)
              const height = visibleItem ? visibleItem.getBoundingClientRect().height : 140
              const batch = Math.min(count - last, Number(control.dataset.catalogSize) || Number(collection.dataset.size), 6)
              placeholders = Array.from({ length: batch }, () => {
                const card = document.createElement('div')
                card.className = 'library-result-skeleton'
                card.style.minHeight = Math.max(60, Math.min(450, Math.round(height))) + 'px'
                card.setAttribute('aria-hidden', 'true')
                return card
              })
              grid.append(...placeholders)
              grid.setAttribute('aria-busy', 'true')
            } else if (kind === 'PAGE3') {
              const status = document.createElement('span')
              status.className = 'library-load-more-spinner'
              status.setAttribute('aria-hidden', 'true')
              more.append(status)
              more.setAttribute('aria-busy', 'true')
            }
            pending = requestAnimationFrame(() => {
              pending = requestAnimationFrame(() => {
                pending = undefined
                actions.more(focus, true)
              })
            })
          }
          const more = libraryControlButton(control.dataset.catalogControlLabel, () => showMore(true))
          body.append(more)
          if (kind === 'PAGE4' && 'IntersectionObserver' in window) {
            const toggle = libraryControlButton(control.dataset.infinitePaused ? 'Resume automatic loading' : 'Stop automatic loading', () => {
              if (control.dataset.infinitePaused) delete control.dataset.infinitePaused
              else control.dataset.infinitePaused = 'true'
              update(current, first, last, count, pages)
            })
            body.append(toggle)
            if (!control.dataset.infinitePaused) {
              const observer = new IntersectionObserver(([entry]) => {
                if (entry.isIntersecting && !control.dataset.infinitePaused) {
                  observer.disconnect()
                  showMore(false)
                }
              })
              watching.set(control, observer)
              observer.observe(more)
            }
          }
        }
      } else if (pages > 1 && kind === 'PAGE8') {
        const slider = document.createElement('input')
        slider.type = 'range'
        slider.min = '1'
        slider.max = String(pages)
        slider.value = String(current + 1)
        slider.setAttribute('aria-label', 'Results page')
        const label = document.createElement('output')
        label.textContent = `Page ${current + 1} of ${pages}`
        slider.addEventListener('input', () => { label.textContent = `Page ${slider.value} of ${pages}` })
        slider.addEventListener('change', () => actions.go(slider.valueAsNumber - 1))
        body.append(slider, label)
      } else if (pages > 1 && kind === 'PAGE9') {
        const prev = libraryControlButton('←', () => actions.go(current - 1), { 'aria-label': 'Previous results page' })
        const next = libraryControlButton('→', () => actions.go(current + 1), { 'aria-label': 'Next results page' })
        const ring = document.createElement('span')
        ring.className = 'library-page-ring'
        ring.style.setProperty('--library-progress', `${100 * (current + 1) / pages}%`)
        ring.textContent = `${current + 1} of ${pages}`
        prev.disabled = current === 0; next.disabled = current === pages - 1
        body.append(prev, ring, next)
      } else if (pages > 1) {
        let prior = -1
        for (let index = 0; index < pages; index++) {
          if (kind === 'PAGE1' && pages > 9 && index > 0 && index < pages - 1 && Math.abs(index - current) > 2) continue
          if (prior >= 0 && index > prior + 1) body.append('…')
          const button = libraryControlButton(kind === 'PAGE5' ? '•' : String(index + 1), () => actions.go(index),
            { 'aria-label': `Results page ${index + 1}` })
          if (index === current) button.setAttribute('aria-current', 'page')
          body.append(button)
          prior = index
        }
      }
      if (hadFocus) (body.querySelector('[aria-current],input,button:not(:disabled)') ?? control).focus({ preventScroll: true })
    }
  }

  return { enabled: controls.length > 0, override: !!pager, increase: inc, size: Number(pager?.dataset.catalogSize), update,
    matches: (item) => (!initial || name(item).toUpperCase().startsWith(initial)) &&
      (!priceFiltered || (priceOf(item) >= low && priceOf(item) <= high)) }
}
