import { useState } from 'react';
import Header from './components/Header';
import FilterBar from './components/FilterBar';
import StatCards from './components/StatCards';
import RouteMap3D from './components/RouteMap3D';
import WeeklyChart from './components/WeeklyChart';
import ActivityHeatmap from './components/ActivityHeatmap';
import AssistantCard from './components/AssistantCard';
import { statsByPeriod, sampleRoute, weeklyDistance, dailyActivity } from './data/sampleData';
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

  const stats = statsByPeriod[period];

  return (
    <div className="app">
      <Header activePage={page} onNavigate={setPage} />

      {page === 'Overview' ? (
        <main className="overview">
          <FilterBar
            period={period}
            onPeriodChange={setPeriod}
            activityType={activityType}
            onTypeChange={setActivityType}
            range={stats.range}
          />

          <section className="hero">
            <div className="hero-text">
              <p className="eyebrow">
                {stats.label} · {TYPE_NAMES[activityType]}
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
            <WeeklyChart weeks={weeklyDistance} />
            <ActivityHeatmap days={dailyActivity} />
            <AssistantCard />
          </section>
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