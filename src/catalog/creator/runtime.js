function startCreator() {
  const root = document.querySelector('.cl-site main')
  if (!root?.children.length) return false
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const motion = () => !reduced.matches && document.body.dataset.motion !== 'none'
  document.querySelectorAll('[data-cl-mesh-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const paused = button.getAttribute('aria-pressed') !== 'true'
      button.setAttribute('aria-pressed', String(paused))
      button.textContent = paused ? 'Resume background motion' : 'Pause background motion'
      const anyPaused = document.querySelector('[data-cl-mesh-toggle][aria-pressed="true"]')
      document.body.toggleAttribute('data-cl-paused', !!anyPaused)
    })
  })
  document.querySelectorAll('[data-cl-ring-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const paused = button.getAttribute('aria-pressed') !== 'true'
      button.setAttribute('aria-pressed', String(paused))
      button.setAttribute('aria-label', paused ? 'Resume avatar ring' : 'Pause avatar ring')
      button.textContent = paused ? '▶' : '❚❚'
    })
  })

  if (motion()) {
    document.querySelectorAll('[data-cl-stagger]').forEach((group) => {
      const items = [...group.querySelectorAll('[data-cl-pill]')].filter((item) => item.closest('[data-cl-stagger]') === group)
      items.forEach((item, index) => item.style.setProperty('--cl-entrance-delay', Math.min(1200, index * Number(group.dataset.clStagger)) + 'ms'))
    })
  }

  for (const dialog of document.querySelectorAll('.cl-dialog')) {
    const media = dialog.querySelector('[data-cl-video]')
    const status = dialog.querySelector('[data-cl-video-status]')
    let opener
    document.querySelectorAll('[data-cl-dialog-open]').forEach((action) => {
      if (action.dataset.clDialogOpen !== dialog.id) return
      action.addEventListener('click', open)
    })
    function open(event) {
      if (dialog.open) return
      opener = event.currentTarget
      dialog.showModal()
      if (!media) return
      const video = document.createElement('video')
      video.controls = true
      video.playsInline = true
      video.preload = 'metadata'
      video.setAttribute('aria-label', media.getAttribute('aria-label') || 'Video')
      if (media.dataset.clCaption) {
        const track = document.createElement('track')
        track.kind = 'captions'
        track.label = 'Captions'
        track.src = media.dataset.clCaption
        video.append(track)
      }
      status.textContent = 'Loading video…'
      video.addEventListener('loadeddata', () => { if (dialog.open) status.textContent = '' })
      video.addEventListener('error', () => { if (dialog.open) status.textContent = media.dataset.clVideoLabel })
      media.append(video)
      video.src = media.dataset.clVideo
      video.play().catch(() => {
        if (dialog.open && !video.error) status.textContent = 'Use the video controls to start playback.'
      })
    }
    dialog.querySelector('[data-cl-close]').addEventListener('click', () => dialog.close())
    dialog.addEventListener('click', ({ target, clientX, clientY }) => {
      if (target !== dialog) return
      const { left, right, top, bottom } = dialog.getBoundingClientRect()
      if (clientX < left || clientX > right || clientY < top || clientY > bottom) dialog.close()
    })
    dialog.addEventListener('close', () => {
      const video = media?.querySelector('video')
      if (video) {
        video.pause()
        video.removeAttribute('src')
        video.load()
        video.remove()
      }
      opener?.focus({ preventScroll: true })
      opener = undefined
    })
  }

  document.querySelectorAll('[data-cl-carousel]').forEach((carousel) => {
    const track = carousel.querySelector('[data-cl-track]')
    const slides = () => [...track.children].filter((item) => item.classList.contains('cl-slide') && !item.hasAttribute('data-catalog-page-hidden'))
    const dots = carousel.querySelector('[data-cl-dots]')
    const pause = carousel.querySelector('[data-cl-carousel-pause]')
    const progress = carousel.querySelector('[data-cl-carousel-progress]')
    if (track.children.length < 2) return
    const arrows = [...carousel.querySelectorAll('[data-cl-step]')]
    const shouldLoop = carousel.dataset.clLoop === 'true'
    let stops = []
    let dotButtons = []
    let timer = 0
    let hovering = false
    let paused = !motion()
    function current() {
      return stops.reduce((best, stop, index) => Math.abs(stop - track.scrollLeft) < Math.abs(stops[best] - track.scrollLeft) ? index : best, 0)
    }
    function refreshControls() {
      const active = current()
      dotButtons.forEach((button, index) => button.setAttribute('aria-current', String(index === active)))
      arrows.forEach((button) => {
        const direction = Number(button.dataset.clStep)
        button.hidden = stops.length < 2
        button.disabled = stops.length < 2 || (!shouldLoop && (direction < 0 ? active === 0 : active === stops.length - 1))
      })
      if (pause) {
        pause.hidden = stops.length < 2
        pause.disabled = stops.length < 2 || !motion()
        pause.textContent = paused || !motion() ? 'Play carousel' : 'Pause carousel'
      }
    }
    function go(index) {
      if (stops.length < 2) return
      if (shouldLoop) index = (index + stops.length) % stops.length
      const target = Math.min(Math.max(index, 0), stops.length - 1)
      const smooth = motion() && carousel.dataset.clCarouselMotion !== 'instant'
      track.scrollTo({ left: stops[target], behavior: smooth ? 'smooth' : 'instant' })
    }
    function schedule() {
      clearInterval(timer)
      progress?.getAnimations({subtree:true}).forEach((animation) => animation.cancel())
      if (progress) progress.hidden = true
      const focusInSlide = track.contains(document.activeElement)
      if (!pause || paused || !motion() || hovering || focusInSlide || document.hidden || stops.length < 2) return
      const interval = Number(carousel.dataset.clInterval) * 1000
      if (progress) {
        progress.hidden = false
        progress.firstElementChild.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}], {duration:interval,iterations:Infinity})
      }
      timer = setInterval(() => {
        if (!shouldLoop && current() === stops.length - 1) {
          paused = true
          schedule()
          refreshControls()
        } else go(current() + 1)
      }, interval)
    }
    function measure() {
      const max = Math.max(0, track.scrollWidth - track.clientWidth)
      const start = track.getBoundingClientRect().left
      const nextStops = [0]
      const orderedSlides = slides()
      for (const [index, slide] of orderedSlides.entries()) {
        slide.setAttribute('aria-label', 'Slide ' + (index + 1) + ' of ' + orderedSlides.length)
        const left = Math.min(max, Math.max(0, Math.round(slide.getBoundingClientRect().left - start + track.scrollLeft)))
        if (left - nextStops.at(-1) > 2) nextStops.push(left)
      }
      stops = nextStops
      if (dots && dotButtons.length !== stops.length) {
        dotButtons = stops.length > 1 ? stops.map((_, index) => {
          const button = document.createElement('button')
          button.type = 'button'
          button.setAttribute('aria-label', 'Go to slide position ' + (index + 1))
          button.addEventListener('click', () => { go(index); schedule() })
          return button
        }) : []
        dots.replaceChildren(...dotButtons)
      }
      refreshControls()
      schedule()
    }
    arrows.forEach((button) => button.addEventListener('click', () => { go(current() + Number(button.dataset.clStep)); schedule() }))
    track.addEventListener('scroll', refreshControls, { passive: true })
    track.addEventListener('keydown', (event) => {
      const actions = { ArrowLeft: () => current() - 1, ArrowRight: () => current() + 1, Home: () => 0, End: () => stops.length - 1 }
      const action = actions[event.key]
      if (!action || event.target !== track) return
      event.preventDefault()
      go(action())
      schedule()
    })
    pause?.addEventListener('click', () => {
      paused = !paused
      if (!paused && !shouldLoop && current() === stops.length - 1) go(0)
      refreshControls()
      schedule()
    })
    carousel.addEventListener('pointerenter', () => { hovering = true; schedule() })
    carousel.addEventListener('pointerleave', () => { hovering = false; schedule() })
    carousel.addEventListener('focusin', schedule)
    carousel.addEventListener('focusout', () => setTimeout(schedule, 0))
    reduced.addEventListener('change', () => { refreshControls(); schedule() })
    document.addEventListener('visibilitychange', schedule)
    new ResizeObserver(measure).observe(track)
    document.addEventListener('catalogorderchange', measure)
    document.addEventListener('cataloglistchange', measure)
    measure()
  })

  document.querySelectorAll('[data-cl-spotlight="true"]').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      if (!motion() || event.pointerType === 'touch') return
      const box = card.getBoundingClientRect()
      card.style.setProperty('--cl-spot-x', event.clientX - box.left + 'px')
      card.style.setProperty('--cl-spot-y', event.clientY - box.top + 'px')
    }, { passive: true })
  })

  document.querySelectorAll('[data-cl-newsletter]').forEach((form) => {
    const submit = form.querySelector('[type="submit"]')
    const status = form.querySelector('[role="status"]')
    submit.disabled = !form.dataset.endpoint
    form.addEventListener('invalid', ({ target }) => {
      form.dataset.clFormState = 'error'
      status.textContent = target.validationMessage
    }, true)
    form.addEventListener('submit', async (event) => {
      event.preventDefault()
      if (!form.dataset.endpoint || submit.disabled) return
      submit.disabled = true
      form.dataset.clFormState = 'sending'
      form.setAttribute('aria-busy', 'true')
      status.textContent = 'Sending…'
      try {
        const response = await fetch(form.dataset.endpoint, {
          method: 'POST', body: new URLSearchParams(new FormData(form)),
          credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(15000),
        })
        if (!response.ok) throw new Error('Subscription failed')
        form.reset()
        form.dataset.clFormState = 'success'
        status.textContent = form.dataset.success || 'Thanks for subscribing!'
      } catch {
        form.dataset.clFormState = 'error'
        status.textContent = form.dataset.error || 'Could not subscribe. Please try again.'
      } finally {
        submit.disabled = false
        form.removeAttribute('aria-busy')
      }
    })
  })

  const pageTitle = document.title
  document.querySelectorAll('[data-cl-share]').forEach((element) => {
    const toggle = element.querySelector('[data-cl-share-toggle]')
    const actions = element.querySelector('.cl-share-options')
    const status = element.querySelector('[role="status"]')
    const manual = element.querySelector('input')
    const isPreview = element.dataset.clPreview === 'true'
    const url = element.dataset.clShareUrl || (!isPreview && /^https?:$/.test(location.protocol) ? location.href.split('#')[0] : '')
    function setOpen(open) {
      actions.hidden = !open
      toggle.setAttribute('aria-expanded', String(open))
      if (!open) { manual.hidden = true; status.textContent = '' }
    }
    toggle.addEventListener('click', () => setOpen(actions.hidden))
    element.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !actions.hidden) {
        event.stopPropagation()
        setOpen(false)
        toggle.focus()
      }
    })
    element.querySelectorAll('[data-cl-share-action]').forEach((button) => {
      const action = button.dataset.clShareAction
      if (action === 'native') {
        if (url && !isPreview && navigator.share) button.hidden = false
        else if (actions.children.length === 1) { button.dataset.clShareAction = 'copy'; button.textContent = 'Copy link'; button.hidden = false }
      }
      button.addEventListener('click', async () => {
        if (!url) { status.textContent = 'Set a public site URL to try sharing here.'; return }
        if (button.dataset.clShareAction === 'native') {
          try { await navigator.share({ title: pageTitle, url }) }
          catch (error) { if (error.name !== 'AbortError') status.textContent = 'Sharing is unavailable on this device.' }
        } else if (action === 'email') {
          if (isPreview) { status.textContent = 'Email sharing is available on the exported site.'; return }
          location.href = 'mailto:?subject=' + encodeURIComponent(pageTitle) + '&body=' + encodeURIComponent(url)
        } else {
          try {
            await navigator.clipboard.writeText(url)
            status.textContent = element.dataset.clShareFeedback
          } catch {
            manual.value = url
            manual.hidden = false
            manual.select()
            status.textContent = 'Copy the selected link.'
          }
        }
      })
    })
  })

  return true
}

if (!startCreator() && document.body.matches('.cl-site')) {
  const root = document.getElementById('root')
  if (root) {
    const observer = new MutationObserver(() => { if (startCreator()) observer.disconnect() })
    observer.observe(root, { childList: true, subtree: true })
  }
}

