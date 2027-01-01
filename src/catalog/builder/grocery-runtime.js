function startGroceryElements() {
  const site = document.querySelector('.builder-site')
  if (!site) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)')
  const motion = () => !reduced.matches && site.dataset.motion !== 'none' && !site.hasAttribute('data-decorative-paused')
  const priceRolls = new Map()
  function rollPrice(price, previous, next, direction, duration) {
    const leaving = document.createElement('span')
    const arriving = document.createElement('span')
    leaving.textContent = previous
    leaving.setAttribute('aria-hidden', 'true')
    arriving.textContent = next
    price.replaceChildren(leaving, arriving)
    price.setAttribute('data-period-rolling', '')
    const timing = { duration, easing: 'ease-in-out' }
    const outgoing = leaving.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-direction * 110}%)` }], timing)
    const incoming = arriving.animate([{ transform: `translateY(${direction * 110}%)` }, { transform: 'translateY(0)' }], timing)
    function finish() {
      if (priceRolls.get(price) !== finish) return
      priceRolls.delete(price)
      price.textContent = next
      price.removeAttribute('data-period-rolling')
      outgoing.cancel()
      incoming.cancel()
    }
    priceRolls.set(price, finish)
    incoming.finished.then(finish, finish)
  }
  for (const collage of site.querySelectorAll('[data-collage]')) {
    const amount = Number(collage.dataset.collagePointer)
    if (!amount) continue
    collage.addEventListener('pointermove', (event) => {
      if (!motion() || !finePointer.matches || event.pointerType === 'touch') return
      const bounds = collage.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return
      collage.style.setProperty('--collage-x', ((event.clientX - bounds.left) / bounds.width * 2 - 1) * amount + 'px')
      collage.style.setProperty('--collage-y', ((event.clientY - bounds.top) / bounds.height * 2 - 1) * amount + 'px')
    }, { passive: true })
    collage.addEventListener('pointerleave', () => {
      collage.style.removeProperty('--collage-x')
      collage.style.removeProperty('--collage-y')
    })
  }
  const pricingSections = site.querySelectorAll('[data-period]')
  if (pricingSections.length) {
    const settlePrices = () => { if (!motion()) for (const finish of priceRolls.values()) finish() }
    reduced.addEventListener('change', settlePrices)
    new MutationObserver(settlePrices).observe(site, { attributes: true, attributeFilter: ['data-motion','data-decorative-paused'] })
  }
  for (const pricing of pricingSections) {
    if (pricing.dataset.featuredFirst === 'true') {
      const cards = pricing.querySelector(':scope > .builder-period-cards')
      const original = [...cards.children]
      const plans = new Map()
      for (const card of original) {
        const plan = card.matches('[data-period-plan]') ? card : card.querySelector('[data-period-plan]')
        if (plan?.closest('[data-period]') === pricing) plans.set(card, plan.hasAttribute('data-plan-featured'))
      }
      const ordered = [...plans.keys()].sort((left, right) => Number(plans.get(right)) - Number(plans.get(left)))
      let position = 0
      const featuredFirst = original.map((card) => plans.has(card) ? ordered[position++] : card)
      const stacked = matchMedia('(width < 720px)')
      const reorder = () => {
        const focused = document.activeElement
        const restoreFocus = cards.contains(focused)
        const expected = stacked.matches ? featuredFirst : original
        expected.forEach((card, index) => {
          const current = cards.children[index]
          if (current && current !== card) cards.insertBefore(card, current)
        })
        if (restoreFocus && focused !== document.activeElement) focused.focus({ preventScroll: true })
      }
      stacked.addEventListener('change', reorder)
      reorder()
    }
    const choices = [...pricing.querySelectorAll('[data-period-choice]')].filter((button) => button.closest('[data-period]') === pricing)
    const prices = [...pricing.querySelectorAll('[data-period-price]')].filter((price) => price.closest('[data-period]') === pricing)
    const savings = [...pricing.querySelectorAll('[data-period-savings]')].filter((badge) => badge.closest('[data-period]') === pricing)
    if (choices.length !== 2 || !prices.length) continue
    const switcher = choices[0].parentElement
    const status = pricing.querySelector('[data-period-status]')
    function update(index, announce = false) {
      switcher.dataset.periodSelected = String(index)
      choices.forEach((button, position) => button.setAttribute('aria-pressed', String(index === position)))
      const duration = parseFloat(getComputedStyle(pricing).getPropertyValue('--period-duration')) || 300
      for (const price of prices) {
        priceRolls.get(price)?.()
        const previous = price.textContent
        const next = index ? price.dataset.alternatePrice : price.dataset.primaryPrice
        if (!next || next === previous) continue
        if (announce && motion() && typeof price.animate === 'function') rollPrice(price, previous, next, index ? 1 : -1, duration)
        else price.textContent = next
      }
      savings.forEach((badge) => { badge.hidden = !index })
      if (announce && status) status.textContent = choices[index].textContent + ' prices displayed.'
    }
    choices.forEach((button, index) => button.addEventListener('click', () => update(index, true)))
    update(pricing.dataset.startPeriod === '1' ? 1 : 0)
    switcher.hidden = false
  }
  const normalize = (value) => value.toUpperCase().replace(/[ -]/g, '')
  for (const form of site.querySelectorAll('[data-delivery-demo]')) {
    const field = form.querySelector('input[type=text]')
    const button = form.querySelector('button[type=submit]')
    const status = form.querySelector('[data-form-status]')
    if (!field || !button || !status) continue
    const prefixes = JSON.parse(form.dataset.deliveryPrefixes || '[]').map(normalize).filter(Boolean)
    button.disabled = false
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      const postcode = field.value.trim()
      const valid = /^[a-z0-9][a-z0-9 -]{1,11}$/i.test(postcode)
      const match = valid && prefixes.some((prefix) => normalize(postcode).startsWith(prefix))
      form.dataset.deliveryResult = match ? 'match' : 'unavailable'
      status.textContent = match ? form.dataset.success :
        valid ? form.dataset.deliveryUnavailable : form.dataset.error || 'Use a postcode with 2 to 12 letters or numbers.'
    })
  }
}
