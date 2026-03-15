// components/StatusBar.jsx
// ===================================================
// Shows backend connection status + word count
// ===================================================

import React, { useState, useEffect } from "react";
import { checkHealth } from "../hooks/useAutocomplete";

export default function StatusBar() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHealth() {
      try {
        const data = await checkHealth();
        setStatus(data);
      } catch {
        setStatus(null);
      } finally {
        setLoading(false);
      }
    }
    fetchHealth();
    // Re-check every 30 seconds
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="status-bar status-loading">Connecting to backend...</div>;

  if (!status)
    return (
      <div className="status-bar status-offline">
        <span className="status-dot status-dot-offline" />
        Backend offline — start with <code>uvicorn main:app --reload</code>
      </div>
    );

  return (
    <div className="status-bar status-online">
      <span className="status-dot status-dot-online" />
      <span>
        Backend connected &nbsp;·&nbsp;
        <strong>{status.word_count}</strong> words in Trie &nbsp;·&nbsp;
        Firebase: <strong>{status.firebase_enabled ? "✅ Connected" : "⚠️ In-memory mode"}</strong>
      </span>
    </div>
  );
}
