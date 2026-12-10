import { useEffect, useState } from 'react';
import Header from './components/Header';
import FilterBar from './components/FilterBar';
import StatCards from './components/StatCards';
import TerrainMap from './components/TerrainMap';
import WeeklyChart from './components/WeeklyChart';
import ActivityHeatmap from './components/ActivityHeatmap';
import AssistantCard from './components/AssistantCard';
import RecentActivities from './components/RecentActivities';
import { filterByType, getPeriod, activitiesSince, summarize, weeklyDistance, dailyLevels, formatShortDate } from './data/stats';
import './App.css';

const TYPE_NAMES = {
  all: 'All activities',
  run: 'Runs',
  hike: 'Hikes',
  ride: 'Rides',
  ski: 'Ski days',
};

function App() {
  const [page, setPage] = useState('Overview');
  const [period, setPeriod] = useState('year');
  const [activityType, setActivityType] = useState('all');
  const [activities, setActivities] = useState(null);
  const [error, setError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [loadedRoute, setLoadedRoute] = useState({ id: null, points: null });

  // Load your activities from the server once, when the page opens
  useEffect(() => {
    fetch('/api/activities')
      .then((response) => {
        if (!response.ok) throw new Error('No activities yet. Run "npm run import" in the server folder.');
        return response.json();
      })
      .then((data) => setActivities(data))
      .catch((err) => setError(err.message));
  }, []);

  const filtered = activities ? filterByType(activities, activityType) : [];

  // The activity on the map: the one you clicked, or else the newest one with a GPS route
  const selected = filtered.find((activity) => activity.id === selectedId) || filtered.find((activity) => activity.hasRoute) || null;
  const routeId = selected && selected.hasRoute ? selected.id : null;

  // Load that activity's GPS route whenever a different one is selected
  useEffect(() => {
    if (!routeId) return;
    let cancelled = false;
    fetch(`/api/routes/${routeId}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled) setLoadedRoute({ id: routeId, points: data ? data.points : null });
      });
    return () => {
      cancelled = true; // if you click another activity before this one loads, ignore this result
    };
  }, [routeId]);

  if (!activities) {
    return (
      <div className="app">
        <p className="status-message">{error || 'Loading your activities…'}</p>
      </div>
    );
  }

  const now = new Date();
  const periodInfo = getPeriod(period, now, activities);
  const stats = summarize(activitiesSince(filtered, periodInfo.start));

  const routePoints = routeId && loadedRoute.id === routeId ? loadedRoute.points : null;

  let mapMessage = 'Loading route…';
  if (!selected) mapMessage = 'No activities of this type yet';
  else if (!selected.hasRoute) mapMessage = `${selected.name} has no GPS route`;

  return (
    <div className="app">
      <Header
        activePage={page}
        onNavigate={setPage}
        activityCount={activities.length}
        lastActivity={formatShortDate(activities[0].startTime)}
      />

      {page === 'Overview' ? (
        <main className="overview">
          <FilterBar
            period={period}
            onPeriodChange={setPeriod}
            activityType={activityType}
            onTypeChange={setActivityType}
            range={periodInfo.range}
          />

          <section className="hero">
            <div className="hero-text">
              <p className="eyebrow">
                {periodInfo.label} · {TYPE_NAMES[activityType]}
              </p>
              <h1>Every route, in three dimensions</h1>
              <p className="lede">Tilt, rotate and fly over every route you've recorded.</p>
              <StatCards stats={stats} />
            </div>
            <div className="hero-map">
              <TerrainMap
                routeId={routeId}
                points={routePoints}
                name={selected ? selected.name : ''}
                distance={selected ? selected.distanceKm.toFixed(1) : '0'}
                gain={selected ? Math.round(selected.elevationGainM ?? 0) : 0}
                message={mapMessage}
              />
            </div>
          </section>

          <section className="card-row">
            <WeeklyChart weeks={weeklyDistance(filtered, 12, now)} />
            <ActivityHeatmap days={dailyLevels(filtered, 20, now)} />
            <AssistantCard />
          </section>

          <RecentActivities activities={filtered} selectedId={selected ? selected.id : null} onSelect={setSelectedId} />
        </main>
      ) : (
        <main className="coming-soon">
          <h1>{page}</h1>
          <p>This page comes in a later step.</p>
        </main>
      )}
    </div>
  );
}

export default App;