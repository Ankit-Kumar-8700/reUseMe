function setupDeveloperNav(nav, phone, tablet) {
  const trigger = nav.querySelector('[data-dev-menu]')
  const panel = nav.querySelector('[data-dev-nav-panel]')
  const closeButton = nav.querySelector('[data-dev-menu-close]')
  const scrim = nav.querySelector('[data-dev-nav-scrim]')
  if (!trigger || !panel || !closeButton || !scrim) return
  let mode

  function setOpen(open, restore = false) {
    const drawer = open && mode === 'sidebar'
    nav.toggleAttribute('data-open', open)
    trigger.setAttribute('aria-expanded', String(open))
    panel.hidden = mode !== 'expanded' && !open
    closeButton.hidden = !drawer
    scrim.hidden = !drawer
    if (drawer) {
      panel.setAttribute('role', 'dialog')
      panel.setAttribute('aria-modal', 'true')
      panel.setAttribute('aria-label', 'Portfolio menu')
      closeButton.focus()
    } else {
      for (const attribute of ['role', 'aria-modal', 'aria-label']) panel.removeAttribute(attribute)
      if (restore && !trigger.hidden) trigger.focus()
    }
  }
  function sync() {
    const focused = panel.contains(document.activeElement) || document.activeElement === trigger
    mode = phone.matches ? nav.dataset.phoneNav ?? 'sidebar' : tablet.matches ? nav.dataset.tabletNav ?? 'expanded' : 'expanded'
    nav.dataset.navMode = mode
    trigger.hidden = mode === 'expanded'
    setOpen(false, focused)
  }
  trigger.addEventListener('click', () => setOpen(!nav.hasAttribute('data-open')))
  closeButton.addEventListener('click', () => setOpen(false, true))
  scrim.addEventListener('click', () => setOpen(false, true))
  panel.addEventListener('click', (event) => {
    if (event.target.closest('a') && mode !== 'expanded') setOpen(false, true)
  })
  document.addEventListener('pointerdown', (event) => {
    if (mode === 'dropdown' && !nav.contains(event.target)) setOpen(false)
  })
  document.addEventListener('keydown', (event) => {
    if (!nav.hasAttribute('data-open')) return
    if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false, true)
    } else if (event.key === 'Tab' && mode === 'sidebar') {
      const stops = [...panel.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex="0"]')]
        .filter((node) => node.getClientRects().length)
      const next = event.shiftKey ? stops.at(-1) : stops[0]
      const edge = event.shiftKey ? stops[0] : stops.at(-1)
      if (!panel.contains(document.activeElement) || document.activeElement === edge) {
        event.preventDefault()
        next?.focus()
      }
    }
  })
  phone.addEventListener('change', sync)
  tablet.addEventListener('change', sync)
  sync()
}

