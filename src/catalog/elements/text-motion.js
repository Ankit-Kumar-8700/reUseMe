export function startSharedTextAnimations(roots = document.querySelectorAll('[data-element-animation],[data-hover-effect=icon-draw]'), preview = false, signal) {
  const textEffects = new Set(['typing','letter-stagger','word-rise','scramble-text','count-text','scroll-read','rotate-word'])
  const driverEffects = new Set(['typing','scramble-text','count-text','rotate-word'])
  const scrolling = []
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  for (const root of roots) {
    const effect = root.dataset.elementAnimation
    if (root.dataset.hoverEffect === 'icon-draw' || effect === 'draw-line') {
      const shapes = [...root.querySelectorAll('svg :is(path,line,polyline,polygon,rect,circle,ellipse)')].filter((shape) =>
        getComputedStyle(shape).stroke !== 'none' && getComputedStyle(shape).strokeDasharray === 'none')
      if (shapes.length && root.dataset.hoverEffect === 'icon-draw') root.setAttribute('data-hover-stroke', '')
      if (shapes.length && effect === 'draw-line') root.setAttribute('data-stroke-reveal', '')
      shapes.forEach((shape) => {
        shape.setAttribute('pathLength', '1')
        if (root.dataset.hoverEffect === 'icon-draw') shape.setAttribute('data-hover-stroke-part', '')
        if (effect === 'draw-line') shape.setAttribute('data-reveal-stroke', '')
      })
    }
    if (effect === 'curtain' && !root.matches('img,input,video,svg,iframe,hr')) {
      const veil = document.createElement('span')
      veil.className = 'element-curtain-panel'
      veil.setAttribute('aria-hidden', 'true')
      if (getComputedStyle(root).position === 'static') root.classList.add('element-curtain-anchor')
      root.append(veil)
      signal?.addEventListener('abort', () => veil.remove(), { once: true })
      continue
    }
    if (effect === 'scroll-scale') { scrolling.push({ target: root, root }); continue }
    if (effect === 'scroll-fill') {
      const targets = root.matches('h1,h2,h3,h4,h5,h6,p') ? [root] : root.querySelectorAll(':scope > p,:scope > h1,:scope > h2,:scope > h3')
      for (const target of targets) if (target.textContent.trim()) {
        target.setAttribute('data-outline-scroll-text', '')
        scrolling.push({ target, root })
      }
      continue
    }
    if (!textEffects.has(effect)) continue
    const targets = root.matches('h1,h2,h3,h4,h5,h6,p') ? [root] : [...root.querySelectorAll(':scope > p,:scope > h2,:scope > h3')]
    for (const target of targets) {
      if (target.childElementCount || !target.textContent.trim()) continue
      const text = target.textContent
      if (text.length > 350 || (effect === 'count-text' && !/^\s*\d+(?:\.\d+)?\s*%?\s*$/.test(text))) continue
      const words = (root.dataset.animationWords ?? '').split('\n').map((word) => word.trim()).filter(Boolean)
      const lastWord = effect === 'rotate-word' ? /^(.*?)([^\s]+)\s*$/s.exec(text) : null
      if (effect === 'rotate-word' && (!words.length || !lastWord)) continue
      const original = document.createElement('span')
      const visual = document.createElement('span')
      original.textContent = text
      original.className = 'shared-motion-original'
      visual.className = 'shared-motion-visual'
      visual.setAttribute('aria-hidden', 'true')
      const parts = ['word-rise','scroll-read'].includes(effect) ? text.split(/(\s+)/) : Array.from(text)
      if (driverEffects.has(effect)) visual.textContent = text
      else {
        let index = 0
        for (const part of parts) {
          if (!part.trim()) { visual.append(part); continue }
          const span = document.createElement('span')
          span.textContent = part
          span.style.setProperty('--text-part', String(index++))
          span.setAttribute('data-motion-part', '')
          visual.append(span)
        }
      }
      target.replaceChildren(original, visual)
      target.setAttribute('data-shared-text', '')
      if (effect === 'scroll-read') scrolling.push({ target, root })
      if (!driverEffects.has(effect)) continue
      root.setAttribute('data-shared-text-driver', '')
      let active = 0
      const finish = () => { cancelAnimationFrame(active); visual.textContent = text }
      root.addEventListener('animationcancel', finish, { signal })
      root.addEventListener('animationend', finish, { signal })
      signal?.addEventListener('abort', finish, { once: true })
      for (const name of ['animationstart','animationiteration']) root.addEventListener(name, (event) => {
        if (event.animationName !== 'element-text-clock' || event.target !== root) return
        finish()
        const style = getComputedStyle(root)
        const raw = style.getPropertyValue('--element-duration').trim()
        const duration = raw ? parseFloat(raw) * (raw.endsWith('ms') ? 1 : 1000) : 600
        const start = performance.now()
        let frame = -1
        let activeWord = -1
        const update = (clock) => {
          const amount = Math.min(1, (clock - start) / duration)
          const step = Math.floor(amount * 45)
          if (step !== frame) {
            frame = step
            if (effect === 'typing') {
              const reveal = amount < .66 ? amount / .66 : amount < .87 ? 1 - (amount - .66) / .21 : (amount - .87) / .13
              visual.textContent = parts.slice(0, Math.floor(reveal * parts.length)).join('')
            } else if (effect === 'rotate-word') {
              const word = Math.min(words.length, Math.floor(amount * (words.length + 1)))
              if (word !== activeWord) {
                activeWord = word
                if (word < words.length) {
                  const replacement = document.createElement('span')
                  replacement.className = 'shared-motion-rotating-word'
                  replacement.textContent = words[word]
                  visual.replaceChildren(lastWord[1], replacement)
                  replacement.animate([{ translate: '0 .3em', opacity: .3 }, { translate: 'none', opacity: 1 }],
                    { duration: Math.min(200, duration / (words.length + 1)), easing: 'ease-out' })
                } else visual.textContent = text
              }
            } else if (effect === 'scramble-text') {
              const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'
              const end = Math.floor(amount * parts.length)
              visual.textContent = parts.map((part, index) => index < end || !part.trim() ? part : alphabet[Math.floor(Math.random() * alphabet.length)]).join('')
            } else {
              const suffix = text.trim().endsWith('%') ? '%' : ''
              const decimals = text.includes('.') ? text.trim().replace('%','').split('.')[1].length : 0
              visual.textContent = (parseFloat(text) * amount).toFixed(Math.min(10, decimals)) + suffix
            }
          }
          if (amount < 1 && !reduce.matches) active = requestAnimationFrame(update)
          else finish()
        }
        active = requestAnimationFrame(update)
      }, { signal })
    }
  }
  function setProgress(target, amount) {
    target.style.setProperty('--shared-scroll-motion', String(amount))
    if (target.hasAttribute('data-shared-text')) {
      const parts = target.querySelectorAll('[data-motion-part]')
      parts.forEach((part, index) => part.toggleAttribute('data-word-read', index < Math.floor(amount * parts.length)))
    }
  }
  if (preview) return (amount) => scrolling.forEach(({ target }) => setProgress(target, amount))
  if (!scrolling.length) return
  let frame
  function update() {
    frame = undefined
    if (reduce.matches || document.body.dataset.motion === 'none' || document.body.hasAttribute('data-decorative-paused')) return
    const scrollEnd = Math.max(0, document.documentElement.scrollHeight - innerHeight)
    for (const { target, root } of scrolling) {
      const rect = target.getBoundingClientRect()
      const offset = Math.min(innerHeight * .7, Number(root.dataset.animationOffset) || 0)
      const range = Number(root.dataset.animationScrollRange) || Math.max(innerHeight * .55, rect.height)
      const start = scrollY + rect.top - innerHeight * .92 + offset
      const end = Math.min(scrollEnd, start + range)
      const amount = scrollY >= scrollEnd - 1 ? 1 : Math.max(0, Math.min(1, (scrollY - start) / Math.max(1, end - start)))
      setProgress(target, amount)
    }
  }
  function queue() { if (frame === undefined) frame = requestAnimationFrame(update) }
  window.addEventListener('scroll', queue, { passive: true })
  window.addEventListener('resize', queue)
  reduce.addEventListener('change', queue)
  update()
}
