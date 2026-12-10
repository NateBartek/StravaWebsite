// The terminal version of the import.
// Usage: npm run import -- "C:\path\to\your\strava\export"
import { runImport } from './importer.js';

const exportFolder = process.argv[2];
if (!exportFolder) {
  console.error('Tell me where your Strava export is, for example:');
  console.error('  npm run import -- "C:\\Users\\you\\Downloads\\strava_export"');
  process.exit(1);
}

try {
  const summary = runImport(exportFolder);
  const types = Object.entries(summary.types).sort((a, b) => b[1] - a[1]);
  console.log(`Imported ${summary.count} activities`);
  console.log(`From ${summary.from} to ${summary.to}`);
  console.log('Types:', types.map(([type, count]) => `${type} ${count}`).join(', '));
  const r = summary.routes;
  console.log(`Routes: ${r.saved} saved, ${r.noGps} without GPS points, ${r.missingFile} files not found, ${r.failed} unreadable`);
  console.log('Saved to server/data/');
} catch (error) {
  console.error(error.message);
  process.exit(1);
}