function setupDeveloperTerminal(node, canUseEffect) {
  const transcript = node.querySelector('[data-dev-transcript]')
  const stream = node.querySelector('[data-dev-stream]')
  const toggle = node.querySelector('[data-dev-typing-toggle]')
  if (!transcript || !stream || !toggle || node.dataset.typing !== 'true') return null

  const lines = [...transcript.querySelectorAll('[data-dev-line]')].map((line) => Array.from(line.textContent))
  const cycle = node.dataset.typingMode !== 'once'
  const groups = cycle ? [[]] : [lines]
  if (cycle) {
    for (const line of lines) {
      if (line.length) groups.at(-1).push(line)
      else if (groups.at(-1).length) groups.push([])
    }
    if (!groups.at(-1).length) groups.pop()
  }
  if (!groups.some((group) => group.some((line) => line.length))) return null

  const typeDelay = Number(node.dataset.typingDelay) || 25
  const hold = Number(node.dataset.typingPause) || 1800
  const deleteDelay = Number(node.dataset.typingDelete) || 20
  let group = 0
  let rows = []
  let total = 0
  let chars = -1
  let phase = 'typing'
  let started = 0
  let frame
  let visible = false
  let paused = false
  let complete = false

  function paint(count) {
    if (count === chars) return
    chars = count
    groups[group].forEach((line, i) => {
      rows[i].textContent = line.slice(0, Math.max(0, count)).join('')
      count -= line.length + 1
    })
  }
  function setPhase(next, now) {
    phase = next
    started = now
    node.dataset.devTypingPhase = next
  }
  function begin(now) {
    const content = groups[group]
    rows = content.map((line) => {
      const row = document.createElement('span')
      if (line[0] === '$') row.className = 'dev-command'
      return row
    })
    total = content.reduce((amount, line) => amount + line.length + 1, 0) - 1
    stream.replaceChildren()
    rows.forEach((row, i) => {
      if (i) stream.append('\n')
      stream.append(row)
    })
    chars = -1
    paint(0)
    setPhase('typing', now)
  }
  function showTranscript() {
    cancelAnimationFrame(frame)
    frame = undefined
    transcript.hidden = false
    stream.hidden = true
    node.removeAttribute('data-dev-typing-active')
    node.removeAttribute('data-dev-typing-phase')
  }
  function tick(now) {
    if (!canUseEffect(node) || document.hidden) { sync(); return }
    const elapsed = now - started
    if (phase === 'typing') {
      const duration = Math.min(10000, total * typeDelay)
      paint(Math.floor(total * Math.min(1, elapsed / duration)))
      if (elapsed >= duration) {
        if (!cycle) { complete = true; sync(); return }
        setPhase('holding', now)
      }
    } else if (phase === 'holding' && elapsed >= hold) {
      setPhase('deleting', now)
    } else if (phase === 'deleting') {
      const duration = Math.min(10000, total * deleteDelay)
      paint(Math.ceil(total * (1 - Math.min(1, elapsed / duration))))
      if (elapsed >= duration) {
        group = (group + 1) % groups.length
        begin(now)
      }
    }
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    const allowed = visible && canUseEffect(node) && !document.hidden && !complete
    toggle.hidden = !allowed
    toggle.textContent = paused ? 'Resume typing' : 'Pause typing'
    if (!allowed || paused) { showTranscript(); return }
    if (frame !== undefined) return
    transcript.hidden = true
    stream.hidden = false
    node.setAttribute('data-dev-typing-active', '')
    begin(performance.now())
    frame = requestAnimationFrame(tick)
  }
  toggle.addEventListener('click', () => { paused = !paused; sync() })
  document.addEventListener('visibilitychange', sync)
  return { sync, setVisible: (next) => { visible = next; sync() } }
}

