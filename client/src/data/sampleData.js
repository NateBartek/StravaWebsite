// Sample numbers for now. Later these come from your imported Strava export.
export const statsByPeriod = {
  week: { label: 'This week', range: 'Dec 7 – 13, 2026', distance: 21, elevation: 150, time: 1.4, count: 2 },
  month: { label: 'December', range: 'Dec 1 – 9, 2026', distance: 35, elevation: 922, time: 5.1, count: 4 },
  year: { label: '2026', range: 'Jan 1 – Dec 9, 2026', distance: 1284, elevation: 18450, time: 142, count: 186 },
  all: { label: 'All time', range: 'Mar 2019 – Dec 2026', distance: 4912, elevation: 71300, time: 560, count: 702 },
};

// A sample hike route. Later this comes from a GPS file in your Strava export.
// points: x, y positions on a 540 x 360 map. elevations: metres at each point.
export const sampleRoute = {
  name: 'Afternoon Hike',
  distance: 8.6,
  points: [
    [70, 300], [110, 288], [150, 262], [190, 240], [225, 215], [255, 185], [290, 163],
    [320, 152], [340, 150], [368, 160], [384, 185], [378, 212], [350, 238], [310, 258],
    [270, 272], [220, 286], [170, 298], [120, 304], [70, 300],
  ],
  elevations: [
    1395, 1450, 1520, 1610, 1700, 1800, 1910, 2040, 2134, 2090,
    2010, 1930, 1840, 1750, 1650, 1560, 1480, 1420, 1395,
  ],
};

// Distance in km for each of the last 12 weeks, oldest first
export const weeklyDistance = [28, 31, 24, 30, 27, 26, 19, 17, 15, 18, 14, 21];

// Activity level for each of the last 140 days (20 weeks, Monday first).
// 0 = rest day, 4 = big day. makeSampleDays creates a fake but repeatable pattern.
export const dailyActivity = makeSampleDays(140);

function makeSampleDays(count) {
  const days = [];
  let seed = 11;
  for (let i = 0; i < count; i++) {
    seed = (seed * 9301 + 49297) % 233280;
    const r = seed / 233280;
    days.push(r < 0.36 ? 0 : r < 0.58 ? 1 : r < 0.78 ? 2 : r < 0.92 ? 3 : 4);
  }
  return days;
}