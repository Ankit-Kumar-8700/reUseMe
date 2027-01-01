function startStaySearch(root) {
  const narrow = matchMedia('(width < 640px)')
  for (const widget of root.querySelectorAll('[data-stay-search]')) {
    const inline = widget.querySelector('[data-stay-inline]')
    const form = inline.querySelector('form')
    const sheet = widget.querySelector('[data-stay-sheet]')
    const open = widget.querySelector('[data-stay-open]')
    const close = widget.querySelector('[data-stay-close]')
    const arrival = form.querySelector('[data-stay-arrival]')
    const departure = form.querySelector('[data-stay-departure]')
    const month = form.querySelector('[data-stay-month]')
    const firstDateInput = month || arrival
    const guests = form.querySelector('[data-stay-guests]')
    const output = form.querySelector('[data-stay-result]')
    const destinationFilter = form.querySelector('[data-stay-location]')
    const clear = form.querySelector('[data-stay-clear]')
    const collection = widget.dataset.stayCollection && document.getElementById(widget.dataset.stayCollection)
    if (collection?.hasAttribute('data-builder-collection')) {
      const locations = [...new Set([...collection.querySelectorAll('[data-list-location]')].filter((item) =>
        item.dataset.builderListItem === collection.dataset.builderCollection).map((item) => item.dataset.listLocation))]
      destinationFilter.append(...locations.map((name) => new Option(name)))
      destinationFilter.closest('label').hidden = !locations.length
      clear.addEventListener('click', () => {
        collection.dispatchEvent(new CustomEvent('reuseme:stay-filter'))
        form.querySelector('button[type=submit]').focus()
      })
      collection.addEventListener('reuseme:stay-cleared', () => {
        clear.hidden = true
        destinationFilter.value = ''
        output.textContent = 'Stay filters cleared.'
      })
    }
    const steps = [...form.querySelectorAll('[data-stay-step]')]
    const minimum = Number(widget.dataset.stayMinimum)
    const upper = Number(guests.max)
    if (arrival) arrival.max = new Date(Date.UTC(9999, 11, 31 - minimum)).toISOString().slice(0, 10)
    const usesSheet = () => widget.dataset.staySheetEnabled === 'true' && narrow.matches && typeof sheet.showModal === 'function'
    let launcher

    function updateDates() {
      const today = venueDate(new Date(), widget.dataset.stayZone)
      if (month) {
        month.min = today.slice(0, 7)
        month.setCustomValidity(month.value && month.value < month.min ? 'Choose this month or a later month.' : '')
        return
      }
      arrival.min = today
      const earliest = new Date(arrival.validity.valid ? arrival.valueAsNumber : Date.parse(today))
      earliest.setUTCDate(earliest.getUTCDate() + minimum)
      departure.min = earliest.toISOString().split('T')[0]
      departure.setCustomValidity(departure.validity.rangeUnderflow
        ? 'Choose a check-out date at least ' + minimum + (minimum === 1 ? ' night' : ' nights') + ' after check-in.' : '')
    }

    function updateGuests() {
      const count = guests.valueAsNumber
      steps[0].disabled = count <= 1
      steps[1].disabled = count >= upper
    }

    function updateMode() {
      if (!usesSheet() && sheet.open) sheet.close()
      inline.hidden = usesSheet()
      open.hidden = !usesSheet()
    }

    function openSheet(source) {
      if (!usesSheet() || sheet.open || !open.getClientRects().length) return
      launcher = source
      updateDates()
      sheet.append(form)
      sheet.showModal()
      firstDateInput.focus({ preventScroll: true })
    }

    for (const button of steps) button.addEventListener('click', () => {
      const current = Number.isFinite(guests.valueAsNumber) ? guests.valueAsNumber : 1
      guests.value = String(Math.max(1, Math.min(upper, Math.round(current) + Number(button.dataset.stayStep))))
      updateGuests()
      output.textContent = ''
    })
    open.addEventListener('click', () => openSheet(open))
    close.addEventListener('click', () => sheet.close())
    sheet.addEventListener('close', () => {
      if (sheet.open) return
      inline.append(form)
      if (usesSheet()) (launcher?.getClientRects().length ? launcher : open).focus({ preventScroll: true })
      else if (!inline.hidden) firstDateInput.focus({ preventScroll: true })
    })
    narrow.addEventListener('change', updateMode)

    if (!location.href.startsWith('about:srcdoc')) {
      document.addEventListener('click', (event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
        const link = event.target.closest('a[href^="#"]')
        if (link?.getAttribute('href') === '#' + widget.id) openSheet(link)
      })
      const follow = () => { if (location.hash === '#' + widget.id) openSheet(open) }
      window.addEventListener('hashchange', follow)
      if (location.hash) requestAnimationFrame(follow)
    }

    form.addEventListener('focusin', updateDates)
    form.addEventListener('input', () => {
      updateDates()
      updateGuests()
      output.textContent = ''
    })
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      updateDates()
      if (!form.reportValidity()) return
      const location = destinationFilter?.value.trim() ?? ''
      const period = month ? { month: month.value } : { arrival: arrival.value, departure: departure.value }
      if (widget.dataset.stayCollection) {
        if (!collection?.hasAttribute('data-builder-collection')) {
          output.textContent = 'The linked collection is unavailable.'
          return
        }
        collection.dispatchEvent(new CustomEvent('reuseme:stay-filter', {
          detail: { ...period, guests: guests.valueAsNumber, location },
        }))
        clear.hidden = false
        output.textContent = 'Stay filters applied.'
        if (sheet.open) sheet.close()
        return
      }
      const provider = widget.dataset.stayProvider
      if (provider) {
        const destination = new URL(provider)
        if (month) {
          destination.searchParams.set('month', month.value)
          if (location) destination.searchParams.set('destination', location)
        } else {
          destination.searchParams.set('check-in', arrival.value)
          destination.searchParams.set('check-out', departure.value)
        }
        destination.searchParams.set('guests', guests.value)
        window.location.assign(destination.href)
        return
      }
      if (month) {
        output.textContent = `Sample trip: ${month.value}, ${guests.value} travelers${location ? ' to ' + location : ''}. Live availability requires a provider.`
        return
      }
      const nights = Math.round((departure.valueAsNumber - arrival.valueAsNumber) / 86400000)
      const count = Number(guests.value)
      output.textContent = 'Sample stay: ' + nights + (nights === 1 ? ' night' : ' nights') + ' for ' + count +
        (count === 1 ? ' guest. ' : ' guests. ') + 'This preview does not check room availability.'
    })

    form.querySelector('button[type=submit]').disabled = false
    updateDates()
    updateGuests()
    updateMode()
  }
}

function startPhotoParallaxFallback(root) {
  if (CSS.supports('animation-timeline', 'view()')) return
  const photos = [...root.querySelectorAll('[data-photo-parallax]')].map((frame) => {
    frame.setAttribute('data-parallax-fallback', '')
    return { frame, media: frame.querySelector('.builder-full-photo-media') }
  }).filter(({ media }) => media)
  if (!photos.length) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let queued = false
  function update() {
    queued = false
    if (reduced.matches) return
    for (const { frame, media } of photos) {
      const box = frame.getBoundingClientRect()
      if (!box.height) continue
      const progress = Math.max(0, Math.min(1, (innerHeight - box.top) / (innerHeight + box.height)))
      media.style.setProperty('--photo-parallax-progress', 2 * progress - 1)
    }
  }
  function schedule() {
    if (queued || reduced.matches) return
    queued = true
    requestAnimationFrame(update)
  }
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule, { passive: true })
  root.addEventListener('scroll', schedule, { capture: true, passive: true })
  reduced.addEventListener('change', schedule)
  schedule()
}
