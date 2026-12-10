function StatCards({ stats }) {
  const cards = [
    { label: 'Distance', value: stats.distance.toLocaleString(), unit: 'km' },
    { label: 'Elevation gain', value: stats.elevation.toLocaleString(), unit: 'm' },
    { label: 'Moving time', value: stats.time.toLocaleString(), unit: 'h' },
    { label: 'Activities', value: stats.count.toLocaleString() },
  ];

  return (
    <div className="stat-grid">
      {cards.map((card, index) => (
        <div key={card.label} className={index % 2 === 0 ? 'stat-card tilt-right' : 'stat-card tilt-left'}>
          <div className="stat-label">{card.label}</div>
          <div className="stat-value">
            {card.value}
            {card.unit && <span className="stat-unit"> {card.unit}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

export default StatCards;