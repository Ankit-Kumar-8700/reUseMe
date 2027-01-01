function venueDate(now, timeZone) {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en', {
        timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      }).formatToParts(now)
      return ['year','month','day'].map((type) => parts.find((part) => part.type === type).value).join('-')
    } catch { /* A blank or invalid location zone falls back to the browser date. */ }
  }
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-')
}

function initializeConsultingElements() {
  const main = document.querySelector('.builder-site :is(#content,[data-shared-catalog-content])')
  if (!main) return false
  const navbars = [...document.querySelectorAll('[data-glass-scroll]')]
  if (navbars.length) {
    const update = () => navbars.forEach((nav) => nav.toggleAttribute('data-nav-scrolled', scrollY >= 40))
    window.addEventListener('scroll', update, { passive: true })
    update()
  }
  for (const form of main.querySelectorAll('[data-future-booking]')) {
    const dates = [...form.querySelectorAll('input[type=date]')]
    const updateDates = () => {
      const minimum = venueDate(new Date(), form.dataset.hoursTimeZone)
      dates.forEach((date) => { if (date.min !== minimum) date.min = minimum })
    }
    form.addEventListener('focusin', updateDates)
    updateDates()
  }
  for (const download of main.querySelectorAll('[data-builder-download]')) {
    let timer
    download.addEventListener('click', () => {
      clearTimeout(timer)
      download.setAttribute('data-download-clicked', '')
      timer = setTimeout(() => download.removeAttribute('data-download-clicked'), 1800)
    })
  }
  return true
}

if (document.body.matches('.builder-site,[data-shared-catalog-page]') && !initializeConsultingElements()) {
  const observer = new MutationObserver(() => { if (initializeConsultingElements()) observer.disconnect() })
  observer.observe(document.body, { childList: true, subtree: true })
}
