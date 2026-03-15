// App.jsx
// ===================================================
// Root application component
// ===================================================

import React, { useState } from "react";
import SearchBar from "./components/SearchBar";
import AddWordModal from "./components/AddWordModal";
import TrieVisualizer from "./components/TrieVisualizer";
import StatusBar from "./components/StatusBar";
import "./styles/index.css";

export default function App() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [addWordDefault, setAddWordDefault] = useState("");
  const [showVisualizer, setShowVisualizer] = useState(false);
  const [recentlyAdded, setRecentlyAdded] = useState([]);

  const handleAddWord = (defaultWord = "") => {
    setAddWordDefault(defaultWord);
    setShowAddModal(true);
  };

  const handleWordAdded = (word) => {
    setRecentlyAdded((prev) => [word, ...prev.slice(0, 4)]);
    setShowAddModal(false);
  };

  return (
    <div className="app">
      {/* ── Background decoration ── */}
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-glow" aria-hidden="true" />

      {/* ── Header ── */}
      <header className="app-header">
        <div className="header-badge">⚡ Trie-Powered</div>
        <h1 className="app-title">
          <span className="title-search">Search</span>
          <span className="title-engine"> Engine</span>
        </h1>
        <p className="app-subtitle">
          Prefix autocomplete powered by a Trie data structure — O(m) lookup time
        </p>
      </header>

      {/* ── Status Bar ── */}
      <StatusBar />

      {/* ── Main Search Area ── */}
      <main className="main-content">
        <SearchBar onWordAdded={handleAddWord} />

        {/* ── Quick prefix hints ── */}
        <div className="prefix-hints">
          <span className="hints-label">Try typing:</span>
          {["pro", "re", "alg", "data", "fire", "py"].map((hint) => (
            <span key={hint} className="hint-chip">
              {hint}
            </span>
          ))}
        </div>

        {/* ── Action Buttons ── */}
        <div className="action-row">
          <button
            className="action-btn action-btn-primary"
            onClick={() => handleAddWord("")}
          >
            <span>+</span> Add Word to Trie
          </button>
          <button
            className={`action-btn ${showVisualizer ? "action-btn-active" : "action-btn-secondary"}`}
            onClick={() => setShowVisualizer(!showVisualizer)}
          >
            <span>{showVisualizer ? "▲" : "▼"}</span>
            {showVisualizer ? "Hide" : "Show"} Trie Visualizer
          </button>
        </div>

        {/* ── Recently Added ── */}
        {recentlyAdded.length > 0 && (
          <div className="recently-added">
            <span className="recently-label">Recently added:</span>
            {recentlyAdded.map((w) => (
              <span key={w} className="recently-chip">
                {w}
              </span>
            ))}
          </div>
        )}

        {/* ── Trie Visualizer ── */}
        {showVisualizer && <TrieVisualizer />}
      </main>

      {/* ── Info Cards ── */}
      <section className="info-section">
        <div className="info-card">
          <div className="info-icon">🌳</div>
          <h3>Trie Data Structure</h3>
          <p>
            Each character forms a node in the tree. Shared prefixes share paths,
            making prefix search extremely efficient at O(m) time.
          </p>
        </div>
        <div className="info-card">
          <div className="info-icon">⚡</div>
          <h3>Real-time Suggestions</h3>
          <p>
            Debounced 250ms input triggers a backend Trie traversal. Results are
            ranked by search frequency for the most relevant suggestions.
          </p>
        </div>
        <div className="info-card">
          <div className="info-icon">🔥</div>
          <h3>Popularity Ranking</h3>
          <p>
            Each word selection increments its frequency score. Popular searches
            bubble to the top, making the engine smarter over time.
          </p>
        </div>
        <div className="info-card">
          <div className="info-icon">🗄️</div>
          <h3>Firebase Persistence</h3>
          <p>
            Words and search history persist in Firestore. The Trie rehydrates
            from Firebase on startup — no data loss on restart.
          </p>
        </div>
      </section>

      {/* ── Add Word Modal ── */}
      {showAddModal && (
        <AddWordModal
          defaultWord={addWordDefault}
          onClose={() => setShowAddModal(false)}
          onSuccess={handleWordAdded}
        />
      )}
    </div>
  );
}
