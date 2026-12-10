import { useEffect, useRef, useState } from 'react';
import { filesFromZip, filesFromFolder, uploadExport } from '../data/upload';

function ImportDialog({ open, onClose, onImported }) {
  const dialogRef = useRef(null);
  const [status, setStatus] = useState('choose'); // choose -> uploading -> done (or error)
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  // Open or close the browser's built-in <dialog> when the `open` prop changes
  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function startImport(getFiles) {
    setStatus('uploading');
    setProgress({ done: 0, total: 0 });
    try {
      const files = await getFiles();
      setProgress({ done: 0, total: files.length });
      const result = await uploadExport(files, (done, total) => setProgress({ done, total }));
      setSummary(result);
      setStatus('done');
      onImported();
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }

  function handleZip(event) {
    const zip = event.target.files[0];
    event.target.value = ''; // lets you choose the same file again later
    if (zip) startImport(() => filesFromZip(zip));
  }

  function handleFolder(event) {
    const files = [...event.target.files];
    event.target.value = '';
    if (files.length > 0) startImport(async () => filesFromFolder(files));
  }

  function close() {
    if (status === 'uploading') return; // don't close halfway through
    setStatus('choose');
    onClose();
  }

  const uploading = progress.total > 0 && progress.done === progress.total ? 'Reading your routes…' : `Uploading ${progress.done} of ${progress.total} files…`;

  return (
    <dialog
      ref={dialogRef}
      className="import-dialog"
      aria-labelledby="import-title"
      onCancel={(event) => {
        event.preventDefault(); // Esc closes through our own close(), so React stays in sync
        close();
      }}
    >
      <h2 id="import-title">Import your Strava data</h2>

      {status === 'choose' && (
        <>
          <ol className="import-steps">
            <li>
              On strava.com, go to <strong>Settings → My Account → Download or Delete Your Account</strong> and choose{' '}
              <strong>Request your archive</strong>.
            </li>
            <li>Strava emails you a link to a .zip file. This can take a few hours.</li>
            <li>Choose that zip below, or the folder if you've already unzipped it.</li>
          </ol>
          <div className="import-choices">
            <label className="import-choice">
              <input type="file" accept=".zip" className="sr-only" onChange={handleZip} />
              Choose .zip file
            </label>
            <label className="import-choice secondary">
              <input type="file" webkitdirectory="" className="sr-only" onChange={handleFolder} />
              Choose unzipped folder
            </label>
          </div>
          <p className="import-note">
            Only activities.csv and your GPS files are sent to your server. Photos, messages and profile details stay on your computer.
          </p>
        </>
      )}

      {status === 'uploading' && (
        <div className="import-progress">
          <p>{progress.total === 0 ? 'Reading your export…' : uploading}</p>
          <progress value={progress.done} max={progress.total || 1} />
        </div>
      )}

      {status === 'done' && summary && (
        <div className="import-result">
          <p className="import-big">{summary.count.toLocaleString()} activities imported</p>
          <p>
            {summary.from} to {summary.to} · {summary.routes.saved} GPS routes
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="import-result">
          <p className="import-error">{error}</p>
          <button type="button" className="import-choice secondary" onClick={() => setStatus('choose')}>
            Try again
          </button>
        </div>
      )}

      {status !== 'uploading' && (
        <button type="button" className="import-close" onClick={close}>
          {status === 'done' ? 'Done' : 'Close'}
        </button>
      )}
    </dialog>
  );
}

export default ImportDialog;