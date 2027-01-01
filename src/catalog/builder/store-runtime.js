function startStoreElements() {
  const site = document.querySelector('.builder-site')
  if (!site) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const motion = () => !reduced.matches && site.dataset.motion !== 'none' && !site.hasAttribute('data-decorative-paused')
  const memoryOnly = location.href.startsWith('about:srcdoc')
  const seed = document.querySelector('[data-builder-catalog]')
  const catalog = seed ? JSON.parse(seed.dataset.builderCatalog) : []
  const money = new Intl.NumberFormat('en', { style: 'currency', currency: seed?.dataset.currency || 'USD' })
  const productIds = new Set(catalog.filter(({ base }) => !base).map(({ id }) => id))
  document.addEventListener('click', (event) => {
    const drawerLink = event.target.closest('[data-store-drawer] dialog a[href^="#"]:not([data-page]), dialog a[href^="#"]:not([data-page])[data-store-saved-link]')
    drawerLink?.closest('dialog')?.close()
    const link = event.target.closest('a[data-store-category-link]')
    if (link?.getAttribute('href').startsWith('#') && !link.dataset.page) {
      document.dispatchEvent(new CustomEvent('store:category', { detail: link.dataset.storeCategoryLink }))
    }
  })
  if (memoryOnly) window.addEventListener('message', (event) => {
    if (event.source === parent && event.data?.type === 'reuseme:store-category' && typeof event.data.category === 'string') {
      document.dispatchEvent(new CustomEvent('store:category', { detail: event.data.category }))
    }
  })

  for (const gallery of document.querySelectorAll('[data-store-gallery]')) {
    const images = gallery.querySelector('.store-gallery-images')
    const frames = [...images.querySelectorAll('[data-store-gallery-frame], .builder-image')].filter((frame) =>
      frame.closest('[data-store-gallery]') === gallery && frame.querySelector('img') && !frame.closest('[hidden]'))
    const thumbnails = gallery.querySelector('.store-gallery-thumbs')
    if (frames.length < 2) continue
    for (const frame of frames) {
      for (let wrapper = frame.parentElement; wrapper && wrapper !== images; wrapper = wrapper.parentElement) {
        if (wrapper.className && typeof wrapper.className === 'string' && wrapper.className.includes('element-placement')) {
          wrapper.setAttribute('data-store-gallery-layout', '')
        }
      }
    }
    const buttons = []
    function select(index) {
      frames.forEach((frame, i) => { frame.hidden = i !== index })
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)))
      const button = buttons[index]
      if (button.offsetLeft < thumbnails.scrollLeft ||
          button.offsetLeft + button.offsetWidth > thumbnails.scrollLeft + thumbnails.clientWidth) {
        thumbnails.scrollTo({ left: button.offsetLeft, behavior: motion() ? 'smooth' : 'instant' })
      }
      if (motion() && gallery.dataset.storeMotion !== 'false') {
        frames[index].animate([{ opacity: .35 }, { opacity: 1 }], { duration: Number(gallery.dataset.storeMotionTime) || 220, easing: 'ease-out' })
      }
    }
    frames.forEach((frame, index) => {
      const photo = frame.querySelector('img')
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', 'Show photo ' + (index + 1) + (photo.alt ? ': ' + photo.alt : ''))
      const thumb = new Image(60, 60)
      thumb.alt = ''
      thumb.src = photo.currentSrc || photo.src
      thumb.loading = 'lazy'
      button.append(thumb)
      button.addEventListener('click', () => select(index))
      button.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        const next = (index + frames.length + (event.key === 'ArrowRight' ? 1 : -1)) % frames.length
        select(next)
        buttons[next].focus()
      })
      buttons.push(button)
      thumbnails.append(button)
    })
    thumbnails.hidden = false
    select(0)
    document.addEventListener('reuseme:reveal-item', (event) => {
      const index = frames.findIndex((frame) => frame.contains(event.detail))
      if (index >= 0) select(index)
    })
  }

  const variants = new Map()
  for (const item of catalog) if (item.base) {
    variants.set(item.base, [...(variants.get(item.base) ?? []), item])
  }
  for (const group of document.querySelectorAll('[data-store-swatches]')) {
    const buttons = [...group.querySelectorAll('button')]
    buttons.forEach((button) => button.addEventListener('click', () => {
      buttons.forEach((option) => option.setAttribute('aria-pressed', String(option === button)))
      const product = group.closest('[data-store-product]')
      const add = product?.querySelector('[data-builder-add]')
      if (!add) return
      const selection = []
      for (const options of product.querySelectorAll('[data-store-swatches]')) {
        if (options.closest('[data-store-product]') !== product) continue
        if (options.dataset.storeSwatches === group.dataset.storeSwatches && options !== group) {
          options.querySelectorAll('button').forEach((peer) =>
            peer.setAttribute('aria-pressed', String(peer.dataset.storeOption === button.dataset.storeOption)))
        }
        selection[Number(options.dataset.storeSwatches)] = options.querySelector('[aria-pressed=true]')?.dataset.storeOption
      }
      const variant = variants.get(product.dataset.storeProduct)?.find(({ choices }) =>
        choices.length === selection.length && choices.every((choice, index) => selection[index] === choice))
      add.disabled = !variant
      add.textContent = variant ? 'Add to cart' : 'Unavailable'
      if (variant) {
        add.dataset.builderAdd = variant.id
        const price = product.querySelector('[data-store-variant-price]')
        if (price) price.textContent = money.format(variant.price / 100)
        const oldPrice = product.querySelector('[data-store-old-price]')
        if (oldPrice) oldPrice.hidden = Number(oldPrice.dataset.storeOldPrice) <= variant.price
      }
    }))
  }
  for (const button of document.querySelectorAll('[data-store-step]')) {
    const input = button.closest('.store-quantity').querySelector('input')
    button.addEventListener('click', () => {
      const next = (input.valueAsNumber || 1) + Number(button.dataset.storeStep)
      input.value = String(Math.max(1, Math.min(99, next)))
    })
  }

  const storageKey = 'reuseme:wishlist:' + ([...productIds][0] || 'empty')
  const cleanSaved = (list) => new Set(Array.isArray(list) ? list.filter((id) => productIds.has(id)) : [])
  let saved = new Set()
  if (!memoryOnly && productIds.size) {
    try { saved = cleanSaved(JSON.parse(sessionStorage.getItem(storageKey) || '[]')) } catch { /* Use memory. */ }
  }
  const hearts = [...document.querySelectorAll('[data-store-wishlist]')]
  function updateWishlist() {
    for (const button of hearts) {
      const active = saved.has(button.dataset.storeWishlist)
      button.textContent = active ? '♥' : '♡'
      button.setAttribute('aria-pressed', String(active))
    }
    for (const item of document.querySelectorAll('[data-store-saved-product]')) item.hidden = !saved.has(item.dataset.storeSavedProduct)
    for (const empty of document.querySelectorAll('[data-store-no-saved]')) empty.hidden = saved.size !== 0
    document.dispatchEvent(new CustomEvent('store:wishlist', { detail: [...saved] }))
  }
  if (memoryOnly) window.addEventListener('message', (event) => {
    if (event.source !== parent || event.data?.type !== 'reuseme:wishlist-state') return
    saved = cleanSaved(event.data.entries)
    updateWishlist()
  })
  for (const heart of hearts) heart.addEventListener('click', () => {
    const id = heart.dataset.storeWishlist
    if (!productIds.has(id)) return
    if (saved.has(id)) saved.delete(id)
    else saved.add(id)
    if (memoryOnly) parent.postMessage({ type: 'reuseme:wishlist-change', entries: [...saved] }, '*')
    else {
      try { sessionStorage.setItem(storageKey, JSON.stringify([...saved])) } catch { /* Use memory. */ }
    }
    updateWishlist()
  })
  updateWishlist()

  const searches = [...document.querySelectorAll('[data-store-search]')]
  const recentKey = 'reuseme:store-search:' + ([...productIds][0] || 'empty')
  const cleanRecent = (values) => Array.isArray(values) ? [...new Set(values.filter((value) =>
    typeof value === 'string' && value.trim().length > 0 && value.length <= 80))].slice(0, 5) : []
  let recent = []
  if (searches.length && !memoryOnly) {
    try { recent = cleanRecent(JSON.parse(sessionStorage.getItem(recentKey) || '[]')) } catch { /* Use memory. */ }
  }
  function saveRecent(entries) {
    recent = cleanRecent(entries)
    if (memoryOnly) parent.postMessage({ type: 'reuseme:store-search-history', entries: recent }, '*')
    else {
      try { sessionStorage.setItem(recentKey, JSON.stringify(recent)) } catch { /* Use memory. */ }
    }
  }
  if (memoryOnly && searches.length) window.addEventListener('message', (event) => {
    if (event.source === parent && event.data?.type === 'reuseme:store-search-state') {
      recent = cleanRecent(event.data.entries)
    }
  })
  for (const search of searches) {
    const input = search.querySelector('input')
    const category = search.querySelector('[data-store-search-category]')
    const results = search.querySelector('.store-search-results')
    const items = [...results.querySelectorAll('[data-store-search-result]')]
    const labels = new Map(items.map((item) => [item, item.textContent.trim()]))
    const empty = results.querySelector('[data-store-no-results]')
    const history = results.querySelector('[data-store-recent]')
    const historyList = history.querySelector('ul')
    const matchesList = results.querySelector('[data-store-matches]')
    function expand(show) {
      results.hidden = !show
    }
    function update() {
      const query = input.value.trim().toLowerCase()
      const filtering = !!query || !!category?.value
      expand(filtering || recent.length > 0)
      history.hidden = filtering || !recent.length
      matchesList.hidden = !filtering
      historyList.replaceChildren()
      if (!history.hidden) for (const term of recent) {
        const row = document.createElement('li')
        const button = document.createElement('button')
        button.type = 'button'
        button.textContent = term
        button.addEventListener('click', () => { input.value = term; input.focus(); update() })
        row.append(button)
        historyList.append(row)
      }
      let matches = 0
      for (const item of items) {
        const label = labels.get(item)
        const index = label.toLowerCase().indexOf(query)
        const action = item.querySelector('a,button')
        const metadata = (item.dataset.searchCategory + ' ' + item.dataset.searchFormats).toLowerCase()
        item.hidden = !filtering || (index < 0 && !metadata.includes(query)) || !action ||
          (!!category?.value && item.dataset.searchCategory !== category.value)
        if (!item.hidden) {
          matches++
          if (query && index >= 0) {
            const mark = document.createElement('mark')
            mark.textContent = label.slice(index, index + query.length)
            action.replaceChildren(label.slice(0,index), mark, label.slice(index + query.length))
          } else action.textContent = label
        }
      }
      empty.hidden = !filtering || matches > 0
    }
    input.addEventListener('input', update)
    input.addEventListener('focus', update)
    input.addEventListener('click', update)
    category?.addEventListener('change', update)
    results.querySelector('[data-store-clear-recent]').addEventListener('click', () => { saveRecent([]); input.focus(); update() })
    for (const item of items) item.addEventListener('click', () => {
      const term = input.value.trim().slice(0, 80)
      if (term) saveRecent([term, ...recent])
      expand(false)
    })
    search.addEventListener('focusout', (event) => {
      if (!search.contains(event.relatedTarget)) expand(false)
    })
    search.addEventListener('keydown', (event) => {
      if (results.hidden || event.target === category) return
      const links = [...results.querySelectorAll('li:not([hidden]) :is(a,button)')].filter((link) => link.getClientRects().length)
      const current = links.indexOf(document.activeElement)
      if (event.key === 'Escape') { event.stopPropagation(); input.focus(); expand(false) }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const next = event.key === 'ArrowDown' ? current + 1 : current < 0 ? links.length - 1 : current - 1
        if (next < 0) input.focus()
        else links[next % links.length]?.focus()
      }
      if (event.key === 'Enter' && document.activeElement === input) links[0]?.click()
    })
  }

  const nav = document.querySelector('[data-store-nav]')
  if (nav) {
    const top = nav.querySelector('.store-nav-top')
    const header = nav.closest('[data-builder-sticky]')
    const dock = document.querySelector('.builder-mobile-dock')
    function updateScrollPadding() {
      nav.style.setProperty('--store-nav-top-height', top.offsetHeight + 'px')
      document.documentElement.style.setProperty('--store-scroll-top', ((header?.offsetHeight ?? 0) + 12) + 'px')
      document.documentElement.style.setProperty('--store-scroll-bottom', ((dock?.offsetHeight ?? 0) + 24) + 'px')
    }
    updateScrollPadding()
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(updateScrollPadding)
      for (const region of [top, header, dock]) if (region) observer.observe(region)
    } else window.addEventListener('resize', updateScrollPadding)
    if (nav.dataset.hideCategories === 'true') {
      let previous = scrollY
      window.addEventListener('scroll', () => {
        if (Math.abs(scrollY - previous) < 8 && scrollY > 20) return
        nav.toggleAttribute('data-store-scrolled', scrollY > 120 && scrollY > previous)
        previous = scrollY
      }, { passive: true })
    }
  }

  if (site.dataset.builderPageMode === 'single' || site.dataset.builderStyle === 'downloads') {
    for (const navigation of document.querySelectorAll('.store-categories')) {
      const links = [...navigation.querySelectorAll('a[href^="#"]:not([data-page],[data-store-category-link],[aria-current=page])')].flatMap((link) => {
        const target = document.getElementById(link.hash.slice(1))
        return target?.closest('main') ? [{ link, target }] : []
      })
      function highlight() {
        const header = navigation.closest('[data-builder-sticky]')
        const bottom = Math.max(0, header?.getBoundingClientRect().bottom ?? 0) + 32
        const active = links.filter(({ target }) => target.getBoundingClientRect().top <= bottom)
          .sort((a,b) => b.target.getBoundingClientRect().top - a.target.getBoundingClientRect().top)[0]
        links.forEach((entry) => {
          if (entry === active) entry.link.setAttribute('aria-current', 'location')
          else entry.link.removeAttribute('aria-current')
        })
      }
      let frame
      const update = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(highlight) }
      window.addEventListener('scroll', update, { passive: true })
      window.addEventListener('resize', update)
      highlight()
    }
  }

  for (const image of document.querySelectorAll('[data-store-skeleton] img')) {
    const frame = image.closest('[data-store-skeleton]')
    const loaded = () => frame.setAttribute('data-store-loaded', '')
    if (image.complete) loaded()
    else {
      image.addEventListener('load', loaded, { once: true })
      image.addEventListener('error', loaded, { once: true })
    }
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) if (isIntersecting) {
        target.setAttribute('data-store-ratings-visible', '')
        observer.unobserve(target)
      }
    }, { threshold: .15 })
    for (const ratings of document.querySelectorAll('[data-store-ratings=true]')) observer.observe(ratings)
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startStoreElements)
else startStoreElements()
