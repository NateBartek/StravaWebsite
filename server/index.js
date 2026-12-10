import express from 'express';
import fs from 'node:fs';
import path from 'node:path';

const app = express();
const PORT = 3001;
const DATA_FOLDER = path.join(import.meta.dirname, 'data');
const ACTIVITIES_FILE = path.join(DATA_FOLDER, 'activities.json');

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

app.listen(PORT, (error) => {
  if (error) {
    console.error(`Could not start server: ${error.message}`);
    return;
  }
  console.log(`Server running at http://localhost:${PORT}`);
});