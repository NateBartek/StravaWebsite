import { useEffect, useState } from "react";

function App() {
  const [status, setStatus] = useState("Checking server...");

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => setStatus(`Server says: ${data.status}`))
      .catch(() => setStatus("Can't reach the server"));
  }, []);

  return (
    <div>
      <h1>Strava Dashboard</h1>
      <p>{status}</p>
    </div>
  );
}

export default App;