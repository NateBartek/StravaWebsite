import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { runImport } from './importer.js';

const app = express();
const PORT = 3001;
const DATA_FOLDER = path.join(import.meta.dirname, 'data');
const ACTIVITIES_FILE = path.join(DATA_FOLDER, 'activities.json');
const UPLOAD_FOLDER = path.join(DATA_FOLDER, 'upload');

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Sends the activities saved by "npm run import"
app.get('/api/activities', (req, res) => {
  if (!fs.existsSync(ACTIVITIES_FILE)) {
    return res.status(404).json({ error: 'No activities yet. Run "npm run import" in the server folder first.' });
  }
  res.sendFile(ACTIVITIES_FILE);
});

// Sends the GPS route of one activity, e.g. /api/routes/21293362745
app.get('/api/routes/:id', (req, res) => {
  const id = req.params.id;
  // Only allow digits, so nobody can ask for a path like "../../something"
  if (!/^\d+$/.test(id)) {
    return res.status(400).json({ error: 'Activity id must be a number' });
  }
  const routeFile = path.join(DATA_FOLDER, 'routes', `${id}.json`);
  if (!fs.existsSync(routeFile)) {
    return res.status(404).json({ error: 'No GPS route for this activity' });
  }
  res.sendFile(routeFile);
});

// ---------- Import from the browser: start, send each file, then finish ----------

// 1. Make an empty folder to collect the uploaded files in
app.post('/api/import/start', (req, res) => {
  fs.rmSync(UPLOAD_FOLDER, { recursive: true, force: true });
  fs.mkdirSync(path.join(UPLOAD_FOLDER, 'activities'), { recursive: true });
  res.json({ ok: true });
});

// 2. Receive one file. Its path in the export is in the address, e.g. ?path=activities/123.fit.gz
app.post('/api/import/file', express.raw({ type: () => true, limit: '50mb' }), (req, res) => {
  const filePath = String(req.query.path || '');
  // Only accept activities.csv and simple file names directly inside activities/
  const allowed = filePath === 'activities.csv' || (/^activities\/[\w.-]+$/.test(filePath) && !filePath.includes('..'));
  if (!allowed) {
    return res.status(400).json({ error: `Unexpected file: ${filePath}` });
  }
  if (!fs.existsSync(UPLOAD_FOLDER)) {
    return res.status(400).json({ error: 'Start the import first' });
  }
  fs.writeFileSync(path.join(UPLOAD_FOLDER, filePath), Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0));
  res.json({ ok: true });
});

// 3. Run the same import as "npm run import" on the uploaded files, then delete them
app.post('/api/import/finish', (req, res) => {
  try {
    res.json(runImport(UPLOAD_FOLDER));
  } catch (error) {
    res.status(400).json({ error: error.message });
  } finally {
    fs.rmSync(UPLOAD_FOLDER, { recursive: true, force: true });
  }
});

app.listen(PORT, (error) => {
  if (error) {
    console.error(`Could not start server: ${error.message}`);
    return;
  }
  console.log(`Server running at http://localhost:${PORT}`);
});