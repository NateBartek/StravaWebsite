// Calculations that turn your list of activities into dashboard numbers.
// Dates are handled in your computer's local time, so weeks and days match your calendar.

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

// Which Strava activity types belong to each filter button
const TYPE_GROUPS = {
  run: ['Run', 'Trail Run', 'Virtual Run'],
  hike: ['Hike'],
  ride: ['Ride', 'Mountain Bike Ride', 'Gravel Ride', 'E-Bike Ride', 'Virtual Ride'],
  ski: ['Alpine Ski', 'Backcountry Ski', 'Nordic Ski', 'Snowboard'],
};

export function filterByType(activities, typeId) {
  if (typeId === 'all') return activities;
  return activities.filter((activity) => TYPE_GROUPS[typeId].includes(activity.type));
}

// Midnight at the start of a day
function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Midnight on the Monday of the week that contains `date`
function startOfWeek(date) {
  const day = startOfDay(date);
  const daysSinceMonday = (day.getDay() + 6) % 7; // getDay() counts Sunday as 0
  day.setDate(day.getDate() - daysSinceMonday);
  return day;
}

export function formatShortDate(date) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Start date, label and date-range text for the Week / Month / Year / All time buttons
export function getPeriod(period, now, activities) {
  let start;
  let label;
  if (period === 'week') {
    start = startOfWeek(now);
    label = 'This week';
  } else if (period === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
    label = now.toLocaleDateString('en-US', { month: 'long' });
  } else if (period === 'year') {
    start = new Date(now.getFullYear(), 0, 1);
    label = String(now.getFullYear());
  } else {
    start = startOfDay(new Date(activities[activities.length - 1].startTime)); // oldest activity
    label = 'All time';
  }

  const startText = start.getFullYear() === now.getFullYear() ? formatShortDate(start) : `${formatShortDate(start)}, ${start.getFullYear()}`;
  return { start, label, range: `${startText} – ${formatShortDate(now)}, ${now.getFullYear()}` };
}

export function activitiesSince(activities, start) {
  return activities.filter((activity) => new Date(activity.startTime) >= start);
}

// Add up distance, climbing, moving time and count
export function summarize(activities) {
  let km = 0;
  let metres = 0;
  let seconds = 0;
  for (const activity of activities) {
    km += activity.distanceKm;
    metres += activity.elevationGainM || 0;
    seconds += activity.movingTimeSec || 0;
  }
  const hours = seconds / 3600;
  return {
    distance: km < 100 ? Math.round(km * 10) / 10 : Math.round(km),
    elevation: Math.round(metres),
    time: hours < 10 ? Math.round(hours * 10) / 10 : Math.round(hours),
    count: activities.length,
  };
}

// Total km for each of the last `weekCount` weeks (Monday to Sunday), oldest first
export function weeklyDistance(activities, weekCount, now) {
  const thisWeek = startOfWeek(now);
  const totals = new Array(weekCount).fill(0);
  for (const activity of activities) {
    const weeksAgo = Math.round((thisWeek - startOfWeek(new Date(activity.startTime))) / WEEK_MS);
    if (weeksAgo >= 0 && weeksAgo < weekCount) {
      totals[weekCount - 1 - weeksAgo] += activity.distanceKm;
    }
  }
  return totals.map((km) => Math.round(km * 10) / 10);
}

// Activity level for every day of the last `weekCount` weeks, Monday first:
// 0 = rest day, 1 = under 45 min, 2 = under 90 min, 3 = under 3 h, 4 = 3 h or more, null = future day
export function dailyLevels(activities, weekCount, now) {
  const firstDay = startOfWeek(now);
  firstDay.setDate(firstDay.getDate() - (weekCount - 1) * 7);
  const minutes = new Array(weekCount * 7).fill(0);

  for (const activity of activities) {
    const day = startOfDay(new Date(activity.startTime));
    const index = Math.round((day - firstDay) / DAY_MS);
    if (index >= 0 && index < minutes.length) {
      minutes[index] += Math.max(1, (activity.movingTimeSec || 0) / 60); // every activity counts for at least 1 minute
    }
  }

  const todayIndex = Math.round((startOfDay(now) - firstDay) / DAY_MS);
  return minutes.map((total, index) => {
    if (index > todayIndex) return null;
    if (total === 0) return 0;
    if (total < 45) return 1;
    if (total < 90) return 2;
    if (total < 180) return 3;
    return 4;
  });
}