// Turns GPS points ([latitude, longitude, elevation]) into drawing positions for the 3D map.

// Fit the route inside a width x height box, keeping its real shape
export function projectRoute(points, width = 540, height = 360, padding = 40) {
  const lats = points.map((point) => point[0]);
  const middleLat = (Math.min(...lats) + Math.max(...lats)) / 2;

  // Away from the equator, a degree of longitude is shorter than a degree of latitude,
  // so we squeeze longitude by cos(latitude). Latitude is flipped because screen y grows downward.
  const squeeze = Math.cos((middleLat * Math.PI) / 180);
  const raw = points.map(([lat, lon]) => [lon * squeeze, -lat]);

  const xs = raw.map((point) => point[0]);
  const ys = raw.map((point) => point[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const routeWidth = Math.max(...xs) - minX || 1;
  const routeHeight = Math.max(...ys) - minY || 1;

  // One scale for both directions, so the route isn't stretched, then centre it in the box
  const scale = Math.min((width - 2 * padding) / routeWidth, (height - 2 * padding) / routeHeight);
  const offsetX = (width - routeWidth * scale) / 2;
  const offsetY = (height - routeHeight * scale) / 2;

  return raw.map(([x, y]) => [
    Math.round(((x - minX) * scale + offsetX) * 10) / 10,
    Math.round(((y - minY) * scale + offsetY) * 10) / 10,
  ]);
}

// Elevations in metres. Gaps (null) are filled with the last known value.
export function cleanElevations(points) {
  let last = points.find((point) => point[2] !== null)?.[2] ?? 0;
  return points.map((point) => {
    if (point[2] !== null) last = point[2];
    return Math.round(last);
  });
}