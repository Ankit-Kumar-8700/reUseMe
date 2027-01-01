function startWeekSchedules(root) {
  const boards = [...root.querySelectorAll('[data-week-schedule]')].map((board) => {
    const list = board.querySelector('[role=tablist]')
    const tabs = [...list.querySelectorAll('[role=tab]')]
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')))
    const phone = matchMedia('(width < 640px)')
    const mode = () => phone.matches ? board.dataset.schedulePhone || 'tabs' : 'tabs'
    const filter = board.querySelector('[data-schedule-track-filter]')
    const disclosures = board.dataset.schedulePhone === 'accordion' ? panels.map((panel, index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'builder-schedule-disclosure'
      button.id = `${panel.id}-disclosure`
      button.textContent = tabs[index].firstChild.textContent
      button.setAttribute('aria-controls', panel.id)
      button.addEventListener('click', () => { followsToday = false; select(selected === index ? -1 : index) })
      panel.before(button)
      return button
    }) : []
    const emphasize = board.dataset.scheduleToday === 'true'
    let followsToday = emphasize
    let selected

    function select(index, focus = false) {
      selected = index
      list.hidden = mode() !== 'tabs'
      tabs.forEach((tab, position) => {
        const active = index === position
        const accordion = mode() === 'accordion'
        tab.tabIndex = active ? 0 : -1
        tab.setAttribute('aria-selected', String(active))
        panels[position].hidden = mode() !== 'timeline' && !active
        panels[position].setAttribute('role', mode() === 'tabs' ? 'tabpanel' : 'region')
        panels[position].setAttribute('aria-labelledby', accordion ? disclosures[position].id : tab.id)
        if (disclosures[position]) {
          disclosures[position].hidden = !accordion
          disclosures[position].setAttribute('aria-expanded', String(active))
        }
      })
      if (focus) tabs[index].focus()
    }
    function updateTracks() {
      const track = filter?.querySelector('select').value || ''
      for (const panel of panels) {
        const slots = [...panel.querySelectorAll('[data-schedule-slot]')]
        slots.forEach((slot) => { slot.hidden = !!track && slot.dataset.slotTrack !== track })
        const empty = panel.querySelector('[data-schedule-filter-empty]')
        if (empty) empty.hidden = slots.some((slot) => !slot.hidden)
      }
    }
    function markNext(now, day) {
      if (board.dataset.scheduleNext !== 'true') return
      let current = now.getHours() * 60 + now.getMinutes()
      try {
        const local = new Intl.DateTimeFormat('en', { timeZone: board.dataset.scheduleZone || undefined, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' })
          .formatToParts(now)
        current = Number(local.find(({ type }) => type === 'hour').value) * 60 + Number(local.find(({ type }) => type === 'minute').value)
      } catch { /* Invalid zones use the visitor's clock. */ }
      const ranked = [...board.querySelectorAll('[data-schedule-slot]')].map((slot) => {
        const start = slot.dataset.slotStart
        if (!start || slot.hidden) return [slot, Infinity]
        const [hours, minutes] = start.split(':').map(Number)
        let offset = ((Number(slot.closest('[data-schedule-panel]').dataset.schedulePanel) - day + 7) % 7) * 1440 + hours * 60 + minutes - current
        if (offset < 0) offset += 10080
        return [slot, offset]
      }).sort((left, right) => left[1] - right[1])
      ranked.forEach(([slot, offset], index) => {
        const badge = slot.querySelector('[data-next-session]')
        if (index === 0 && Number.isFinite(offset)) {
          if (!badge) {
            const label = document.createElement('span')
            label.dataset.nextSession = ''
            label.textContent = 'Next session'
            slot.append(label)
          }
        } else badge?.remove()
      })
    }
    function syncToday() {
      const now = new Date()
      const day = new Date(venueDate(now, board.dataset.scheduleZone) + 'T00:00:00Z').getUTCDay()
      const index = tabs.findIndex((tab) => Number(tab.dataset.scheduleDay) === day)
      if (index < 0) return
      if (emphasize) tabs.forEach((tab, position) => {
        if (position === index) tab.setAttribute('aria-current', 'date')
        else tab.removeAttribute('aria-current')
        tab.querySelector('.builder-schedule-current').hidden = position !== index
      })
      if (followsToday || selected === undefined) select(followsToday ? index : 0)
      markNext(now, day)
    }

    tabs.forEach((tab, index) => {
      panels[index].setAttribute('role', 'tabpanel')
      panels[index].setAttribute('aria-labelledby', tab.id)
      panels[index].tabIndex = 0
      tab.addEventListener('click', () => { followsToday = false; select(index) })
      tab.addEventListener('keydown', (event) => {
        const keys = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 }
        if (!Object.hasOwn(keys, event.key)) return
        event.preventDefault()
        followsToday = false
        select(keys[event.key], true)
      })
    })
    syncToday()
    phone.addEventListener('change', () => select(mode() === 'tabs' && selected < 0 ? 0 : selected))
    if (filter) {
      const track = filter.querySelector('select')
      function changeTrack() { updateTracks(); syncToday() }
      if (board.dataset.scheduleTrackStyle === 'buttons') {
        const group = document.createElement('div')
        group.className = 'builder-schedule-track-buttons'
        group.setAttribute('role', 'group')
        group.setAttribute('aria-label', 'Filter by track or stage')
        const buttons = [...track.options].map((option) => {
          const button = document.createElement('button')
          button.type = 'button'
          button.textContent = option.text
          button.setAttribute('aria-pressed', String(option.selected))
          button.addEventListener('click', () => {
            track.value = option.value
            for (const item of buttons) item.setAttribute('aria-pressed', String(item === button))
            changeTrack()
          })
          return button
        })
        group.append(...buttons)
        filter.after(group)
      } else {
        filter.hidden = false
        track.addEventListener('change', changeTrack)
      }
    }
    let touch
    board.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch' || !phone.matches || mode() !== 'tabs' ||
        !event.target.closest('[data-schedule-panel]') || event.target.closest('a,button,select,input')) return
      touch = { id: event.pointerId, x: event.clientX, y: event.clientY }
    })
    board.addEventListener('pointerup', (event) => {
      if (touch?.id !== event.pointerId) return
      const x = event.clientX - touch.x
      const y = event.clientY - touch.y
      touch = undefined
      if (Math.abs(x) <= Math.max(50, Math.abs(y) * 1.4)) return
      followsToday = false
      select((selected + (x < 0 ? 1 : -1) + tabs.length) % tabs.length)
    })
    board.addEventListener('pointercancel', () => { touch = undefined })
    board.addEventListener('reuseme:calendar-date', (event) => {
      const day = new Date(event.detail + 'T00:00:00Z').getUTCDay()
      const index = tabs.findIndex((tab) => Number(tab.dataset.scheduleDay) === day)
      if (index >= 0) { followsToday = false; select(index) }
    })
    return syncToday
  })
  if (!boards.length) return
  const refresh = () => { if (!document.hidden) boards.forEach((sync) => sync()) }
  document.addEventListener('visibilitychange', refresh)
  setInterval(refresh, 60000)
}
