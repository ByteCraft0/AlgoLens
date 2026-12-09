import { useMemo, useState } from 'react';
import { getLocalDateKey } from '../../services/storageService.js';

function getIntensityClass(count) {
  if (!count || count <= 0) {
    return 'bg-[#1B222C] border-[#262C36] light:bg-slate-100 light:border-slate-200';
  }
  if (count === 1) {
    return 'bg-emerald-500/30 border-emerald-500/40 light:bg-emerald-200 light:border-emerald-300';
  }
  if (count <= 3) {
    return 'bg-emerald-500/55 border-emerald-400/60 light:bg-emerald-400 light:border-emerald-500';
  }
  return 'bg-emerald-400 border-emerald-300 light:bg-emerald-600 light:border-emerald-700';
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Genuine 12-week (84-day) local learning activity contribution heatmap.
 * Renders compact square cells with month labels and accessible day inspection.
 */
export function ActivityHeatmap({ dailyMap = {}, compact = false }) {
  const [selectedDay, setSelectedDay] = useState(null);

  const { weeks, monthLabels, totalSessions, activeDays } = useMemo(() => {
    const today = new Date();
    const days = [];
    let sessions = 0;
    let active = 0;

    for (let offset = 83; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = getLocalDateKey(d);
      const count = Number(dailyMap[key]) || 0;
      if (count > 0) {
        sessions += count;
        active += 1;
      }
      days.push({
        key,
        count,
        month: MONTH_SHORT[d.getMonth()],
        label: d.toLocaleDateString(),
      });
    }

    const grouped = [];
    const labels = [];
    let prevMonth = '';
    for (let i = 0; i < days.length; i += 7) {
      const week = days.slice(i, i + 7);
      grouped.push(week);
      const m = week[0]?.month || '';
      labels.push(m !== prevMonth ? m : '');
      prevMonth = m;
    }

    return { weeks: grouped, monthLabels: labels, totalSessions: sessions, activeDays: active };
  }, [dailyMap]);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8B949E] light:text-slate-600">
        <span>Last 12 weeks</span>
        <span className="font-mono tabular-nums">
          {totalSessions > 0
            ? `${totalSessions} session${totalSessions === 1 ? '' : 's'} • ${activeDays} active day${activeDays === 1 ? '' : 's'}`
            : '0 recorded sessions'}
        </span>
      </div>

      {/* Compact contribution grid (fixed square cells, never stretched across wide pages) */}
      <div className="overflow-x-auto pb-1">
        <div
          className="inline-flex flex-col gap-1"
          role="group"
          aria-label={`Learning activity heatmap showing ${totalSessions} sessions across ${activeDays} active days over the last 12 weeks`}
        >
          {!compact && (
            <div className="flex gap-1.5 pl-6 text-[10px] font-mono text-[#8B949E] light:text-slate-500">
              {monthLabels.map((lbl, idx) => (
                <span key={idx} className="w-3.5 text-left shrink-0">
                  {lbl}
                </span>
              ))}
            </div>
          )}

          <div className="flex items-start gap-1.5">
            {!compact && (
              <div className="grid grid-rows-7 gap-1.5 text-[9px] font-mono text-[#8B949E] light:text-slate-500 pr-1 select-none">
                <span className="h-3.5 leading-3.5">M</span>
                <span className="h-3.5" />
                <span className="h-3.5 leading-3.5">W</span>
                <span className="h-3.5" />
                <span className="h-3.5 leading-3.5">F</span>
                <span className="h-3.5" />
                <span className="h-3.5" />
              </div>
            )}

            <div className={`flex items-center ${compact ? 'gap-1' : 'gap-1.5'}`}>
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className={`grid grid-rows-7 ${compact ? 'gap-1' : 'gap-1.5'}`}>
                  {week.map((day) => (
                    <button
                      key={day.key}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      onFocus={() => setSelectedDay(day)}
                      title={`${day.label}: ${day.count} session${day.count === 1 ? '' : 's'}`}
                      aria-label={`${day.label}: ${day.count} session${day.count === 1 ? '' : 's'}`}
                      className={`${compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} rounded-[3px] border transition-colors ${getIntensityClass(day.count)}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#8B949E] light:text-slate-600">
        {selectedDay ? (
          <span className="font-mono tabular-nums text-[#E6EDF3] light:text-slate-800">
            {selectedDay.label}: {selectedDay.count} session{selectedDay.count === 1 ? '' : 's'}
          </span>
        ) : totalSessions === 0 ? (
          <span className="leading-snug">
            Activity builds locally as you explore algorithm studios and run visualizers.
          </span>
        ) : (
          <span>Select a cell to inspect day count</span>
        )}

        <div className="flex items-center gap-1 ml-auto">
          <span>Less</span>
          {[0, 1, 2, 4].map((lvl) => (
            <span
              key={lvl}
              className={`inline-block w-2.5 h-2.5 rounded-[2px] border ${getIntensityClass(lvl)}`}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
