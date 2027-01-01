function startLibraryVariants(root) {
  for (const image of root.querySelectorAll('img[data-image-loading-backdrop]')) {
    function clearBackdrop() {
      if (image.naturalWidth) image.style.removeProperty('background-color')
    }
    image.addEventListener('load', clearBackdrop, { once: true })
    if (image.complete) clearBackdrop()
  }
  const deferredImages = [...root.querySelectorAll('img[data-viewport-image]')]
  function loadImage(image) {
    if (!image.hasAttribute('data-viewport-image')) return
    if (image.dataset.viewportSrcset) {
      image.sizes = image.dataset.viewportSizes
      image.srcset = image.dataset.viewportSrcset
    }
    image.src = image.dataset.viewportImage
    image.removeAttribute('data-viewport-image')
    image.removeAttribute('data-viewport-srcset')
    image.removeAttribute('data-viewport-sizes')
  }
  if (deferredImages.length) {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) if (isIntersecting) {
          loadImage(target)
          observer.unobserve(target)
        }
      }, { rootMargin: '250px' })
      deferredImages.forEach((image) => observer.observe(image))
    } else deferredImages.forEach(loadImage)
  }
  for (const input of root.querySelectorAll('input[type=file][data-attachment-limit]')) {
    const max = Number(input.dataset.attachmentLimit)
    const types = input.accept.split(',')
    function validate() {
      const file = input.files[0]
      input.setCustomValidity(!file ? '' : file.size > max * 1024 * 1024 ? `Choose a file up to ${max} MB.`
        : types.includes(file.type) ? '' : 'Choose a file in one of the accepted formats.')
    }
    input.addEventListener('change', validate)
    input.form?.addEventListener('reset', () => requestAnimationFrame(validate))
    validate()
  }
  for (const form of root.querySelectorAll('form:has([data-field-condition],[data-stage-condition])')) {
    const ordered = [...form.querySelectorAll('[data-booking-field],[data-stage-condition]')]
    const byId = new Map()
    const conditions = []
    for (const field of ordered) {
      const stage = field.hasAttribute('data-stage-condition')
      const outer = stage ? null : field.closest('[data-stage-condition]')
      const data = field.dataset.stageCondition || field.dataset.fieldCondition
      const { source, value } = data ? JSON.parse(data) : {}
      const controller = byId.get(source)?.filter((input) => ['radio','checkbox','select-one'].includes(input.type)) ?? []
      const inputs = [...field.querySelectorAll('input,select,textarea')].filter((input) =>
        !stage || !input.closest('[data-booking-field]'))
      if (controller.length || outer) {
        const target = field.parentElement.matches('[data-quote-invalid],[data-question-step]') ? field.parentElement : field
        conditions.push({ target, value, controller, outer, controls: inputs.map((input) => ({ input, disabled: input.disabled })) })
      }
      if (!stage) byId.set(field.dataset.bookingField, inputs)
    }
    if (!conditions.length) continue
    function update() {
      for (const { target, value, controller, outer, controls } of conditions) {
        const matches = !controller.length || controller.some((input) => !input.disabled && (input.type === 'checkbox'
          ? input.checked : input.type === 'radio' ? input.checked && input.value === value : !!value && input.value === value))
        const shown = matches && !outer?.hasAttribute('data-condition-hidden')
        target.toggleAttribute('data-condition-hidden', !shown)
        controls.forEach(({ input, disabled }) => { input.disabled = !shown || disabled })
      }
      form.dispatchEvent(new Event('reuseme:conditions'))
    }
    form.addEventListener('input', update)
    form.addEventListener('change', update)
    form.addEventListener('reset', () => requestAnimationFrame(update))
    update()
  }
  for (const calendar of root.querySelectorAll('[data-catalog-calendar]')) {
    const input = calendar.querySelector('[data-catalog-date]')
    const target = document.getElementById(calendar.dataset.catalogTarget)
    const month = calendar.dataset.catalogCalendar === 'month'
    if (!input.value) input.value = venueDate(new Date(), target?.dataset.scheduleZone)
    const announce = () => {
      if (input.validity.valid && input.value) target?.dispatchEvent(new CustomEvent('reuseme:calendar-date', { detail: input.value }))
    }
    input.addEventListener('change', announce)
    for (const button of calendar.querySelectorAll('[data-calendar-step]')) button.addEventListener('click', () => {
      const date = new Date((input.value || venueDate(new Date(), target?.dataset.scheduleZone)) + 'T00:00:00Z')
      const step = Number(button.dataset.calendarStep)
      if (month) {
        const day = date.getUTCDate()
        date.setUTCDate(1)
        date.setUTCMonth(date.getUTCMonth() + step)
        const last = new Date(date.valueOf())
        last.setUTCMonth(last.getUTCMonth() + 1, 0)
        date.setUTCDate(Math.min(day, last.getUTCDate()))
      } else date.setUTCDate(date.getUTCDate() + step)
      if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) return
      input.valueAsDate = date
      announce()
    })
  }
  for (const loader of root.querySelectorAll('[data-library-loader]:not([data-loader-editor])')) {
    if (loader.dataset.libraryLoader === 'manual') continue
    const target = document.getElementById(loader.dataset.libraryTarget)
    if (loader.dataset.libraryLoader === 'form') {
      const form = target?.matches('form') ? target : target?.querySelector('form')
      if (!form) continue
      const update = () => { loader.hidden = form.dataset.submissionState !== 'sending' }
      const ring = loader.querySelector('.library-ring b')
      if (ring) ring.textContent = '…'
      new MutationObserver(update).observe(form, { attributes: true, attributeFilter: ['data-submission-state'] })
      update()
      continue
    }
    const page = loader.dataset.libraryLoader === 'page'
    const selector = 'img[src],img[data-viewport-image],video[src],video:has(source[src])'
    const media = page ? [...root.querySelectorAll(selector)].filter((item) => !item.matches('[loading=lazy],[data-viewport-image],video[preload=none]'))
      : target?.matches(selector) ? [target] : [...(target?.querySelectorAll(selector) ?? [])]
    let pending = media.length + Number(page)
    const total = pending
    function update() {
      const amount = total ? Math.round(100 * (total - pending) / total) : 100
      const ring = loader.querySelector('.library-ring')
      if (ring) {
        ring.style.setProperty('--library-progress', amount + '%')
        ring.querySelector('b').textContent = amount + '%'
        loader.setAttribute('aria-valuenow', String(amount))
      }
      const checklist = [...loader.querySelectorAll('li')]
      checklist.forEach((item, index) => {
        const complete = amount >= 100 * (index + 1) / checklist.length
        item.toggleAttribute('data-complete', complete)
        item.querySelector('span').textContent = complete ? '✓' : '○'
      })
      loader.hidden = pending === 0
    }
    function complete() { pending--; update() }
    if (page) {
      if (document.readyState === 'complete') pending--
      else window.addEventListener('load', complete, { once: true })
    }
    for (const item of media) {
      const image = item instanceof HTMLImageElement
      if (image ? item.complete && !item.hasAttribute('data-viewport-image') : item.readyState >= 1 || item.error) {
        pending--
        continue
      }
      const loaded = image ? 'load' : 'loadedmetadata'
      const finish = () => {
        item.removeEventListener(loaded, finish)
        item.removeEventListener('error', finish)
        complete()
      }
      item.addEventListener(loaded, finish)
      item.addEventListener('error', finish)
    }
    update()
  }

  for (const panel of root.querySelectorAll('[data-library-loan]')) {
    const fields = [...panel.querySelectorAll('input')].slice(0, 3)
    const output = panel.querySelector('[data-loan-payment]')
    const currency = new Intl.NumberFormat('en', { style: 'currency', currency: panel.dataset.libraryCurrency })
    function estimate() {
      if (fields.some((input) => !input.validity.valid || !Number.isFinite(input.valueAsNumber))) {
        output.value = 'Check the loan assumptions.'
        return
      }
      const [principal, annualRate, years] = fields.map((input) => input.valueAsNumber)
      const months = years * 12
      const rate = annualRate / 1200
      const monthly = rate === 0 ? principal / months : principal * rate / -Math.expm1(-months * Math.log1p(rate))
      output.value = currency.format(monthly)
    }
    fields.forEach((field) => field.addEventListener('input', estimate))
    estimate()
  }

  for (const panel of root.querySelectorAll('[data-library-pricing]')) {
    const mode = panel.dataset.libraryPricing
    const base = Number(panel.dataset.libraryBase)
    const total = panel.querySelector('[data-library-total]')
    const quantity = panel.querySelector('[data-library-quantity]')
    const quantityOutput = panel.querySelector('[data-library-quantity-output]')
    const custom = panel.querySelector('[data-library-custom]')
    const donation = panel.querySelector('[data-library-donation]')
    const destination = donation?.href
    const currency = new Intl.NumberFormat('en', { style: 'currency', currency: panel.dataset.libraryCurrency })
    function update(event) {
      if (custom && event?.target.matches('[data-library-choice]')) custom.value = ''
      if (quantity) quantityOutput.value = quantity.value
      const chosen = [...panel.querySelectorAll('[data-library-choice]:checked')].reduce((sum, input) => sum + Number(input.value), 0)
      const hasCustom = custom && !!custom.value
      const amount = quantity ? base * quantity.valueAsNumber : mode === 'PRC10'
        ? hasCustom ? custom.validity.valid ? Math.round(custom.valueAsNumber * 100) : 0 : chosen : base + chosen
      total.value = currency.format(amount / 100)
      if (donation) {
        if (!amount) {
          donation.removeAttribute('href')
          donation.setAttribute('aria-disabled', 'true')
        } else {
          const url = new URL(destination)
          url.searchParams.set('amount', (amount / 100).toFixed(2))
          url.searchParams.set('currency', panel.dataset.libraryCurrency)
          donation.href = url
          donation.removeAttribute('aria-disabled')
        }
      }
    }
    panel.addEventListener('input', update)
    update()
  }

  for (const button of root.querySelectorAll('[data-library-submit]')) {
    const target = document.getElementById(button.dataset.librarySubmit)
    const form = target?.matches('form') ? target : target?.querySelector('form')
    const submit = form?.querySelector('button[type=submit]')
    if (!submit) continue
    const label = button.querySelector('[data-library-button-label]')
    function update() {
      const state = form.dataset.submissionState || 'ready'
      label.textContent = { sending: button.dataset.labelSending, success: button.dataset.labelSuccess,
        error: button.dataset.labelError }[state] || button.dataset.labelReady
      button.dataset.libraryState = state
      button.disabled = submit.disabled || state === 'sending'
    }
    const observer = new MutationObserver(update)
    observer.observe(form, { attributes: true, attributeFilter: ['data-submission-state', 'disabled'], subtree: true })
    button.addEventListener('click', () => form.requestSubmit(submit))
    update()
  }

  const bars = [...root.querySelectorAll('[data-library-reading]')]
  const reveal = 'IntersectionObserver' in window && new IntersectionObserver((entries, observer) => {
    for (const { target, isIntersecting } of entries) if (isIntersecting) {
      target.setAttribute('data-brush-visible', '')
      observer.unobserve(target)
    }
  })
  if (reveal) root.querySelectorAll('[data-brush-heading]').forEach((heading) => reveal.observe(heading))
  if (!bars.length) return
  let pending = false
  function sync() {
    pending = false
    for (const bar of bars) {
      const target = document.getElementById(bar.dataset.libraryReading)
      const box = target?.getBoundingClientRect()
      const limit = document.documentElement.scrollHeight - innerHeight
      const fraction = box ? -box.top / Math.max(1, box.height - innerHeight) : limit ? scrollY / limit : 0
      bar.querySelector('progress').value = Math.max(0, Math.min(100, fraction * 100))
    }
  }
  function queue() {
    if (pending) return
    pending = true
    requestAnimationFrame(sync)
  }
  window.addEventListener('scroll', queue, { passive: true })
  window.addEventListener('resize', queue)
  sync()
}
