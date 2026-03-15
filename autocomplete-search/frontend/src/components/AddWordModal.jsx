// components/AddWordModal.jsx
// ===================================================
// Modal to add new words to the Trie / Firestore
// ===================================================

import React, { useState, useEffect } from "react";
import { addWord } from "../hooks/useAutocomplete";

export default function AddWordModal({ defaultWord = "", onClose, onSuccess }) {
  const [word, setWord] = useState(defaultWord);
  const [frequency, setFrequency] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setWord(defaultWord);
  }, [defaultWord]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!word.trim()) return;

    setIsSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const data = await addWord(word.trim(), frequency);
      setResult(data);
      onSuccess && onSuccess(data.word);
      setTimeout(onClose, 1500); // Auto-close after success
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to add word");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add Word to Dictionary</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label htmlFor="word-input">Word or Phrase</label>
            <input
              id="word-input"
              type="text"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="e.g. machine learning"
              autoFocus
              required
            />
            <span className="form-hint">Will be lowercased automatically</span>
          </div>

          <div className="form-group">
            <label htmlFor="freq-input">Initial Frequency (optional)</label>
            <input
              id="freq-input"
              type="number"
              min="0"
              max="10000"
              value={frequency}
              onChange={(e) => setFrequency(Number(e.target.value))}
              placeholder="0"
            />
            <span className="form-hint">Higher = ranks earlier in suggestions</span>
          </div>

          {error && <div className="form-error">⚠️ {error}</div>}
          {result && (
            <div className="form-success">
              ✅ "{result.word}" {result.message.includes("updated") ? "updated" : "added"}!
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={isSubmitting || !word.trim()}>
              {isSubmitting ? "Adding..." : "Add to Trie"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
