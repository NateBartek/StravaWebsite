import express from 'express';
import fs from 'node:fs';
import path from 'node:path';

const app = express();
const PORT = 3001;
const DATA_FILE = path.join(import.meta.dirname, 'data', 'activities.json');

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Sends the activities saved by "npm run import"
app.get('/api/activities', (req, res) => {
  if (!fs.existsSync(DATA_FILE)) {
    return res.status(404).json({ error: 'No activities yet. Run "npm run import" in the server folder first.' });
  }
  res.sendFile(DATA_FILE);
});

app.listen(PORT, (error) => {
  if (error) {
    console.error(`Could not start server: ${error.message}`);
    return;
  }
  console.log(`Server running at http://localhost:${PORT}`);
});