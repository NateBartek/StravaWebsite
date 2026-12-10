const NAV_ITEMS = ['Overview', 'Activities', 'Analytics', 'Assistant'];

function Header({ activePage, onNavigate, activityCount, lastActivity, onImport }) {
  return (
    <header className="header">
      <div className="brand">
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
          <path d="M3 28 L13 10 L19 20 L23 14 L31 28 Z" fill="none" stroke="#FC5200" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
        <span className="brand-name">Strava Activity</span>
        <span className="badge">{activityCount} activities</span>
      </div>

      <nav className="nav" aria-label="Main">
        {NAV_ITEMS.map((item) => (
          <button
            key={item}
            type="button"
            className={item === activePage ? 'nav-link active' : 'nav-link'}
            aria-current={item === activePage ? 'page' : undefined}
            onClick={() => onNavigate(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      <div className="import">
        <div className="import-status">
          Latest activity
          <br />
          <span>{lastActivity}</span>
        </div>
        <button type="button" className="import-button" onClick={onImport}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 15V4" />
            <path d="M7 9l5-5 5 5" />
            <path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
          </svg>
          Import data
        </button>
      </div>
    </header>
  );
}

export default Header;