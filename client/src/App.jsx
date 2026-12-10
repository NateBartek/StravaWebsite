import { useEffect, useState } from 'react';
import Header from './components/Header';
import FilterBar from './components/FilterBar';
import StatCards from './components/StatCards';
import RouteMap3D from './components/RouteMap3D';
import WeeklyChart from './components/WeeklyChart';
import ActivityHeatmap from './components/ActivityHeatmap';
import AssistantCard from './components/AssistantCard';
import RecentActivities from './components/RecentActivities';
import { sampleRoute } from './data/sampleData';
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

  if (!activities) {
    return (
      <div className="app">
        <p className="status-message">{error || 'Loading your activities…'}</p>
      </div>
    );
  }

  const now = new Date();
  const filtered = filterByType(activities, activityType);
  const periodInfo = getPeriod(period, now, activities);
  const stats = summarize(activitiesSince(filtered, periodInfo.start));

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
              <RouteMap3D route={sampleRoute} />
            </div>
          </section>

          <section className="card-row">
            <WeeklyChart weeks={weeklyDistance(filtered, 12, now)} />
            <ActivityHeatmap days={dailyLevels(filtered, 20, now)} />
            <AssistantCard />
          </section>

          <RecentActivities activities={filtered} />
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