const PERIODS = [
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'all', label: 'All time' },
];

const TYPES = [
  { id: 'all', label: 'All' },
  { id: 'run', label: 'Run', color: '#FC5200' },
  { id: 'hike', label: 'Hike', color: '#22C55E' },
  { id: 'ride', label: 'Ride', color: '#38BDF8' },
  { id: 'ski', label: 'Ski', color: '#E2E8F0' },
];

function FilterBar({ period, onPeriodChange, activityType, onTypeChange, range }) {
  return (
    <div className="filter-bar">
      <div className="period-group" role="group" aria-label="Time period">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={p.id === period ? 'period active' : 'period'}
            aria-pressed={p.id === period}
            onClick={() => onPeriodChange(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="type-group" role="group" aria-label="Activity type">
        {TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            className={t.id === activityType ? 'type-chip active' : 'type-chip'}
            aria-pressed={t.id === activityType}
            onClick={() => onTypeChange(t.id)}
          >
            {t.color && <span className="dot" style={{ background: t.color }} />}
            {t.label}
          </button>
        ))}
      </div>

      <span className="range">{range}</span>
    </div>
  );
}

export default FilterBar;