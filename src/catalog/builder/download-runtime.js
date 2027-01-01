function startDownloadElements() {
  const deferred = []
  for (const dialog of document.querySelectorAll('.builder-glow-modal')) {
    dialog.addEventListener('close', () => dialog.querySelector('audio')?.pause())
    dialog.addEventListener('click', (event) => {
      if (event.target.closest('a[href^="#"],a[data-page]')) {
        dialog.close()
        return
      }
      if (event.target !== dialog || dialog.dataset.previewDismiss === 'false') return
      const box = dialog.getBoundingClientRect()
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close()
    })
    if (dialog.dataset.previewTrigger === 'interaction') deferred.push(dialog)
  }
  if (deferred.length) {
    function showAfterInteraction(event) {
      if (!event.isTrusted) return
      if (event.defaultPrevented || event.target.closest('a,button,summary,input,textarea,select,[contenteditable]')) return
      document.removeEventListener('click', showAfterInteraction)
      for (const dialog of deferred) {
        if (dialog.closest('[hidden],[data-catalog-page-hidden]') || document.querySelector('dialog[open]')) continue
        const key = 'reuseme:preview:' + location.pathname + '#' + dialog.id
        if (dialog.dataset.previewFrequency === 'session') {
          try {
            if (sessionStorage.getItem(key)) continue
            sessionStorage.setItem(key, 'shown')
          } catch { /* Keep the once-per-page behavior if storage is unavailable. */ }
        }
        dialog.showModal()
        break
      }
    }
    document.addEventListener('click', showAfterInteraction)
  }
  for (const faq of document.querySelectorAll('[data-search-faq]')) {
    const input = faq.querySelector('[data-faq-query]')
    const status = faq.querySelector('[data-faq-status]')
    const empty = faq.querySelector('[data-faq-empty-message]')
    const rows = [...faq.querySelectorAll('.builder-faq, .builder-accordion-row')].filter((row) =>
      row.closest('[data-search-faq]') === faq && !row.hidden)
    input.addEventListener('input', () => {
      const query = input.value.trim().toLowerCase()
      let count = 0
      for (const row of rows) {
        row.querySelectorAll('mark[data-faq-match]').forEach((mark) => mark.replaceWith(mark.textContent))
        row.normalize()
        const matches = !query || row.textContent.toLowerCase().includes(query)
        row.toggleAttribute('data-faq-filter-hidden', !matches)
        if (matches) count++
        if (!query || !matches) continue
        const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT)
        const texts = []
        while (walker.nextNode()) texts.push(walker.currentNode)
        for (const item of texts) {
          const original = item.textContent
          const lower = original.toLowerCase()
          let index = lower.indexOf(query)
          if (index < 0) continue
          const parts = document.createDocumentFragment()
          let cursor = 0
          while (index >= 0) {
            parts.append(original.slice(cursor, index))
            const mark = document.createElement('mark')
            mark.setAttribute('data-faq-match', '')
            mark.textContent = original.slice(index, index + query.length)
            parts.append(mark)
            cursor = index + query.length
            index = lower.indexOf(query, cursor)
          }
          parts.append(original.slice(cursor))
          item.replaceWith(parts)
        }
      }
      empty.hidden = count > 0 || !query
      status.textContent = query ? count ? count + (count === 1 ? ' matching question' : ' matching questions') : faq.dataset.faqEmpty : ''
    })
  }
}
