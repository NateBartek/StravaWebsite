// Reads GPS points from the two route formats in a Strava export.
// Both functions return a list of { lat, lon, ele } (ele is metres, or null if missing).

const RECORD_MESSAGE = 20; // in FIT files, message number 20 is one GPS sample ("record")
const SEMICIRCLES_TO_DEGREES = 180 / 2 ** 31; // FIT stores positions as "semicircles"

// FIT is Garmin's binary format. The file is a list of messages. "Definition" messages
// describe the layout of the "data" messages that follow them, so we read the layouts
// first and use them to pick the latitude, longitude and altitude out of each record.
export function readFit(buffer) {
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const points = [];
  let offset = 0;

  while (offset + 12 <= buffer.length) {
    const headerSize = view.getUint8(offset);
    const dataSize = view.getUint32(offset + 4, true);
    if (buffer.toString('ascii', offset + 8, offset + 12) !== '.FIT') break;

    let pos = offset + headerSize;
    const end = pos + dataSize;
    const layouts = {}; // local message number -> layout from its definition message

    while (pos < end) {
      const header = view.getUint8(pos);
      pos += 1;

      if (header & 0x80) {
        // "Compressed timestamp" header: a data message whose local number is in bits 5-6
        pos = readDataMessage(layouts[(header >> 5) & 0x03], pos);
      } else if (header & 0x40) {
        // Definition message: describes the fields of one local message number
        const hasDeveloperFields = (header & 0x20) !== 0;
        const littleEndian = view.getUint8(pos + 1) === 0;
        const messageNumber = view.getUint16(pos + 2, littleEndian);
        const fieldCount = view.getUint8(pos + 4);
        pos += 5;

        const fields = [];
        let size = 0;
        for (let i = 0; i < fieldCount; i++) {
          const field = { number: view.getUint8(pos), size: view.getUint8(pos + 1) };
          fields.push(field);
          size += field.size;
          pos += 3;
        }
        if (hasDeveloperFields) {
          const developerCount = view.getUint8(pos);
          pos += 1;
          for (let i = 0; i < developerCount; i++) {
            size += view.getUint8(pos + 1);
            pos += 3;
          }
        }
        layouts[header & 0x0f] = { messageNumber, littleEndian, fields, size };
      } else {
        // Normal data message
        pos = readDataMessage(layouts[header & 0x0f], pos);
      }
    }
    offset = end + 2; // skip the 2-byte checksum; some files have more than one section
  }
  return points;

  // Reads one data message and returns the position just after it
  function readDataMessage(layout, pos) {
    if (!layout) throw new Error('FIT file has data before its definition');
    if (layout.messageNumber !== RECORD_MESSAGE) return pos + layout.size; // not a GPS sample: skip it

    let lat = null;
    let lon = null;
    let altitude = null;
    let fieldPos = pos;
    for (const field of layout.fields) {
      const le = layout.littleEndian;
      if (field.number === 0 && field.size === 4) {
        const value = view.getInt32(fieldPos, le);
        if (value !== 0x7fffffff) lat = value * SEMICIRCLES_TO_DEGREES;
      } else if (field.number === 1 && field.size === 4) {
        const value = view.getInt32(fieldPos, le);
        if (value !== 0x7fffffff) lon = value * SEMICIRCLES_TO_DEGREES;
      } else if (field.number === 78 && field.size === 4) {
        const value = view.getUint32(fieldPos, le); // "enhanced altitude", the more precise one
        if (value !== 0xffffffff) altitude = value / 5 - 500;
      } else if (field.number === 2 && field.size === 2 && altitude === null) {
        const value = view.getUint16(fieldPos, le);
        if (value !== 0xffff) altitude = value / 5 - 500;
      }
      fieldPos += field.size;
    }
    if (lat !== null && lon !== null) points.push({ lat, lon, ele: altitude });
    return pos + layout.size;
  }
}

// GPX is a text (XML) format: each GPS point is a <trkpt lat=".." lon=".."> tag with an <ele> inside
export function readGpx(text) {
  const points = [];
  for (const match of text.matchAll(/<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>/g)) {
    const lat = Number(match[1].match(/lat=["']([^"']+)["']/)?.[1]);
    const lon = Number(match[1].match(/lon=["']([^"']+)["']/)?.[1]);
    const ele = match[2].match(/<ele>([^<]+)<\/ele>/)?.[1];
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      points.push({ lat, lon, ele: ele === undefined ? null : Number(ele) });
    }
  }
  return points;
}

// Keep at most `maxPoints` evenly spaced points (always including the last one)
export function simplify(points, maxPoints = 500) {
  if (points.length <= maxPoints) return points;
  const step = (points.length - 1) / (maxPoints - 1);
  const result = [];
  for (let i = 0; i < maxPoints; i++) result.push(points[Math.round(i * step)]);
  return result;
}