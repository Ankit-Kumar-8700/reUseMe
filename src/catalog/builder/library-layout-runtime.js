function startEpisodePlayers(site) {
  const players = [...site.querySelectorAll('[data-episode-player]')]
  function undock(player) {
    const controls = player.querySelector('.builder-audio-controls')
    if (typeof controls.hidePopover === 'function' && controls.matches(':popover-open')) controls.hidePopover()
    controls.removeAttribute('popover')
    player.removeAttribute('data-audio-docked')
  }
  for (const player of players) {
    const audio = player.querySelector('audio')
    const status = player.querySelector('[data-episode-status]')
    const duration = player.querySelector('[data-episode-duration]')
    const transcript = player.querySelector('[data-episode-transcript]')
    const controls = player.querySelector('.builder-audio-controls')
    const dock = libraryControlButton('Return player to page', () => {
      undock(player)
      audio.focus({ preventScroll: true })
    }, { 'data-audio-undock': '' })
    if (player.dataset.audioPlacement === 'bottom') controls.append(dock)
    const announce = (message) => { status.hidden = false; status.textContent = message }
    const clearPlaying = () => player.removeAttribute('data-audio-playing')
    audio.addEventListener('playing', () => {
      for (const other of players) if (other !== player) {
        other.querySelector('audio').pause()
        undock(other)
      }
      player.setAttribute('data-audio-playing', '')
      if (player.dataset.audioPlacement === 'bottom' && !player.hasAttribute('data-audio-docked')) {
        player.setAttribute('data-audio-docked', '')
        if (typeof controls.showPopover === 'function') {
          controls.setAttribute('popover', 'manual')
          try { controls.showPopover() } catch { controls.removeAttribute('popover') }
        }
      }
    })
    for (const event of ['pause', 'ended', 'waiting', 'emptied', 'error']) audio.addEventListener(event, clearPlaying)
    audio.addEventListener('error', () => announce('This episode could not be played. Check the audio URL.'))
    if (!player.hasAttribute('data-episode-collection')) continue
    const collection = document.getElementById(player.dataset.episodeCollection)
    const episodes = collection?.hasAttribute('data-builder-collection')
      ? [...collection.querySelectorAll('[data-episode-url]')].filter((item) =>
        item.dataset.builderListItem === collection.dataset.builderCollection) : []
    if (!episodes.length) {
      if (audio.hidden) announce('Add audio links to cards in the linked episode collection.')
      continue
    }
    let selection = 0
    const buttons = episodes.map((episode) => {
      const title = episode.querySelector('h2,h3,h4')?.textContent.trim() || 'Episode'
      const button = libraryControlButton('Play episode', async () => {
        const attempt = ++selection
        buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)))
        if (audio.getAttribute('src') !== episode.dataset.episodeUrl) audio.src = episode.dataset.episodeUrl
        audio.hidden = false
        audio.setAttribute('aria-label', title)
        duration.textContent = episode.dataset.episodeDuration
        duration.hidden = !duration.textContent
        transcript.querySelector('p').textContent = episode.dataset.episodeTranscript
        transcript.hidden = !episode.dataset.episodeTranscript
        announce(title)
        try { await audio.play() } catch {
          if (attempt === selection) announce('Could not start ' + title + '. Use the player controls to try again.')
        }
      }, { 'aria-label': 'Play ' + title, 'aria-pressed': 'false', 'aria-controls': player.id, class: 'builder-button builder-outline library-episode-play' })
      episode.append(button)
      return button
    })
  }
}