function startDeveloper() {
  if (!document.body.classList.contains('dev-site') || !document.getElementById('content')) return false
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const hasMotion = () => !reduced.matches && document.body.dataset.motion !== 'none'
  const canUseEffect = (node) => !node.closest('[data-element-animation="none"]') && hasMotion()
  const phone = matchMedia('(max-width: 720px)')
  const tablet = matchMedia('(max-width: 1023px)')
  document.querySelectorAll('.dev-nav').forEach((nav) => setupDeveloperNav(nav, phone, tablet))
  const terminals = new Map()
  document.querySelectorAll('[data-dev-terminal]').forEach((node) => {
    const terminal = setupDeveloperTerminal(node, canUseEffect)
    if (terminal) terminals.set(node, terminal)
  })
  if ('IntersectionObserver' in window) {
    const terminalObserver = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) =>
      terminals.get(target)?.setVisible(isIntersecting)), { threshold: .12 })
    terminals.forEach((_, node) => terminalObserver.observe(node))
  } else {
    terminals.forEach((terminal) => terminal.setVisible(true))
  }
  const timelines = [...document.querySelectorAll('[data-dev-timeline]')]
  function updateNav() {
    document.body.toggleAttribute('data-dev-scrolled', scrollY > 40)
    for (const timeline of timelines) {
      const bounds = timeline.getBoundingClientRect()
      const progress = canUseEffect(timeline) ? Math.max(0, Math.min(1, (innerHeight * .85 - bounds.top) / Math.max(bounds.height, 1))) : 1
      timeline.style.setProperty('--dev-rail', String(progress))
    }
  }
  window.addEventListener('scroll', updateNav, { passive: true })
  updateNav()

  document.querySelectorAll('[data-dev-spotlight]').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || !canUseEffect(card)) return
      const rect = card.getBoundingClientRect()
      card.style.setProperty('--dev-pointer-x', event.clientX - rect.left + 'px')
      card.style.setProperty('--dev-pointer-y', event.clientY - rect.top + 'px')
    })
  })
  document.querySelectorAll('[data-dev-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const group = button.closest('.dev-contact-copy')
      const status = group?.querySelector('[role="status"]')
      if (!status) return
      try {
        await navigator.clipboard.writeText(button.dataset.devCopy)
        status.textContent = 'Email copied.'
      } catch {
        const link = group.querySelector('a')
        if (!link) return
        const selection = getSelection()
        const range = document.createRange()
        range.selectNodeContents(link)
        selection?.removeAllRanges()
        selection?.addRange(range)
        status.textContent = 'Email selected. Use your copy shortcut.'
      }
    })
  })

  const active = new Map()
  function updateText(node, draw, restore, duration) {
    const started = performance.now()
    let frame
    function finish() {
      cancelAnimationFrame(frame)
      restore()
      active.delete(node)
    }
    function tick(now) {
      const progress = Math.min(1, (now - started) / duration)
      if (!canUseEffect(node) || progress >= 1) { finish(); return }
      draw(progress)
      frame = requestAnimationFrame(tick)
    }
    active.set(node, finish)
    frame = requestAnimationFrame(tick)
  }
  function animate(node) {
    if (!canUseEffect(node)) return
    if (node.matches('[data-dev-grid]')) {
      Array.from(node.children).forEach((child, index) => child.style.setProperty('--dev-grid-delay', Math.min(index, 8) * 80 + 'ms'))
      node.setAttribute('data-dev-revealed', '')
    } else if (node.matches('.dev-commit')) {
      node.setAttribute('data-dev-revealed', '')
    } else if (node.matches('[data-dev-scramble]')) {
      const text = Array.from(node.textContent)
      const symbols = '0123456789<>_+'
      updateText(node, (progress) => {
        const resolved = Math.floor(progress * text.length)
        node.textContent = text.map((char, i) => i < resolved || /\s/.test(char)
          ? char : symbols[(i + Math.floor(progress * 38)) % symbols.length]).join('')
      }, () => { node.textContent = text.join('') }, 460)
    } else if (node.matches('[data-dev-count]')) {
      const target = Number(node.dataset.devCount)
      const display = node.querySelector('[data-dev-count-value]')
      if (!display || !Number.isFinite(target)) return
      updateText(node, (progress) => { display.textContent = String(Math.round(target * (1 - (1 - progress) ** 2))) },
        () => { display.textContent = String(target) }, 760)
    }
  }
  reduced.addEventListener('change', () => {
    if (!hasMotion()) for (const finish of active.values()) finish()
    terminals.forEach((terminal) => terminal.sync())
    updateNav()
  })
  if ('IntersectionObserver' in window && hasMotion()) {
    const observer = new IntersectionObserver((entries) => entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
      observer.unobserve(target)
      animate(target)
    }), { threshold: .12 })
    document.querySelectorAll('[data-dev-count], [data-dev-scramble], [data-dev-grid], .dev-commit').forEach((node) => observer.observe(node))
  }
  return true
}

if (!startDeveloper() && document.body.classList.contains('dev-site')) {
  const root = document.getElementById('root')
  if (root) {
    const observer = new MutationObserver(() => { if (startDeveloper()) observer.disconnect() })
    observer.observe(root, { childList: true, subtree: true })
  }
}
