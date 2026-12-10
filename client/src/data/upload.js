// Gets the files the app needs out of a Strava export (a .zip or an unzipped folder)
// and uploads them to the server. Everything else in the export stays on your computer.

// ---------- Reading a .zip in the browser ----------
// A zip file ends with a "central directory": a table of contents listing every file,
// where its data starts, and how it's compressed. We read that table, then unzip only
// the files we want, using the browser's built-in DecompressionStream.

async function readBytes(file, start, end) {
  return new DataView(await file.slice(start, end).arrayBuffer());
}

async function listZipEntries(zip) {
  // The last record in a zip ("end of central directory") starts with the bytes 50 4B 05 06.
  // It's in the last 22 bytes, unless the zip has a comment, so search the last 64 KB.
  const tailStart = Math.max(0, zip.size - 65557);
  const tail = await readBytes(zip, tailStart, zip.size);
  let end = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end === -1) throw new Error('That file is not a zip file.');

  const count = tail.getUint16(end + 10, true);
  const directorySize = tail.getUint32(end + 12, true);
  const directoryStart = tail.getUint32(end + 16, true);
  if (directoryStart === 0xffffffff || count === 0xffff) {
    throw new Error('This zip is too large to read in the browser. Unzip it and choose the folder instead.');
  }

  const directory = await readBytes(zip, directoryStart, directoryStart + directorySize);
  const entries = [];
  let pos = 0;
  for (let i = 0; i < count; i++) {
    if (directory.getUint32(pos, true) !== 0x02014b50) throw new Error('The zip file looks damaged.');
    const nameLength = directory.getUint16(pos + 28, true);
    const extraLength = directory.getUint16(pos + 30, true);
    const commentLength = directory.getUint16(pos + 32, true);
    const nameBytes = new Uint8Array(directory.buffer, directory.byteOffset + pos + 46, nameLength);
    entries.push({
      name: new TextDecoder().decode(nameBytes),
      method: directory.getUint16(pos + 10, true), // 0 = stored as-is, 8 = compressed ("deflate")
      compressedSize: directory.getUint32(pos + 20, true),
      headerStart: directory.getUint32(pos + 42, true),
    });
    pos += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function unzipEntry(zip, entry) {
  // Each file's data comes after a 30-byte header plus its name and an "extra" field
  const header = await readBytes(zip, entry.headerStart, entry.headerStart + 30);
  const dataStart = entry.headerStart + 30 + header.getUint16(26, true) + header.getUint16(28, true);
  const data = zip.slice(dataStart, dataStart + entry.compressedSize);
  if (entry.method === 0) return data;
  if (entry.method === 8) {
    return new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
  }
  throw new Error(`Can't unzip ${entry.name} (unsupported compression).`);
}

// ---------- Picking the files the app needs ----------
// Keep activities.csv and the GPS files in activities/, wherever the export's top folder is.
function pickNeededFiles(files) {
  const csv = files.find((file) => file.path === 'activities.csv' || file.path.endsWith('/activities.csv'));
  if (!csv) throw new Error("Couldn't find activities.csv. Make sure you chose your Strava export.");
  const prefix = csv.path.slice(0, -'activities.csv'.length); // e.g. "" or "export_123/"

  return files
    .filter((file) => file.path === csv.path || (file.path.startsWith(`${prefix}activities/`) && !file.path.endsWith('/')))
    .map((file) => ({ ...file, path: file.path.slice(prefix.length) }));
}

// From a .zip file: each file's data is unzipped only when it's about to be uploaded
export async function filesFromZip(zip) {
  const entries = await listZipEntries(zip);
  return pickNeededFiles(entries.map((entry) => ({ path: entry.name, getData: () => unzipEntry(zip, entry) })));
}

// From an unzipped folder chosen with <input webkitdirectory>
export function filesFromFolder(fileList) {
  return pickNeededFiles(fileList.map((file) => ({ path: file.webkitRelativePath.replace(/\\/g, '/'), getData: () => file })));
}

// ---------- Uploading ----------
async function post(url, body) {
  const response = await fetch(url, { method: 'POST', body });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `The server said ${response.status}. Is it running?`);
  return data;
}

// Upload every file (6 at a time), then ask the server to run the import
export async function uploadExport(files, onProgress) {
  await post('/api/import/start');

  const queue = [...files];
  let done = 0;
  async function worker() {
    while (queue.length > 0) {
      const file = queue.shift();
      const data = await file.getData();
      await post(`/api/import/file?path=${encodeURIComponent(file.path)}`, data);
      done++;
      onProgress(done, files.length);
    }
  }
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);

  return post('/api/import/finish');
}