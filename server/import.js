// Reads your Strava export and saves clean copies for the app:
//   data/activities.json  - one entry per activity
//   data/routes/<id>.json - the GPS route of each activity that has one
// Usage: npm run import -- "C:\path\to\your\strava\export"
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { parseCsv } from './csv.js';
import { readFit, readGpx, simplify } from './gps.js';

const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

// Strava writes dates like "Dec 9, 2026, 7:07:15 PM" in UTC time.
// This turns them into a standard ISO date string, e.g. "2026-12-09T19:07:15.000Z".
function parseStravaDate(text) {
  const match = text.match(/^(\w{3}) (\d{1,2}), (\d{4}), (\d{1,2}):(\d{2}):(\d{2}) (AM|PM)$/);
  if (!match) return null;
  const [, month, day, year, hour, minute, second, ampm] = match;
  let hours = Number(hour) % 12;
  if (ampm === 'PM') hours += 12;
  return new Date(Date.UTC(Number(year), MONTHS[month], Number(day), hours, Number(minute), Number(second))).toISOString();
}

// Turn a text value into a number, or null if it's empty
function toNumber(text) {
  if (text === undefined || text.trim() === '') return null;
  const number = Number(text);
  return Number.isNaN(number) ? null : number;
}

const round = (number, decimals) => Math.round(number * 10 ** decimals) / 10 ** decimals;

// Read the GPS points from one route file (.fit, .gpx, or either one compressed as .gz)
function readRouteFile(filePath) {
  let data = fs.readFileSync(filePath);
  if (filePath.endsWith('.gz')) data = zlib.gunzipSync(data);
  const name = filePath.replace(/\.gz$/, '');
  if (name.endsWith('.fit')) return readFit(data);
  if (name.endsWith('.gpx')) return readGpx(data.toString('utf8'));
  return []; // a format we don't read yet
}

// ---------- 1. Activities ----------
const exportFolder = process.argv[2];
if (!exportFolder) {
  console.error('Tell me where your Strava export is, for example:');
  console.error('  npm run import -- "C:\\Users\\you\\Downloads\\strava_export"');
  process.exit(1);
}

const csvPath = path.join(exportFolder, 'activities.csv');
if (!fs.existsSync(csvPath)) {
  console.error(`Couldn't find activities.csv in ${exportFolder}`);
  process.exit(1);
}

const text = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, ''); // remove the invisible marker some files start with
const [header, ...rows] = parseCsv(text);

// Some columns appear twice in Strava's file. The second copy is the precise one
// (e.g. Distance in metres instead of rounded km), so we always use the last match.
const col = (name) => header.lastIndexOf(name);

const activities = rows
  .filter((row) => row.length === header.length)
  .map((row) => {
    const metres = toNumber(row[col('Distance')]);
    return {
      id: row[col('Activity ID')],
      name: row[col('Activity Name')],
      type: row[col('Activity Type')],
      startTime: parseStravaDate(row[col('Activity Date')]),
      distanceKm: metres === null ? 0 : Math.round(metres) / 1000,
      movingTimeSec: toNumber(row[col('Moving Time')]),
      elapsedTimeSec: toNumber(row[col('Elapsed Time')]),
      elevationGainM: toNumber(row[col('Elevation Gain')]),
      elevationHighM: toNumber(row[col('Elevation High')]),
      averageHeartRate: toNumber(row[col('Average Heart Rate')]),
      maxHeartRate: toNumber(row[col('Max Heart Rate')]),
      calories: toNumber(row[col('Calories')]),
      gpsFile: row[col('Filename')] || null,
      hasRoute: false,
    };
  })
  .sort((a, b) => b.startTime.localeCompare(a.startTime)); // newest first

// ---------- 2. Routes ----------
const outputFolder = path.join(import.meta.dirname, 'data');
const routesFolder = path.join(outputFolder, 'routes');
fs.rmSync(routesFolder, { recursive: true, force: true }); // start fresh each import
fs.mkdirSync(routesFolder, { recursive: true });

const counts = { saved: 0, missingFile: 0, noGps: 0, failed: 0 };
for (const activity of activities) {
  if (!activity.gpsFile) continue;
  const filePath = path.join(exportFolder, activity.gpsFile);
  if (!fs.existsSync(filePath)) {
    counts.missingFile++;
    continue;
  }
  try {
    const points = readRouteFile(filePath);
    if (points.length < 2) {
      counts.noGps++; // e.g. a treadmill run: the file exists but has no positions
      continue;
    }
    // Save up to 500 points as [latitude, longitude, elevation] to keep the files small
    const route = simplify(points).map((p) => [round(p.lat, 6), round(p.lon, 6), p.ele === null ? null : round(p.ele, 1)]);
    fs.writeFileSync(path.join(routesFolder, `${activity.id}.json`), JSON.stringify({ points: route }));
    activity.hasRoute = true;
    counts.saved++;
  } catch (error) {
    counts.failed++;
    console.warn(`Couldn't read ${activity.gpsFile}: ${error.message}`);
  }
}

fs.writeFileSync(path.join(outputFolder, 'activities.json'), JSON.stringify(activities, null, 2));

// ---------- 3. Summary ----------
const types = {};
for (const activity of activities) {
  types[activity.type] = (types[activity.type] || 0) + 1;
}
console.log(`Imported ${activities.length} activities`);
console.log(`From ${activities.at(-1).startTime.slice(0, 10)} to ${activities[0].startTime.slice(0, 10)}`);
console.log('Types:', Object.entries(types).sort((a, b) => b[1] - a[1]).map(([type, count]) => `${type} ${count}`).join(', '));
console.log(`Routes: ${counts.saved} saved, ${counts.noGps} without GPS points, ${counts.missingFile} files not found, ${counts.failed} unreadable`);
console.log('Saved to server/data/');