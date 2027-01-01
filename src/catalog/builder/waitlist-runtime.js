function startWaitlistElements() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const moves = () => !reduced.matches && document.body.dataset.motion !== 'none' && !document.body.hasAttribute('data-decorative-paused')
  for (const card of document.querySelectorAll('[data-waitlist-teaser]')) {
    const button = card.querySelector('[data-teaser-toggle]')
    if (!button) continue
    button.hidden = false
    button.addEventListener('click', () => {
      card.setAttribute('data-teaser-explicit', '')
      const clear = card.toggleAttribute('data-teaser-clear')
      button.setAttribute('aria-expanded', String(clear))
      button.textContent = clear ? 'Hide preview' : 'Show preview'
    })
  }
  for (const roadmap of document.querySelectorAll('[data-waitlist-roadmap]')) {
    const track = roadmap.querySelector('.roadmap-track')
    const controls = roadmap.querySelector('.roadmap-controls')
    const previous = roadmap.querySelector('[data-roadmap-back]')
    const next = roadmap.querySelector('[data-roadmap-next]')
    const limit = () => track.scrollWidth - track.clientWidth
    const update = () => {
      const scrollable = limit() > 2
      if (scrollable) {
        track.tabIndex = 0
        track.setAttribute('role', 'region')
        track.setAttribute('aria-label', 'Roadmap phases')
      } else {
        for (const attribute of ['tabindex','role','aria-label']) track.removeAttribute(attribute)
      }
      if (!controls) return
      controls.hidden = !scrollable
      previous.disabled = track.scrollLeft <= 1
      next.disabled = track.scrollLeft >= limit() - 1
    }
    const move = (position) => track.scrollTo({ left: position, behavior: moves() ? 'smooth' : 'instant' })
    const advance = (direction) => move(track.scrollLeft + direction * Math.max(100, track.clientWidth * .8))
    previous?.addEventListener('click', () => advance(-1))
    next?.addEventListener('click', () => advance(1))
    track.addEventListener('keydown', (event) => {
      if (event.target !== track || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return
      event.preventDefault()
      if (event.key === 'Home' || event.key === 'End') move(event.key === 'Home' ? 0 : limit())
      else advance(event.key === 'ArrowLeft' ? -1 : 1)
    })
    track.addEventListener('scroll', update, { passive: true })
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(track)
    update()
    if (roadmap.dataset.roadmapDrag !== 'true') continue
    let drag
    track.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || limit() < 2 ||
          event.target.closest('a,button,input,textarea,select,summary')) return
      drag = { id: event.pointerId, start: event.clientX, left: track.scrollLeft }
    })
    window.addEventListener('pointermove', (event) => {
      if (drag?.id !== event.pointerId) return
      const offset = event.clientX - drag.start
      if (Math.abs(offset) < 5 && !track.hasAttribute('data-roadmap-dragging')) return
      track.setAttribute('data-roadmap-dragging', '')
      track.scrollTo({ left: drag.left - offset, behavior: 'instant' })
    })
    const finish = (event) => {
      if (drag?.id !== event.pointerId) return
      drag = undefined
      track.removeAttribute('data-roadmap-dragging')
    }
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
  }

  for (const form of document.querySelectorAll('form[data-waitlist-confetti]')) {
    if (!form.dataset.endpoint) continue
    let effect
    let timer
    form.addEventListener('reuseme:form-success', () => {
      effect?.remove()
      clearTimeout(timer)
      if (!moves() || form.dataset.submissionState !== 'success') return
      effect = document.createElement('span')
      effect.className = 'waitlist-confetti'
      effect.setAttribute('aria-hidden', 'true')
      for (let index = 0; index < 14; index++) {
        const piece = document.createElement('i')
        const angle = index * 2.399
        const radius = 28 + (index % 4) * 12
        piece.style.setProperty('--confetti-x', Math.round(Math.cos(angle) * radius) + 'px')
        piece.style.setProperty('--confetti-y', Math.round(Math.sin(angle) * radius - 32) + 'px')
        piece.style.setProperty('--confetti-turn', (index * 31 - 90) + 'deg')
        effect.append(piece)
      }
      form.append(effect)
      const style = getComputedStyle(form)
      const duration = parseFloat(style.getPropertyValue('--confetti-time')) || 680
      const delay = parseFloat(style.getPropertyValue('--confetti-delay')) || 0
      const repeat = Number(style.getPropertyValue('--confetti-repeat')) || 1
      timer = setTimeout(() => effect?.remove(), delay + duration * repeat + 100)
    })
  }
}