function startLibraryLayouts(root) {
  const site = root.closest('.builder-site')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const motion = () => !reduced.matches && site.dataset.motion !== 'none' && !document.body.hasAttribute('data-decorative-paused')
  const onScroll = []
  const phone = matchMedia('(width < 640px)')
  startEpisodePlayers(site)
  for (const timeline of site.querySelectorAll('.catalog-timeline')) {
    const entries = [...timeline.children].filter((entry) => entry.matches('[data-component=INFO4]'))
    function updateTimeline() {
      const visible = entries.filter((entry) => entry.getClientRects().length)
      timeline.toggleAttribute('data-timeline-ready', visible.length > 0)
      if (!visible.length) return
      const top = timeline.getBoundingClientRect().top
      const rowPositions = visible.map((entry) => entry.getBoundingClientRect().top + 20)
      const end = rowPositions.at(-1)
      const remaining = Math.max(0, document.documentElement.scrollHeight - innerHeight - scrollY)
      const cursor = Math.max(innerHeight * .64, Math.min(innerHeight, end - remaining))
      const length = Math.max(0, end - top - 20)
      const progress = length ? Math.max(0, Math.min(1, (cursor - top - 20) / length)) : Number(cursor >= end)
      timeline.style.setProperty('--timeline-length', length + 'px')
      timeline.style.setProperty('--timeline-filled', String(progress))
      visible.forEach((entry, index) => {
        entry.dataset.timelineSide = index % 2 ? 'end' : 'start'
        entry.toggleAttribute('data-timeline-reached', rowPositions[index] <= cursor)
      })
    }
    onScroll.push(updateTimeline)
    if ('ResizeObserver' in window) new ResizeObserver(updateTimeline).observe(timeline)
  }
  for (const panel of site.querySelectorAll('[data-listing-map]')) {
    const collection = document.getElementById(panel.dataset.listingMap)
    const buttons = panel.querySelector('[data-listing-map-controls]')
    const status = panel.querySelector('[data-listing-map-status]')
    const map = panel.querySelector('[data-builder-map]')
    const plot = panel.querySelector('[data-listing-map-plot]')
    const pins = plot?.querySelector('.builder-map-pins')
    const route = pins?.querySelector('polyline')
    const views = panel.querySelector('[data-listing-map-views]')
    let phoneView = panel.dataset.mapPhoneView
    if (!collection?.hasAttribute('data-builder-collection')) {
      status.textContent = 'Choose a listing collection to show its locations.'
      continue
    }
    let selected
    let visible = []
    const mapName = panel.querySelector('h2')?.textContent.trim() || 'location overview'
    const records = [...collection.querySelectorAll('[data-list-lat][data-list-lng]')].flatMap((item) => {
      if (item.dataset.builderListItem !== collection.dataset.builderCollection) return []
      const lat = Number(item.dataset.listLat)
      const lng = Number(item.dataset.listLng)
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 85 || Math.abs(lng) > 180) return []
      const title = item.querySelector('h2,h3,h4')?.textContent.trim() || item.dataset.listLocation || 'Listing'
      const button = libraryControlButton(title, () => select(record))
      const pin = pins && libraryControlButton('', () => select(record), { 'aria-label': 'Locate ' + title, class: 'builder-map-pin' })
      const source = libraryControlButton('Show on map', () => {
        select(record)
        phoneView = 'map'
        showView()
        const focus = pin || button
        focus.focus({ preventScroll: true })
        panel.scrollIntoView({ behavior: motion() ? 'smooth' : 'instant', block: 'nearest' })
      }, { 'aria-label': 'Show ' + title + ' on ' + mapName, 'data-map-card-action': '', class: 'builder-button builder-outline' })
      if (!item.matches('a,button')) item.append(source)
      const record = { item, lat, lng, title, button, pin, source }
      return [record]
    })
    buttons.append(...records.map(({ button }) => button))
    if (pins) pins.append(...records.map(({ pin }) => pin))
    if (route && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return
        route.setAttribute('data-route-visible', '')
        observer.disconnect()
      })
      observer.observe(pins)
    }
    function showView() {
      if (plot) plot.hidden = !visible.length || (phone.matches && phoneView !== 'map')
      buttons.hidden = !visible.length || (pins && phone.matches && phoneView === 'map')
      views.hidden = !pins || !phone.matches || !visible.length
      for (const control of views.querySelectorAll('[data-map-view]')) {
        control.setAttribute('aria-pressed', String(control.dataset.mapView === phoneView))
      }
    }
    views.addEventListener('click', (event) => {
      if (!event.target.matches('[data-map-view]')) return
      phoneView = event.target.dataset.mapView
      showView()
    })
    function placePins() {
      if (!pins || !visible.length) {
        route?.removeAttribute('points')
        return
      }
      const minLat = Math.min(...visible.map(({ lat }) => lat))
      const minLng = Math.min(...visible.map(({ lng }) => lng))
      const rangeLat = Math.max(...visible.map(({ lat }) => lat)) - minLat
      const rangeLng = Math.max(...visible.map(({ lng }) => lng)) - minLng
      const points = visible.map(({ pin, lat, lng }, index) => {
        const x = rangeLng ? (lng - minLng) / rangeLng : .5
        const y = rangeLat ? 1 - (lat - minLat) / rangeLat : .5
        const overlapIndex = visible.slice(0, index).filter((entry) => entry.lat === lat && entry.lng === lng).length
        pin.style.setProperty('--pin-x', (12 + x * 76) + '%')
        pin.style.setProperty('--pin-y', (12 + y * 76) + '%')
        pin.style.setProperty('--pin-offset', (overlapIndex * 12) + 'px')
        pin.textContent = String(index + 1)
        return (12 + x * 76) + ',' + (12 + y * 76)
      })
      route?.setAttribute('points', points.join(' '))
    }
    function select(record) {
      selected = record
      records.forEach((entry) => {
        for (const control of [entry.button, entry.pin, entry.source]) control?.setAttribute('aria-pressed', String(entry === record))
        entry.item.toggleAttribute('data-map-card-selected', !!entry.item.querySelector('[data-map-card-action][aria-pressed=true]'))
      })
      status.textContent = record ? `${record.title} · ${record.lat.toFixed(4)}, ${record.lng.toFixed(4)}` : 'No mapped locations in these results.'
      if (!map) return
      const toggle = map.querySelector('[data-map-toggle]')
      const frame = map.querySelector('iframe')
      toggle.disabled = !record
      if (!record) {
        if (frame) { frame.parentElement.hidden = true; frame.remove() }
        toggle.setAttribute('aria-expanded', 'false')
        toggle.textContent = 'Load interactive map'
        return
      }
      const query = new URLSearchParams({
        bbox: [Math.max(-180,record.lng - .12), Math.max(-85,record.lat - .07), Math.min(180,record.lng + .12), Math.min(85,record.lat + .07)].join(','),
        layer: 'mapnik', marker: [record.lat,record.lng].join(','),
      })
      const destination = new URL(map.dataset.mapBase)
      destination.search = query.toString()
      map.dataset.builderMap = destination.href
      map.dataset.mapTitle = record.title + ' location'
      if (frame && frame.src !== map.dataset.builderMap) { frame.src = map.dataset.builderMap; frame.title = map.dataset.mapTitle }
    }
    function update() {
      visible = records.filter(({ item, button, pin }) => {
        const shown = !!item.getClientRects().length
        if (button.hidden === shown) button.hidden = !shown
        if (pin && pin.hidden === shown) pin.hidden = !shown
        return shown
      })
      placePins()
      showView()
      if (!visible.includes(selected)) select(visible[0])
    }
    new MutationObserver(update).observe(collection, { subtree: true, attributes: true, attributeFilter: ['data-catalog-page-hidden','hidden'] })
    window.addEventListener('resize', update)
    update()
  }
  for (const fold of site.querySelectorAll('.library-crumb-middle')) {
    const summary = fold.querySelector('summary')
    function layout() {
      const focus = fold.contains(document.activeElement) && document.activeElement !== summary
      fold.open = !phone.matches || focus
      summary.hidden = !phone.matches
    }
    fold.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !phone.matches || !fold.open) return
      event.stopPropagation()
      fold.open = false
      summary.focus()
    })
    phone.addEventListener('change', layout)
    layout()
  }
  const mobileActions = [...site.querySelectorAll('.library-SIDE10,.library-chat-link,[data-floating-action]')]
  if (mobileActions.length) {
    function stackActions() {
      const height = { left: 0, right: 0 }
      for (const action of mobileActions) {
        const side = action.dataset.floatingSide === 'left' ? 'left' : 'right'
        action.style.setProperty('--library-action-offset', (phone.matches ? height[side] : 0) + 'px')
        if (phone.matches && action.getClientRects().length && getComputedStyle(action).position === 'fixed') {
          height[side] += action.getBoundingClientRect().height + 8
        }
      }
      const space = Math.max(height.left, height.right)
      site.style.setProperty('--library-mobile-stack-space', space ? `calc(${Math.ceil(space)}px + max(1rem,env(safe-area-inset-bottom)))` : '0px')
    }
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(stackActions)
      mobileActions.forEach((action) => observer.observe(action))
    }
    phone.addEventListener('change', stackActions)
    stackActions()
  }
  for (const drawer of site.querySelectorAll('[data-library-drawer]')) {
    const links = drawer.querySelectorAll('div a,div button')
    links.forEach((link, index) => link.style.setProperty('--library-drawer-delay', Math.min(index * 45, 250) + 'ms'))
  }
  for (const nav of site.querySelectorAll('[data-library-indicator] nav')) {
    const indicator = document.createElement('span')
    indicator.className = 'library-nav-indicator'
    indicator.setAttribute('aria-hidden', 'true')
    nav.prepend(indicator)
    const current = () => nav.querySelector('a[aria-current]')
    function position(link = current()) {
      indicator.hidden = !link || !link.getClientRects().length
      if (indicator.hidden) return
      const box = link.getBoundingClientRect()
      const frame = nav.getBoundingClientRect()
      Object.assign(indicator.style, { width: `${box.width}px`, height: `${box.height}px`, translate: `${box.left - frame.left}px ${box.top - frame.top}px` })
    }
    nav.addEventListener('pointerover', (event) => position(event.target.closest('a') || undefined))
    nav.addEventListener('focusin', (event) => position(event.target.closest('a') || undefined))
    nav.addEventListener('pointerleave', () => position())
    nav.addEventListener('focusout', (event) => { if (!nav.contains(event.relatedTarget)) position() })
    window.addEventListener('resize', () => position())
    new MutationObserver(() => position()).observe(nav, { subtree: true, attributes: true, attributeFilter: ['aria-current'] })
    position()
  }
  for (const nav of site.querySelectorAll('[data-library-smart-nav]')) {
    let last = scrollY
    nav.addEventListener('focusin', () => nav.removeAttribute('data-library-nav-hidden'))
    onScroll.push(() => {
      const now = scrollY
      if (Math.abs(now - last) < 4) return
      nav.toggleAttribute('data-library-nav-hidden', now > last && now > nav.offsetHeight && !nav.matches(':focus-within') && !nav.querySelector('[aria-expanded=true]'))
      last = now
    })
  }
  for (const nav of site.querySelectorAll('[data-masthead-shrink-at]')) {
    onScroll.push(() => {
      nav.toggleAttribute('data-masthead-compact', scrollY >= Number(nav.dataset.mastheadShrinkAt))
    })
  }
  for (const rail of site.querySelectorAll('[data-library-section-rail]')) {
    const links = [...rail.querySelectorAll('a[href^="#"]')].flatMap((link) => {
      const section = document.getElementById(link.getAttribute('href').slice(1))
      return section ? [{ link, section }] : []
    })
    onScroll.push(() => {
      const current = [...links].reverse().find(({ section }) => section.getBoundingClientRect().top <= innerHeight * .35)
      for (const { link } of links) {
        if (link === current?.link) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      }
      rail.querySelector('progress').value = 100 * scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)
    })
  }
  for (const toggle of site.querySelectorAll('[data-library-rail-toggle]')) {
    const rail = toggle.closest('.library-icon-rail')
    rail.querySelectorAll('a').forEach((link) => {
      const icon = link.querySelector('[data-library-rail-icon]')
      link.classList.toggle('library-rail-has-icon', !!icon?.textContent.trim())
      const label = link.getAttribute('aria-label') || [...link.childNodes].filter((node) =>
        !(node instanceof Element && node.getAttribute('aria-hidden') === 'true')).map((node) => node.textContent).join('').trim()
      if (label) link.setAttribute('aria-label', label)
      link.dataset.libraryInitial = label.slice(0, 1)
    })
    toggle.addEventListener('click', () => {
      const collapsed = rail.toggleAttribute('data-library-rail-collapsed')
      toggle.setAttribute('aria-expanded', String(!collapsed))
    })
  }
  for (const summary of site.querySelectorAll('[data-library-summary]')) {
    const target = document.getElementById(summary.dataset.librarySummary)
    const form = target?.querySelector('form')
    const list = summary.querySelector('[data-library-summary-items]')
    const total = summary.querySelector('[data-library-summary-total]')
    const selected = new Set(JSON.parse(summary.dataset.librarySummaryFields))
    const prices = new Map(JSON.parse(summary.dataset.librarySummaryPrices).map(({ field, choice, cents }) => [JSON.stringify([field, choice]), cents]))
    const money = new Intl.NumberFormat('en', { style: 'currency', currency: summary.dataset.libraryCurrency })
    const base = Number(summary.dataset.librarySummaryBase)
    if (total) total.value = money.format(base / 100)
    if (!form || (!selected.size && !prices.size)) continue
    let previous = ''
    function update() {
      const entries = new Map()
      let subtotal = base
      for (const field of form.elements) {
        if (field.disabled || !['select-one','radio','checkbox'].includes(field.type)) continue
        if (field.type === 'select-one' ? !field.value : !field.checked) continue
        subtotal += prices.get(JSON.stringify([field.name, field.type === 'checkbox' ? '' : field.value])) ?? 0
        if (!selected.has(field.name)) continue
        const label = (field.type === 'radio' ? field.closest('fieldset')?.querySelector('legend') : field.labels?.[0])?.textContent.trim()
        if (!label) continue
        const choice = field.type === 'checkbox' ? 'Selected' : field.type === 'select-one' ? field.selectedOptions[0].text : field.value
        const values = entries.get(label) ?? []
        entries.set(label, [...values, choice])
      }
      if (total) total.value = money.format(subtotal / 100)
      const signature = JSON.stringify([...entries])
      if (signature === previous) return
      previous = signature
      list.replaceChildren(...[...entries].flatMap(([label, values]) => {
        const term = document.createElement('dt')
        const description = document.createElement('dd')
        term.textContent = label
        description.textContent = values.join(', ')
        return [term, description]
      }))
      list.hidden = !entries.size
    }
    form.addEventListener('change', update)
    form.addEventListener('reset', () => requestAnimationFrame(update))
    update()
  }
  site.querySelectorAll('[data-library-save]').forEach((button) => button.addEventListener('click', () => {
    const saved = button.getAttribute('aria-pressed') !== 'true'
    button.setAttribute('aria-pressed', String(saved))
    button.textContent = saved ? '♥' : '♡'
  }))
  for (const card of site.querySelectorAll('[data-library-flip]')) {
    const front = card.querySelector('[data-library-flip-front]')
    const back = card.querySelector('[data-library-flip-back]')
    const buttons = [...card.querySelectorAll('[data-library-flip-toggle]')]
    buttons.forEach((button) => button.addEventListener('click', () => {
      const flipped = back.hidden
      back.hidden = !flipped
      front.hidden = flipped
      buttons[0].setAttribute('aria-expanded', String(flipped))
      const face = flipped ? back : front
      face.querySelector('[data-library-flip-toggle]').focus({ preventScroll: true })
      if (motion()) face.animate([{ transform: 'perspective(720px) rotateY(-80deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 350, easing: 'ease-out' })
    }))
  }
  for (const faq of site.querySelectorAll('[data-library-faq]')) {
    const rows = [...faq.querySelectorAll('[data-library-question]')]
    if (faq.dataset.libraryFaq === 'INFO11') {
      const categories = [...new Set(rows.map((row) => row.dataset.libraryQuestion))]
      const buttons = ['', ...categories].map((category) => libraryControlButton(category || 'All', () => {
        for (const row of rows) row.hidden = !!category && row.dataset.libraryQuestion !== category
        buttons.forEach((candidate) => candidate.setAttribute('aria-pressed', String(candidate === button)))
      }, { 'aria-pressed': String(!category) }))
      faq.querySelector('[data-library-faq-controls]').append(...buttons)
    } else {
      const questions = rows.flatMap((row) => [...row.querySelectorAll('details')])
      for (const question of questions) question.addEventListener('toggle', () => {
        const answer = question.querySelector('p')
        question.querySelector('.library-chat-typing')?.remove()
        if (!answer) return
        answer.hidden = false
        if (!question.open) return
        for (const other of questions) if (other !== question) other.open = false
        if (!motion()) return
        const typing = document.createElement('span')
        typing.className = 'library-chat-typing'
        typing.setAttribute('aria-hidden', 'true')
        typing.append(...Array.from({ length: 3 }, () => document.createElement('i')))
        answer.hidden = true
        answer.before(typing)
        setTimeout(() => {
          if (!typing.isConnected) return
          typing.remove()
          answer.hidden = false
          if (motion()) answer.animate([{ opacity: 0, translate: '0 .35rem' }, { opacity: 1, translate: 'none' }], { duration: 240, easing: 'ease-out' })
        }, 600)
      })
    }
  }
  for (const group of site.querySelectorAll('[data-library-avatar-picker]')) {
    const quotes = [...group.querySelectorAll('[data-library-quote]')]
    if (quotes.length < 2) continue
    const buttons = quotes.map((quote, index) => {
      const button = libraryControlButton(quote.dataset.libraryQuote, () => show(index), { 'aria-pressed': String(index === 0) })
      const photo = quote.querySelector('img')?.cloneNode()
      if (photo) { photo.alt = ''; photo.removeAttribute('id'); button.prepend(photo) }
      return button
    })
    function show(index) {
      quotes.forEach((quote, i) => { quote.hidden = i !== index; buttons[i].setAttribute('aria-pressed', String(i === index)) })
    }
    group.querySelector('[data-library-avatar-buttons]').append(...buttons)
    show(0)
  }
  for (const ticker of site.querySelectorAll('[data-library-ticker]')) {
    const list = ticker.querySelector('ul')
    const notices = [...list.children]
    const toolbar = ticker.querySelector('.library-ticker-controls')
    if (notices.length < 2) { list.removeAttribute('tabindex'); continue }
    const toggle = ticker.querySelector('[data-library-ticker-toggle]')
    const previous = toolbar.querySelector('[data-ticker-previous]')
    const next = toolbar.querySelector('[data-ticker-next]')
    const progress = toolbar.querySelector('progress')
    const loop = ticker.dataset.libraryLoop !== 'false'
    const interval = Number(ticker.dataset.libraryInterval) * 1000
    let index = 0
    let paused = ticker.dataset.libraryAuto === 'false'
    let elapsed = 0
    let previousTime = performance.now()
    let touch
    function draw(direction = 0) {
      notices.forEach((notice, position) => { notice.hidden = position !== index })
      previous.disabled = !loop && index === 0
      next.disabled = !loop && index === notices.length - 1
      toggle.hidden = !motion()
      toggle.textContent = paused ? 'Play notices' : 'Pause notices'
      progress.hidden = !motion() || paused
      progress.value = 100 * elapsed / interval
      list.setAttribute('aria-live', paused || !motion() ? 'polite' : 'off')
      if (direction && motion()) notices[index].animate([{ translate: direction < 0 ? '0 -.65rem' : '0 .65rem', opacity: 0 },
        { translate: 'none', opacity: 1 }], Number(ticker.dataset.libraryTickerDuration))
    }
    function go(direction) {
      if (!loop && (index + direction < 0 || index + direction >= notices.length)) return
      index = (index + direction + notices.length) % notices.length
      elapsed = 0
      draw(direction)
    }
    previous.addEventListener('click', () => go(-1))
    next.addEventListener('click', () => go(1))
    toggle.addEventListener('click', () => {
      paused = !paused
      if (!paused && !loop && index === notices.length - 1) { index = 0; elapsed = 0 }
      draw()
    })
    list.addEventListener('keydown', (event) => {
      if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)) return
      event.preventDefault()
      go(['ArrowUp','ArrowLeft'].includes(event.key) ? -1 : 1)
    })
    list.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch') touch = { id: event.pointerId, x: event.clientX, y: event.clientY }
    })
    list.addEventListener('pointerup', (event) => {
      if (touch?.id !== event.pointerId) return
      const distance = event.clientX - touch.x
      if (Math.abs(distance) > Math.max(40, Math.abs(event.clientY - touch.y))) go(distance < 0 ? 1 : -1)
      touch = undefined
    })
    list.addEventListener('pointercancel', () => { touch = undefined })
    reduced.addEventListener('change', () => draw())
    new MutationObserver(() => draw()).observe(document.body, { attributeFilter: ['data-decorative-paused'] })
    setInterval(() => {
      const now = performance.now()
      const delta = Math.min(250, now - previousTime)
      previousTime = now
      if (paused || document.hidden || !motion() || ticker.matches(':hover,:focus-within')) return
      elapsed += delta
      if (elapsed >= interval) {
        if (!loop && index === notices.length - 1) { paused = true; elapsed = 0; draw() }
        else go(1)
      } else progress.value = 100 * elapsed / interval
    }, 100)
    toolbar.hidden = false
    draw()
  }
  for (const stage of site.querySelectorAll('[data-library-pointer-glow]')) stage.addEventListener('pointermove', (event) => {
    if (!motion() || event.pointerType === 'touch') return
    const box = stage.getBoundingClientRect()
    stage.style.setProperty('--library-glow-x', `${event.clientX - box.left}px`)
    stage.style.setProperty('--library-glow-y', `${event.clientY - box.top}px`)
  })
  for (const stage of site.querySelectorAll('[data-library-parallax]')) onScroll.push(() => {
    if (!motion()) return
    const p = Math.max(-1, Math.min(1, (innerHeight / 2 - stage.getBoundingClientRect().top) / innerHeight))
    stage.style.setProperty('--library-parallax-progress', String(p))
  })
  for (const footer of site.querySelectorAll('.builder-FOOT9')) onScroll.push(() => {
    const frame = footer.getBoundingClientRect()
    const progress = Math.max(0, Math.min(1, (innerHeight - frame.top) / Math.max(1, Math.min(frame.height, innerHeight) * .65)))
    footer.style.setProperty('--library-footer-progress', String(progress))
  })

  const switches = [...site.querySelectorAll('[data-library-theme]')]
  if (switches.length) {
    const system = matchMedia('(prefers-color-scheme: dark)')
    let choice = switches[0].dataset.libraryTheme
    function apply() {
      site.dataset.libraryColor = choice === 'system' ? system.matches ? 'dark' : 'light' : choice
      for (const control of switches) {
        control.querySelector('select').value = choice
        for (const button of control.querySelectorAll('[data-library-theme-choice]')) {
          button.setAttribute('aria-pressed', String(button.dataset.libraryThemeChoice === site.dataset.libraryColor))
        }
      }
    }
    for (const control of switches) {
      control.querySelector('select').addEventListener('change', (event) => { choice = event.target.value; apply() })
      control.querySelector('.library-theme-swatches').hidden = false
      for (const button of control.querySelectorAll('[data-library-theme-choice]')) {
        button.addEventListener('click', () => { choice = button.dataset.libraryThemeChoice; apply() })
      }
    }
    system.addEventListener('change', apply)
    apply()
  }
  if (onScroll.length) {
    let waiting = false
    const update = () => { waiting = false; onScroll.forEach((refresh) => refresh()) }
    window.addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(update) } }, { passive: true })
    window.addEventListener('resize', update)
    update()
  }
}
