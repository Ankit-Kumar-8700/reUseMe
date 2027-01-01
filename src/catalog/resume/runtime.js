function startResume() {
  if (!document.body.classList.contains('cv-site')) return false
  const main = document.getElementById('content')
  if (!main) return false
  const collapsed = new Set()
  document.querySelectorAll('[data-cv-ring-toggle]').forEach((button) => button.addEventListener('click', () => {
    const paused = button.getAttribute('aria-pressed') !== 'true'
    button.setAttribute('aria-pressed', String(paused))
    button.textContent = paused ? 'Resume portrait ring' : 'Pause portrait ring'
  }))
  const status = document.createElement('span')
  status.className = 'cv-download-status'
  status.setAttribute('role', 'status')
  document.body.append(status)
  let lastDownload
  let downloadTimer
  document.addEventListener('click', (event) => {
    const button = event.target.closest?.('.cv-download[download]')
    if (!button || event.defaultPrevented) return
    lastDownload?.removeAttribute('data-download-started')
    clearTimeout(downloadTimer)
    lastDownload = button
    button.setAttribute('data-download-started', '')
    status.textContent = 'Résumé download started.'
    downloadTimer = setTimeout(() => {
      button.removeAttribute('data-download-started')
      status.textContent = ''
    }, 2800)
  })
  window.addEventListener('beforeprint', () => {
    main.querySelectorAll('.cv-timeline details:not([open])').forEach((item) => { collapsed.add(item); item.open = true })
  })
  window.addEventListener('afterprint', () => { collapsed.forEach((item) => { item.open = false }); collapsed.clear() })
  if ('IntersectionObserver' in window) {
    const entries = new IntersectionObserver((changes) => {
      for (const change of changes) if (change.isIntersecting) {
        change.target.classList.add('is-visible')
        entries.unobserve(change.target)
      }
    })
    document.querySelectorAll('[data-cv-progress], [data-cv-grid]').forEach((item) => {
      if (item.hasAttribute('data-cv-grid')) {
        Array.from(item.children).forEach((card, index) => card.style.setProperty('--cv-stagger', Math.min(index, 5) * 80 + 'ms'))
      }
      entries.observe(item)
    })
  }
  const timelines = Array.from(document.querySelectorAll('[data-cv-timeline]'))
  const navigation = [...document.querySelectorAll('.cv-navigation')].map((menu) =>
    [...menu.querySelectorAll('a[href^="#"]:not([data-page])')])
  function update() {
    if (document.body.dataset.motion !== 'none' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const timeline of timelines) {
        const bounds = timeline.getBoundingClientRect()
        timeline.style.setProperty('--cv-timeline', Math.max(0, Math.min(1, (innerHeight * .9 - bounds.top) / Math.max(bounds.height, 1))))
      }
    }
    for (const links of navigation) {
      const active = links.findLast((link) => document.getElementById(link.hash.slice(1))?.getBoundingClientRect().top < innerHeight * .55)
      links.forEach((link) => { if (link === active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current') })
    }
  }
  window.addEventListener('scroll', update, { passive: true })
  update()
  return true
}

if (!startResume() && document.body.classList.contains('cv-site')) {
  const observer = new MutationObserver(() => { if (startResume()) observer.disconnect() })
  const root = document.getElementById('root')
  if (root) observer.observe(root, { childList: true, subtree: true })
}
