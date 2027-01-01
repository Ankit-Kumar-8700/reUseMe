import { escapeHtml as h } from '../../exports/markup'
import type { BuilderComponentProps } from './components'

export const scheduleDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const
const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })
const time = (value: string) => value
  ? `<time datetime="${h(value)}">${h(timeFormat.format(new Date('2000-01-01T' + value + ':00Z')))}</time>` : ''

export function scheduleElement({ node, value, marker, heading }: BuilderComponentProps) {
  if (node.kind !== 'INFO19') return
  const title = value.title?.trim() || 'Weekly schedule'
  const tracks = [...new Set(value.schedule?.map((entry) => entry.track?.trim()).filter((entry): entry is string => !!entry) ?? [])]
  const days = scheduleDays.map((label, index) => ({
    label, day: (index + 1) % 7, id: node.id + '-day-' + index,
  }))
  return `<section class="builder-schedule"${marker} data-element-container="false" data-week-schedule
    data-schedule-today="${value.scheduleToday !== false}" data-schedule-zone="${h(value.hoursTimeZone?.trim() ?? '')}"
    data-schedule-phone="${value.schedulePhoneStyle ?? 'tabs'}" data-schedule-track-style="${value.scheduleTrackStyle ?? 'select'}" data-schedule-next="${!!value.scheduleNext}"
    style="--schedule-transition:${value.transitionMs ?? 320}ms">
    <h${heading}>${h(title)}</h${heading}>
    ${value.text?.trim() ? `<p>${h(value.text)}</p>` : ''}
    ${tracks.length ? `<label data-schedule-track-filter hidden>Filter by track or stage <select><option value="">All tracks</option>${tracks.map((track) => `<option value="${h(track)}">${h(track)}</option>`).join('')}</select></label>` : ''}
    <div class="builder-schedule-days" role="tablist" aria-label="${h(title)} days" hidden>
      ${days.map(({ label, day, id }) => `<button type="button" role="tab" id="${id}-tab" aria-controls="${id}" aria-selected="false" tabindex="-1" data-schedule-day="${day}">${label}<span class="builder-schedule-current" hidden>Today</span></button>`).join('')}
    </div>
    ${days.map(({ label, day, id }) => {
      const entries = (value.schedule ?? []).filter((entry) => entry.day === day && entry.title.trim())
        .sort((left, right) => (left.start || '99:00').localeCompare(right.start || '99:00'))
      return `<section id="${id}" class="builder-schedule-panel" data-schedule-panel="${day}">
        <h3>${label}</h3>
        ${entries.length ? `<ul class="builder-schedule-slots">${entries.map((entry) => {
          const clash = value.scheduleClashes && entry.start && entry.end > entry.start && entries.some((other) => other !== entry &&
            other.start && other.end > other.start && entry.start < other.end && other.start < entry.end)
          return `<li data-schedule-slot data-slot-start="${entry.start}" data-slot-track="${h(entry.track?.trim() ?? '')}"${entry.color ? ` data-session-color style="--session-color:${entry.color}"` : ''}>
          <div class="builder-schedule-time">${time(entry.start)}${entry.start && entry.end ? ' – ' : ''}${time(entry.end) || (entry.start ? '' : 'Time to be confirmed')}</div>
          <div><strong>${h(entry.title)}</strong>${entry.location.trim() ? `<p>${h(entry.location)}</p>` : ''}
            ${[entry.track, entry.host, entry.level].some(Boolean) ? `<p>${[entry.track, entry.host, entry.level].filter(Boolean).map((label) => h(label!)).join(' · ')}</p>` : ''}
            ${clash ? '<p class="builder-schedule-clash">Overlaps with another session</p>' : ''}
            ${entry.note.trim() ? `<p>${h(entry.note)}</p>` : ''}</div>
        </li>` }).join('')}</ul><p data-schedule-filter-empty hidden>No sessions for this track.</p>` : `<p>${h(value.emptyMessage?.trim() || 'Nothing scheduled for this day.')}</p>`}
      </section>`
    }).join('')}
  </section>`
}
