function startBuilderLightboxes(root) {
  const photos = new Map([...root.querySelectorAll('[data-builder-lightbox]')].map((figure) => {
    const dialog = figure.querySelector(':scope > [data-lightbox-dialog]')
    const caption = dialog.querySelector('[data-lightbox-caption]')
    return [figure, { figure, dialog, image: dialog.querySelector('[data-lightbox-image] img'),
      title: dialog.getAttribute('aria-label'), caption: [...caption.childNodes].map((node) => node.cloneNode(true)) }]
  }))
  if (!photos.size) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')

  function expand(dialog, opener) {
    if (dialog.dataset.lightboxZoom !== 'true' || reduced.matches || document.body.dataset.motion === 'none' ||
      document.body.hasAttribute('data-decorative-paused')) return
    const thumbnail = opener.querySelector('img')
    const image = dialog.querySelector('[data-lightbox-image] img')
    if (!thumbnail || !image || !thumbnail.complete || !thumbnail.naturalWidth) return
    const from = thumbnail.getBoundingClientRect()
    const to = image.getBoundingClientRect()
    if (!from.width || !from.height || !to.width || !to.height) return
    const overlay = thumbnail.cloneNode()
    overlay.removeAttribute('id')
    overlay.setAttribute('aria-hidden', 'true')
    overlay.className = 'builder-lightbox-flight'
    Object.assign(overlay.style, { inset: `${to.top}px auto auto ${to.left}px`, width: `${to.width}px`, height: `${to.height}px` })
    dialog.append(overlay)
    image.style.visibility = 'hidden'
    const motion = overlay.animate([
      { transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})` },
      { transform: 'none' },
    ], { duration: Number(dialog.dataset.lightboxDuration), easing: 'ease-out' })
    const finish = () => {
      overlay.remove()
      image.style.removeProperty('visibility')
      reduced.removeEventListener('change', cancel)
      dialog.removeEventListener('close', cancel)
    }
    const cancel = () => motion.cancel()
    reduced.addEventListener('change', cancel)
    dialog.addEventListener('close', cancel, { once: true })
    motion.finished.then(finish, finish)
    return cancel
  }

  for (const photo of photos.values()) {
    const { dialog, figure } = photo
    const controls = dialog.querySelector('.builder-lightbox-controls')
    const imageSlot = dialog.querySelector('[data-lightbox-image]')
    const caption = dialog.querySelector('[data-lightbox-caption]')
    const count = dialog.querySelector('[data-lightbox-count]')
    const heading = dialog.querySelector('h2')
    const group = figure.closest('[data-lightbox-gallery]')
    let slides = [photo]
    let current = 0
    let cancelExpansion
    let thumbs = []
    let finger
    const thumbnailBar = group?.hasAttribute('data-lightbox-thumbnails') ? document.createElement('div') : undefined
    if (thumbnailBar) {
      thumbnailBar.className = 'library-gallery-thumbnails'
      thumbnailBar.setAttribute('role', 'group')
      thumbnailBar.setAttribute('aria-label', 'Choose a photo')
      dialog.append(thumbnailBar)
    }
    function render(item) {
      heading.textContent = item.title
      dialog.setAttribute('aria-label', item.title)
      const image = item.image.cloneNode(true)
      image.loading = 'eager'
      imageSlot.replaceChildren(image)
      caption.replaceChildren(...item.caption.map((node) => node.cloneNode(true)))
      caption.hidden = !item.caption.length
    }
    function move(direction) {
      if (slides.length < 2) return
      cancelExpansion?.()
      current = (current + direction + slides.length) % slides.length
      render(slides[current])
      count.textContent = `Photo ${current + 1} of ${slides.length}: ${slides[current].title}`
      thumbs.forEach((button, index) => button.setAttribute('aria-pressed', String(index === current)))
    }
    dialog.addEventListener('reuseme:dialog-opened', (event) => {
      slides = group?.dataset.lightboxGallery === 'true'
        ? [...group.querySelectorAll('[data-builder-lightbox]')].filter((item) => item.closest('[data-lightbox-gallery]') === group &&
          item.getClientRects().length && !item.closest('[hidden]')).map((item) => photos.get(item)).filter(Boolean) : [photo]
      if (!slides.includes(photo)) slides = [photo]
      current = slides.indexOf(photo)
      controls.hidden = slides.length < 2
      count.textContent = `Photo ${current + 1} of ${slides.length}`
      if (thumbnailBar) {
        thumbs = slides.map((entry, index) => {
          const button = libraryControlButton(entry.title, () => move(index - current), { 'aria-pressed': String(index === current) })
          const image = entry.image.cloneNode()
          image.alt = ''
          image.removeAttribute('id')
          button.replaceChildren(image)
          button.setAttribute('aria-label', entry.title)
          return button
        })
        thumbnailBar.replaceChildren(...thumbs)
      }
      cancelExpansion = expand(dialog, event.detail)
    })
    dialog.addEventListener('close', () => {
      cancelExpansion?.()
      render(photo)
    })
    controls.querySelectorAll('[data-lightbox-step]').forEach((button) => button.addEventListener('click', () => move(Number(button.dataset.lightboxStep))))
    imageSlot.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch' && event.isPrimary) finger = { x: event.clientX, y: event.clientY }
    }, { passive: true })
    imageSlot.addEventListener('pointerup', (event) => {
      if (!finger) return
      const x = event.clientX - finger.x
      const y = event.clientY - finger.y
      finger = undefined
      if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) move(x < 0 ? 1 : -1)
    }, { passive: true })
    imageSlot.addEventListener('pointercancel', () => { finger = undefined })
    dialog.addEventListener('keydown', (event) => {
      if (slides.length < 2 || !['ArrowLeft','ArrowRight'].includes(event.key)) return
      event.preventDefault()
      move(event.key === 'ArrowRight' ? 1 : -1)
    })
  }
}
