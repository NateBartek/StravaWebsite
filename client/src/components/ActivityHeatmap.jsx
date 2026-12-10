const LEVEL_COLORS = ['#131d33', '#0c4a6e', '#0369a1', '#0ea5e9', '#7dd3fc'];
const WEEKDAYS = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'];

// Add up the activity level for each weekday and return the busiest one
function busiestWeekday(days) {
  const totals = [0, 0, 0, 0, 0, 0, 0];
  days.forEach((level, index) => {
    totals[index % 7] += level;
  });
  const best = Math.max(...totals);
  if (best === 0) return '–'; // no activity at all, so no busiest day
  return WEEKDAYS[totals.indexOf(best)];
}

// Count the most days in a row with any activity
function longestStreak(days) {
  let best = 0;
  let current = 0;
  days.forEach((level) => {
    current = level > 0 ? current + 1 : 0;
    best = Math.max(best, current);
  });
  return best;
}

function ActivityHeatmap({ days }) {
  const activeDays = days.filter((level) => level > 0).length;

  return (
    <div className="card">
      <div className="card-head">
        <h2>Activity heatmap</h2>
        <span>{activeDays} active days</span>
      </div>

      <div className="heatmap">
        {days.map((level, index) => (
          <div key={index} className="heat-cell" style={{ background: LEVEL_COLORS[level] }} />
        ))}
      </div>

      <div className="heat-stats">
        <div>
          <span className="heat-stat-value">{longestStreak(days)} days</span>
          <span className="heat-stat-label">Longest streak</span>
        </div>
        <div>
          <span className="heat-stat-value">{busiestWeekday(days)}</span>
          <span className="heat-stat-label">Busiest day</span>
        </div>
      </div>

      <div className="card-foot">
        <span>Last {days.length / 7} weeks</span>
        <span className="legend">
          Less
          {LEVEL_COLORS.map((color) => (
            <span key={color} className="legend-cell" style={{ background: color }} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}

export default ActivityHeatmap;