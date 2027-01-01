;(() => {
  const desktop = matchMedia('(min-width: 900px)')
  document.querySelectorAll('.builder-device-explorer').forEach((explorer) => {
    const list = explorer.querySelector(':scope > .builder-explorer-layout > .builder-image-accordion-items')
    const stage = explorer.querySelector(':scope > .builder-explorer-layout > .builder-explorer-stage')
    if (!list || !stage) return
    let current
    function update() {
      const row = desktop.matches && [...list.children].find((item) =>
        item.matches('details[open]:not([hidden])') && getComputedStyle(item).display !== 'none')
      if (row && current?.row === row && getComputedStyle(current.device).display !== 'none') return
      const focused = document.activeElement
      if (current) {
        current.placeholder.replaceWith(current.device)
        current = undefined
      }
      const device = row && [...row.querySelectorAll(':scope > .builder-image-accordion-content > .builder-device:not([hidden])')]
        .find((item) => getComputedStyle(item).display !== 'none')
      if (device) {
        const placeholder = document.createComment('Device belongs to this feature')
        device.replaceWith(placeholder)
        stage.append(device)
        current = { device, placeholder, row }
      }
      stage.toggleAttribute('hidden', !current)
      if (focused instanceof HTMLElement && focused !== document.activeElement && focused.getClientRects().length) {
        focused.focus({ preventScroll: true })
      }
    }
    list.addEventListener('toggle', update, true)
    desktop.addEventListener('change', update)
    window.addEventListener('resize', update)
    const observer = new MutationObserver(update)
    for (const container of [list, stage]) observer.observe(container, { subtree: true, attributes: true, attributeFilter: ['hidden'] })
    update()
  })
})()
