import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { cleanElevations } from '../data/geo';

// Free map tiles that need no account or key:
// satellite photos from Esri, and elevation ("terrain") tiles from AWS Open Data
const SATELLITE_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const TERRAIN_TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';

const VIEW_3D = { pitch: 60, bearing: -20 };
const VIEW_FLAT = { pitch: 0, bearing: 0 };
const EMPTY = { type: 'FeatureCollection', features: [] };

// Scale the elevations to fit a 400 x 60 box for the profile chart
function profileLine(elevations) {
  const min = Math.min(...elevations);
  const range = Math.max(...elevations) - min || 1;
  return elevations
    .map((elevation, i) => `${Math.round((i / (elevations.length - 1)) * 400)},${Math.round(56 - ((elevation - min) / range) * 48)}`)
    .join(' ');
}

function TerrainMap({ routeId, points, name, distance, gain, message }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);
  const [is3D, setIs3D] = useState(true);

  // 1. Create the map once, when this component first appears
  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          satellite: {
            type: 'raster',
            tiles: [SATELLITE_TILES],
            tileSize: 256,
            maxzoom: 19,
            attribution: 'Imagery © Esri, Maxar, Earthstar Geographics',
          },
          terrain: {
            type: 'raster-dem',
            tiles: [TERRAIN_TILES],
            encoding: 'terrarium',
            tileSize: 256,
            maxzoom: 15,
            attribution: '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noreferrer">Terrain: Mapzen, AWS Open Data</a>',
          },
          route: { type: 'geojson', data: EMPTY },
          markers: { type: 'geojson', data: EMPTY },
        },
        layers: [
          { id: 'satellite', type: 'raster', source: 'satellite' },
          {
            id: 'route-glow',
            type: 'line',
            source: 'route',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': '#fc5200', 'line-width': 12, 'line-opacity': 0.35, 'line-blur': 4 },
          },
          {
            id: 'route-line',
            type: 'line',
            source: 'route',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': '#ff7a33', 'line-width': 4 },
          },
          {
            id: 'markers',
            type: 'circle',
            source: 'markers',
            paint: {
              'circle-radius': 7,
              'circle-color': ['get', 'color'], // each marker has its own colour
              'circle-stroke-color': '#0f1b33',
              'circle-stroke-width': 3,
            },
          },
        ],
        terrain: { source: 'terrain', exaggeration: 1.4 }, // 1.4 makes mountains a bit taller than real
      },
      center: [-100, 50],
      zoom: 2,
      ...VIEW_3D,
      maxPitch: 85,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.on('load', () => setMapReady(true));
    mapRef.current = map;

    return () => {
      map.remove(); // clean up when the component disappears
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // 2. Draw the selected route and fly to it whenever a different route is loaded
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    if (!points || points.length < 2) {
      map.getSource('route').setData(EMPTY);
      map.getSource('markers').setData(EMPTY);
      return;
    }

    // GeoJSON wants [longitude, latitude], the opposite order of our points
    const coordinates = points.map(([lat, lon]) => [lon, lat]);
    const elevations = cleanElevations(points);
    const summitIndex = elevations.indexOf(Math.max(...elevations));

    map.getSource('route').setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates },
    });
    map.getSource('markers').setData({
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { color: '#22c55e' }, geometry: { type: 'Point', coordinates: coordinates[0] } },
        { type: 'Feature', properties: { color: '#f8fafc' }, geometry: { type: 'Point', coordinates: coordinates[summitIndex] } },
      ],
    });

    // Zoom so the whole route fits, leaving room for the buttons and the elevation profile
    const bounds = new maplibregl.LngLatBounds(coordinates[0], coordinates[0]);
    coordinates.forEach((coordinate) => bounds.extend(coordinate));
    map.fitBounds(bounds, { padding: { top: 90, bottom: 130, left: 60, right: 60 }, bearing: map.getBearing(), duration: 1500 });
  }, [mapReady, routeId, points]);

  function changeView(threeD) {
    setIs3D(threeD);
    mapRef.current?.easeTo({ ...(threeD ? VIEW_3D : VIEW_FLAT), duration: 800 });
  }

  const elevations = points && points.length > 1 ? cleanElevations(points) : null;
  const line = elevations ? profileLine(elevations) : '';

  return (
    <div className="terrain-map">
      <div ref={containerRef} className="terrain-canvas" />

      <div className="map3d-toggle">
        <button type="button" className={is3D ? 'map-btn active' : 'map-btn'} aria-pressed={is3D} onClick={() => changeView(true)}>
          3D
        </button>
        <button type="button" className={is3D ? 'map-btn' : 'map-btn active'} aria-pressed={!is3D} onClick={() => changeView(false)}>
          Flat
        </button>
        <span className="map3d-hint">Right-drag to tilt and turn</span>
      </div>

      {elevations ? (
        <div className="map3d-profile">
          <div className="map3d-profile-head">
            <span>Elevation profile · {name}</span>
            <span>
              {distance} km · +{gain.toLocaleString()} m · high {Math.max(...elevations).toLocaleString()} m
            </span>
          </div>
          <svg viewBox="0 0 400 60" preserveAspectRatio="none" width="100%" height="56" aria-hidden="true">
            <polygon points={`0,60 ${line} 400,60`} fill="rgba(252, 82, 0, 0.25)" />
            <polyline points={line} fill="none" stroke="#ff7a33" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      ) : (
        <div className="terrain-message">{message}</div>
      )}
    </div>
  );
}

export default TerrainMap;