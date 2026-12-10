const TYPE_COLORS = {
  Run: '#fc5200',
  Hike: '#22c55e',
  Walk: '#a3e635',
  Ride: '#38bdf8',
  'Alpine Ski': '#e2e8f0',
  'Backcountry Ski': '#e2e8f0',
  'Nordic Ski': '#e2e8f0',
};

// 3160 seconds -> "52:40", 11560 seconds -> "3:12:40"
function formatDuration(seconds) {
  if (!seconds) return '–';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const mm = String(minutes).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${minutes}:${ss}`;
}

function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function RecentActivities({ activities, selectedId, onSelect }) {
  const recent = activities.slice(0, 8);

  return (
    <section className="card recent">
      <div className="card-head">
        <h2>Recent activities</h2>
        <span>Click one to see it on the map</span>
      </div>

      {recent.length === 0 ? (
        <p className="empty">No activities of this type yet.</p>
      ) : (
        <div className="table-scroll">
          <table className="activity-table">
            <thead>
              <tr>
                <th scope="col">Activity</th>
                <th scope="col">Date</th>
                <th scope="col" className="num">Distance</th>
                <th scope="col" className="num">Elevation</th>
                <th scope="col" className="num">Time</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((activity) => (
                <tr
                  key={activity.id}
                  className={activity.id === selectedId ? 'selected' : undefined}
                  onClick={() => onSelect(activity.id)}
                >
                  <th scope="row">
                    <button type="button" className="row-button" aria-pressed={activity.id === selectedId} onClick={() => onSelect(activity.id)}>
                      <span className="activity-name">
                        <span className="dot" style={{ background: TYPE_COLORS[activity.type] || '#64748b' }} />
                        {activity.name}
                      </span>
                      <span className="activity-type">
                        {activity.type}
                        {activity.hasRoute ? '' : ' · no GPS'}
                      </span>
                    </button>
                  </th>
                  <td>{formatDate(activity.startTime)}</td>
                  <td className="num">{activity.distanceKm > 0 ? `${activity.distanceKm.toFixed(1)} km` : '–'}</td>
                  <td className="num">{activity.elevationGainM != null ? `${Math.round(activity.elevationGainM).toLocaleString()} m` : '–'}</td>
                  <td className="num">{formatDuration(activity.movingTimeSec)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default RecentActivities;