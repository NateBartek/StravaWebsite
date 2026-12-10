import { useRef, useState } from 'react';

const TILTED = { x: 58, z: -30 };
const FLAT = { x: 0, z: 0 };

// Turn [[x, y], [x, y], ...] into "x,y x,y ..." for an SVG polyline
function toPoints(coords) {
  return coords.map(([x, y]) => `${x},${y}`).join(' ');
}

// Add up every climb between neighbouring points
function elevationGain(elevations) {
  let gain = 0;
  for (let i = 1; i < elevations.length; i++) {
    const climb = elevations[i] - elevations[i - 1];
    if (climb > 0) gain += climb;
  }
  return gain;
}

// Scale the elevations to fit a 400 x 60 box for the profile chart
function profileCoords(elevations) {
  const min = Math.min(...elevations);
  const max = Math.max(...elevations);
  return elevations.map((elevation, i) => {
    const x = (i / (elevations.length - 1)) * 400;
    const y = 56 - ((elevation - min) / (max - min)) * 48;
    return [Math.round(x), Math.round(y)];
  });
}

function RouteMap3D({ route }) {
  const [view, setView] = useState(TILTED);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef(null);

  const is3D = view.x > 0;
  const highPoint = Math.max(...route.elevations);
  const summit = route.points[route.elevations.indexOf(highPoint)];
  const start = route.points[0];
  const routeLine = toPoints(route.points);
  const profileLine = toPoints(profileCoords(route.elevations));

  function handlePointerDown(event) {
    if (event.target.closest('button')) return; // let the buttons work normally
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { mouseX: event.clientX, mouseY: event.clientY, view: view };
    setDragging(true);
  }

  function handlePointerMove(event) {
    if (!dragStart.current) return;
    const dx = event.clientX - dragStart.current.mouseX;
    const dy = event.clientY - dragStart.current.mouseY;
    const startView = dragStart.current.view;
    setView({
      x: Math.min(75, Math.max(0, startView.x - dy * 0.25)), // up/down tilts, between 0 and 75 degrees
      z: startView.z + dx * 0.3, // left/right spins
    });
  }

  function handlePointerUp() {
    dragStart.current = null;
    setDragging(false);
  }

  return (
    <div
      className="map3d"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div
        className={dragging ? 'map3d-plane dragging' : 'map3d-plane'}
        style={{ transform: `translate(-50%, -50%) rotateX(${view.x}deg) rotateZ(${view.z}deg)` }}
      >
        <svg viewBox="0 0 540 360" width="100%" height="100%" role="img" aria-label={`${route.name} drawn on a terrain map`}>
          <g fill="none" stroke="rgba(56, 189, 248, 0.28)" strokeWidth="1.2">
            <ellipse cx="340" cy="150" rx="40" ry="26" />
            <ellipse cx="330" cy="156" rx="82" ry="55" />
            <ellipse cx="318" cy="162" rx="128" ry="86" />
            <ellipse cx="302" cy="170" rx="180" ry="120" />
            <ellipse cx="285" cy="178" rx="238" ry="158" />
            <ellipse cx="110" cy="285" rx="52" ry="30" />
            <ellipse cx="110" cy="285" rx="26" ry="15" />
          </g>
          <polyline points={routeLine} fill="none" stroke="rgba(252, 82, 0, 0.35)" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" />
          <polyline points={routeLine} fill="none" stroke="#ff7a33" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={start[0]} cy={start[1]} r="9" fill="#22c55e" stroke="#0f1b33" strokeWidth="3" />
          <circle cx={summit[0]} cy={summit[1]} r="9" fill="#f8fafc" stroke="#fc5200" strokeWidth="3" />
        </svg>
      </div>

      <div className="map3d-toggle">
        <button type="button" className={is3D ? 'map-btn active' : 'map-btn'} aria-pressed={is3D} onClick={() => setView(TILTED)}>
          3D
        </button>
        <button type="button" className={is3D ? 'map-btn' : 'map-btn active'} aria-pressed={!is3D} onClick={() => setView(FLAT)}>
          Flat
        </button>
        <span className="map3d-hint">Drag to rotate</span>
      </div>

      <div className="map3d-label">
        <div className="map3d-label-title">High point</div>
        <div className="map3d-label-value">{highPoint.toLocaleString()} m</div>
      </div>

      <div className="map3d-profile">
        <div className="map3d-profile-head">
          <span>Elevation profile · {route.name}</span>
          <span>
            {route.distance} km · +{elevationGain(route.elevations)} m
          </span>
        </div>
        <svg viewBox="0 0 400 60" preserveAspectRatio="none" width="100%" height="56" aria-hidden="true">
          <polygon points={`0,60 ${profileLine} 400,60`} fill="rgba(252, 82, 0, 0.25)" />
          <polyline points={profileLine} fill="none" stroke="#ff7a33" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    </div>
  );
}

export default RouteMap3D;