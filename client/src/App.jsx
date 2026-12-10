import { useEffect, useState } from 'react';
import Header from './components/Header';
import FilterBar from './components/FilterBar';
import StatCards from './components/StatCards';
import TerrainMap from './components/TerrainMap';
import WeeklyChart from './components/WeeklyChart';
import ActivityHeatmap from './components/ActivityHeatmap';
import AssistantCard from './components/AssistantCard';
import RecentActivities from './components/RecentActivities';
import ImportDialog from './components/ImportDialog';
import { filterByType, getPeriod, activitiesSince, summarize, weeklyDistance, dailyLevels, formatShortDate } from './data/stats';
import './App.css';

// Ask the server for your activities. An empty list means nothing has been imported yet.
async function fetchActivities() {
  const serverDown = 'Can\'t reach the server. Start it with "npm run dev" in the server folder.';
  let response;
  try {
    response = await fetch('/api/activities');
  } catch {
    throw new Error(serverDown);
  }
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(serverDown);
  return response.json();
}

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
  const [importOpen, setImportOpen] = useState(false);

  // Load your activities from the server once, when the page opens
  useEffect(() => {
    fetchActivities()
      .then((data) => setActivities(data))
      .catch((err) => setError(err.message));
  }, []);

  // After an import, load the new activities and start again from the newest route
  function handleImported() {
    fetchActivities().then((data) => {
      setActivities(data);
      setSelectedId(null);
      setLoadedRoute({ id: null, points: null });
    });
  }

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

  // Decide what the page shows: loading, a welcome screen, or the dashboard
  let content;
  if (!activities) {
    content = <p className="status-message">{error || 'Loading your activities…'}</p>;
  } else if (activities.length === 0) {
    content = (
      <div className="welcome">
        <h1>Welcome to your activity dashboard</h1>
        <p>Import your Strava export to see your stats, routes and trends.</p>
        <button type="button" className="import-button" onClick={() => setImportOpen(true)}>
          Import data
        </button>
      </div>
    );
  } else {
    content = renderDashboard();
  }

  function renderDashboard() {
    const now = new Date();
    const periodInfo = getPeriod(period, now, activities);
    const stats = summarize(activitiesSince(filtered, periodInfo.start));
    const routePoints = routeId && loadedRoute.id === routeId ? loadedRoute.points : null;

    let mapMessage = 'Loading route…';
    if (!selected) mapMessage = 'No activities of this type yet';
    else if (!selected.hasRoute) mapMessage = `${selected.name} has no GPS route`;

    return (
      <>
        <Header
          activePage={page}
          onNavigate={setPage}
          activityCount={activities.length}
          lastActivity={formatShortDate(activities[0].startTime)}
          onImport={() => setImportOpen(true)}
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
      </>
    );
  }

  // The import dialog always stays in the same place on the page, so it keeps showing
  // its "done" message even when the page behind it switches from welcome to dashboard
  return (
    <div className="app">
      {content}
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} onImported={handleImported} />
    </div>
  );
}

export default App;