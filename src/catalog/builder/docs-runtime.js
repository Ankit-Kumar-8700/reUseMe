function startDocsElements() {
  function localTarget(link) {
    const href = link.getAttribute('href')
    return href?.startsWith('#') && !link.hasAttribute('data-page') ? document.getElementById(href.slice(1)) : null
  }
  function visitTarget(target) {
    const hash = '#' + target.id
    if (!location.href.startsWith('about:srcdoc') && location.hash !== hash) history.pushState(null, '', hash)
    document.dispatchEvent(new CustomEvent('reuseme:reveal-item', { detail: target }))
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1
    target.focus({ preventScroll: true })
    const smooth = document.body.dataset.scroll !== 'instant' && !matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant' })
  }
  const shortcuts = []
  for (const palette of document.querySelectorAll('[data-docs-palette]')) {
    const trigger = palette.querySelector('[data-docs-search-open]')
    const dialog = palette.querySelector('dialog')
    const input = dialog.querySelector('[data-docs-query]')
    const status = dialog.querySelector('[data-docs-search-status]')
    const results = [...dialog.querySelectorAll('[data-docs-results] a[href], [data-docs-results] button:not(:disabled)')]
      .filter((item) => !item.closest('[hidden]'))
    let matches = results
    let opener
    let destination
    function search() {
      const words = input.value.trim().toLocaleLowerCase().split(/\s+/)
      matches = results.filter((result) => {
        const label = result.textContent.toLocaleLowerCase()
        const match = words.every((word) => label.includes(word))
        result.hidden = !match
        return match
      })
      status.textContent = matches.length ? matches.length + (matches.length === 1 ? ' result' : ' results') : 'No results'
    }
    const navbar = palette.closest('.pf-nav')
    const menu = navbar?.querySelector('.pf-menu-toggle')
    function open() {
      if (dialog.open || document.querySelector('dialog[open]')) return
      opener = document.activeElement
      if (menu?.getAttribute('aria-expanded') === 'true') {
        menu.click()
        opener = menu
      }
      if (opener === document.body || !opener?.getClientRects().length) opener = trigger.getClientRects().length ? trigger : menu
      destination = null
      document.body.append(dialog)
      input.value = ''
      search()
      dialog.showModal()
      input.focus()
    }
    if (palette.dataset.docsShortcut === 'true') shortcuts.push({ palette, open })
    trigger.addEventListener('click', open)
    dialog.querySelector('[data-docs-search-close]').addEventListener('click', () => dialog.close())
    dialog.addEventListener('close', () => {
      palette.append(dialog)
      if (destination?.isConnected) visitTarget(destination)
      else if (opener?.getClientRects().length) opener.focus({ preventScroll: true })
    })
    input.addEventListener('input', search)
    dialog.addEventListener('keydown', (event) => {
      if (!matches.length) return
      const position = matches.indexOf(document.activeElement)
      if (event.key === 'Enter' && event.target === input) {
        event.preventDefault()
        matches[0].click()
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const next = event.key === 'ArrowDown' ? position + 1 : position < 0 ? matches.length - 1 : position - 1
        if (next < 0 || next >= matches.length) input.focus()
        else matches[next].focus()
      }
    })
    for (const result of results) result.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      destination = localTarget(result)
      if (destination) event.preventDefault()
      dialog.close()
    })
  }
  if (shortcuts.length) document.addEventListener('keydown', (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.repeat || event.key.toLowerCase() !== 'k' || document.querySelector('dialog[open]')) return
    const first = shortcuts.find(({ palette }) => {
      for (let node = palette; node; node = node.parentElement) {
        if (!node.matches('.pf-nav-panel') && getComputedStyle(node).display === 'none') return false
      }
      return true
    })
    if (!first) return
    event.preventDefault()
    first.open()
  })

  for (const card of document.querySelectorAll('[data-docs-copy-motion]')) {
    const button = card.querySelector('[data-docs-copy]')
    if (!button) continue
    const code = card.querySelector('code')
    const status = card.querySelector('[role=status]')
    let reset
    let attempt = 0
    button.hidden = false
    button.addEventListener('click', async () => {
      const currentAttempt = ++attempt
      clearTimeout(reset)
      card.removeAttribute('data-docs-copied')
      status.textContent = ''
      let copied = false
      try {
        await navigator.clipboard.writeText(code.textContent)
        copied = true
      } catch {
        if (currentAttempt !== attempt) return
        const selection = getSelection()
        if (selection) {
          const range = document.createRange()
          range.selectNodeContents(code)
          selection.removeAllRanges()
          selection.addRange(range)
          try { copied = document.execCommand('copy') } catch { /* Manual copy remains available. */ }
          if (copied) selection.removeAllRanges()
        }
      }
      if (currentAttempt !== attempt) return
      void button.offsetWidth
      card.toggleAttribute('data-docs-copied', copied)
      status.textContent = copied ? 'Copied to clipboard.' : 'Select the code and copy it manually.'
      const displayTime = card.dataset.docsCopyMotion === 'true' ? Math.max(2200, Number(card.dataset.docsCopyBudget) + 200) : 2200
      reset = setTimeout(() => { card.removeAttribute('data-docs-copied'); status.textContent = '' }, displayTime)
    })
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const glides = new Map()
  const markerPositions = new WeakMap()
  const permitsGlide = () => !reduced.matches && document.body.dataset.motion !== 'none' && !document.body.hasAttribute('data-decorative-paused')
  const stopGlides = () => {
    if (!permitsGlide()) for (const animation of glides.values()) animation.cancel()
  }
  reduced.addEventListener('change', stopGlides)
  new MutationObserver(stopGlides).observe(document.body, { attributes: true, attributeFilter: ['data-motion','data-decorative-paused'] })
  function placeMarker(marker, scope, prefix, geometry) {
    const last = markerPositions.get(marker)
    if (last && Object.entries(geometry).every(([axis, value]) => last[axis] === value)) return
    const before = marker.getBoundingClientRect()
    glides.get(marker)?.cancel()
    markerPositions.set(marker, geometry)
    for (const [axis, value] of Object.entries(geometry)) marker.style.setProperty('--docs-' + prefix + '-' + axis, value + 'px')
    if (!last || !before.width || !before.height || !permitsGlide() || !marker.animate) return
    const after = marker.getBoundingClientRect()
    if (!after.width || !after.height) return
    const style = getComputedStyle(scope)
    const setting = (name) => style.getPropertyValue('--docs-' + prefix + '-' + name).trim()
    const strength = Number(setting('strength'))
    if (!strength) return
    const x = (before.x - after.x) * strength
    const y = (before.y - after.y) * strength
    const w = 1 + (before.width / after.width - 1) * strength
    const h = 1 + (before.height / after.height - 1) * strength
    if (!x && !y && w === 1 && h === 1) return
    const animation = marker.animate([
      { transform: `translate(${x}px,${y}px) scale(${w},${h})` },
      { transform: 'none' },
    ], { duration: parseFloat(setting('time')), delay: parseFloat(setting('delay')), easing: setting('easing'),
      iterations: Number(setting('repeat')), fill: 'backwards' })
    glides.set(marker, animation)
    const clear = () => { if (glides.get(marker) === animation) glides.delete(marker) }
    animation.finished.then(clear, clear)
  }

  for (const tabs of document.querySelectorAll('[data-docs-tabs]')) {
    const group = tabs.querySelector(':scope > [role=tablist]')
    if (!group) continue
    const pill = document.createElement('span')
    pill.className = 'docs-tab-pill'
    pill.setAttribute('aria-hidden', 'true')
    group.prepend(pill)
    const update = () => {
      const active = group.querySelector('[aria-selected=true]')
      if (!active) return
      placeMarker(pill, tabs, 'tab', { x: active.offsetLeft, y: active.offsetTop, width: active.offsetWidth, height: active.offsetHeight })
    }
    new MutationObserver(update).observe(group, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] })
    new ResizeObserver(update).observe(group)
    update()
  }

  for (const tree of document.querySelectorAll('[data-docs-tree]')) {
    const drawer = tree.dataset.docsDrawer === 'true'
    const viewport = matchMedia('(max-width: ' + (drawer ? tree.dataset.docsBreakpoint : 899) + 'px)')
    const syncLayout = () => tree.toggleAttribute('data-docs-inline', !viewport.matches)
    viewport.addEventListener('change', syncLayout)
    syncLayout()
    if (!drawer) continue
    const trigger = tree.querySelector('[data-docs-tree-toggle]')
    const panel = tree.querySelector('[data-docs-tree-panel]')
    const dialog = tree.querySelector('[data-docs-tree-dialog]')
    let destination
    const update = () => {
      trigger.hidden = !viewport.matches
      if (!viewport.matches && dialog.open) dialog.close()
      if (!dialog.open) panel.hidden = viewport.matches
    }
    trigger.addEventListener('click', () => {
      destination = null
      panel.hidden = false
      dialog.append(panel)
      dialog.showModal()
    })
    dialog.querySelector('[data-docs-tree-close]').addEventListener('click', () => dialog.close())
    dialog.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]')
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      destination = localTarget(link)
      if (destination) event.preventDefault()
      dialog.close()
    })
    dialog.addEventListener('close', () => {
      tree.insertBefore(panel, dialog)
      panel.hidden = viewport.matches
      if (destination?.isConnected) visitTarget(destination)
      else if (viewport.matches && (dialog.contains(document.activeElement) || document.activeElement === document.body)) trigger.focus({ preventScroll: true })
    })
    viewport.addEventListener('change', update)
    update()
  }

  for (const contents of document.querySelectorAll('[data-docs-contents]')) {
    const disclosure = contents.querySelector('details')
    const viewport = matchMedia('(max-width: ' + contents.dataset.docsBreakpoint + 'px)')
    const marker = contents.querySelector('.docs-marker')
    const targets = [...contents.querySelectorAll('a[href]')].flatMap((link) => {
      const destination = new URL(link.href, location.href)
      const local = destination.pathname === location.pathname && destination.origin === location.origin
      const href = link.getAttribute('href')
      const hash = link.dataset.anchor || (href.startsWith('#') ? href.slice(1) : local && destination.hash.slice(1))
      const target = hash && document.getElementById(hash)
      return target ? [{ link, target }] : []
    })
    function update() {
      const header = document.querySelector('header[data-builder-sticky]')
      const threshold = Math.max(48, (header?.getBoundingClientRect().bottom ?? 0) + 48)
      const visible = targets.filter(({ target, link }) => target.getClientRects().length && !link.hidden)
      const fragment = location.hash.slice(1)
      const anchored = visible.find(({ target }) =>
        target.id === fragment && Math.abs(target.getBoundingClientRect().top - threshold) < 48)
      const current = anchored ?? visible.findLast(({ target }) => target.getBoundingClientRect().top <= threshold) ?? visible[0]
      for (const { link } of targets) {
        if (link === current?.link) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      }
      marker.hidden = !current
      if (!current) return
      if (disclosure.open) placeMarker(marker, contents, 'marker', {
        y: current.link.getBoundingClientRect().top - marker.parentElement.getBoundingClientRect().top,
        height: current.link.offsetHeight,
      })
    }
    const switchMode = () => {
      contents.toggleAttribute('data-docs-contents-mobile', viewport.matches)
      contents.toggleAttribute('data-docs-inline', !viewport.matches)
      disclosure.open = !viewport.matches
      update()
    }
    let scheduled
    window.addEventListener('scroll', () => {
      if (scheduled) return
      scheduled = requestAnimationFrame(() => { scheduled = undefined; update() })
    }, { passive: true })
    viewport.addEventListener('change', switchMode)
    disclosure.addEventListener('toggle', update)
    window.addEventListener('hashchange', update)
    document.fonts?.ready.then(update)
    new ResizeObserver(update).observe(contents)
    switchMode()
  }
}
