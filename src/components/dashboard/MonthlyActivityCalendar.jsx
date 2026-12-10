import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { getLocalDateKey } from '../../services/storageService.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getIntensityClass(count, isToday) {
  const ring = isToday ? 'ring-1 ring-cyan-400 light:ring-cyan-600' : '';
  if (!count || count <= 0) {
    return `bg-[#0D1117] light:bg-slate-50 text-[#8B949E] light:text-slate-600 border-[#30363D]/70 light:border-slate-200 ${ring}`;
  }
  if (count <= 2) {
    return `bg-emerald-500/20 light:bg-emerald-100 text-emerald-200 light:text-emerald-900 border-emerald-500/35 light:border-emerald-300 ${ring}`;
  }
  if (count <= 5) {
    return `bg-emerald-500/40 light:bg-emerald-300 text-emerald-100 light:text-emerald-950 border-emerald-400/50 light:border-emerald-400 ${ring}`;
  }
  return `bg-emerald-500/65 light:bg-emerald-500 text-white border-emerald-400 light:border-emerald-600 font-semibold ${ring}`;
}

/**
 * Compact monthly learning activity calendar backed by account-scoped dailyActivityMap.
 */
export function MonthlyActivityCalendar({ dailyMap = {}, now = null }) {
  const today = useMemo(() => (now instanceof Date ? now : new Date()), [now]);
  const todayKey = useMemo(() => getLocalDateKey(today), [today]);

  const [viewDate, setViewDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const { leadingBlanks, days } = useMemo(() => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const list = [];
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateObj = new Date(year, month, day);
      const dateKey = getLocalDateKey(dateObj);
      list.push({
        day,
        dateKey,
        count: Number(dailyMap?.[dateKey]) || 0,
        isToday: dateKey === todayKey,
      });
    }
    return {
      leadingBlanks: Array.from({ length: firstWeekday }, (_, idx) => idx),
      days: list,
    };
  }, [year, month, dailyMap, todayKey]);

  const selectedCount = Number(dailyMap?.[selectedKey]) || 0;

  return (
    <section
      aria-label="Monthly learning activity calendar"
      data-testid="monthly-activity-calendar"
      className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-4 flex flex-col justify-between gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#E6EDF3] light:text-slate-900">
          <Calendar className="w-4 h-4 text-emerald-400 light:text-emerald-700" />
          <span>{MONTH_NAMES[month]} {year}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewDate(new Date(year, month - 1, 1))}
            aria-label="Previous month"
            className="p-1 rounded-md border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewDate(new Date(year, month + 1, 1))}
            aria-label="Next month"
            className="p-1 rounded-md border border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div>
        <div className="grid grid-cols-7 gap-1 mb-1 text-center text-[10px] font-mono text-[#8B949E] light:text-slate-500">
          {WEEKDAYS.map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {leadingBlanks.map((blank) => (
            <div key={`blank-${blank}`} aria-hidden="true" className="h-7" />
          ))}

          {days.map((item) => {
            const isSelected = selectedKey === item.dateKey;
            return (
              <button
                key={item.dateKey}
                type="button"
                onClick={() => setSelectedKey(item.dateKey)}
                aria-label={`${item.dateKey}: ${item.count} learning session${item.count === 1 ? '' : 's'}`}
                aria-pressed={isSelected}
                className={`h-7 rounded-md border text-[11px] font-mono tabular-nums transition-colors ${getIntensityClass(
                  item.count,
                  item.isToday
                )} ${isSelected ? 'outline outline-2 outline-cyan-400/80 light:outline-cyan-600' : ''}`}
              >
                {item.day}
              </button>
            );
          })}
        </div>
      </div>

      <div
        data-testid="calendar-selected-summary"
        className="pt-2 border-t border-[#30363D] light:border-slate-200 flex items-center justify-between text-[11px] font-mono text-[#8B949E] light:text-slate-600"
      >
        <span>Selected: <strong className="text-[#E6EDF3] light:text-slate-900">{selectedKey}</strong></span>
        <span>
          {selectedCount === 0
            ? 'No recorded activity'
            : `${selectedCount} session${selectedCount === 1 ? '' : 's'}`}
        </span>
      </div>
    </section>
  );
}
