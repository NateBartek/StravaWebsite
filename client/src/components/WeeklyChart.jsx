function WeeklyChart({ weeks }) {
  const max = Math.max(...weeks, 1); // the 1 avoids dividing by zero when every week is empty
  const thisWeek = weeks[weeks.length - 1];

  return (
    <div className="card">
      <div className="card-head">
        <h2>Weekly distance</h2>
        <span>km · {weeks.length} weeks</span>
      </div>

      <div className="bars">
        {weeks.map((km, index) => (
          <div key={index} className="bar" style={{ height: `${(km / max) * 100}%` }} title={`${km} km`} />
        ))}
      </div>

      <div className="card-foot">
        <span>{weeks.length} weeks ago</span>
        <span>This week · {thisWeek} km</span>
      </div>
    </div>
  );
}

export default WeeklyChart;