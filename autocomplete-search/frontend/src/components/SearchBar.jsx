// components/SearchBar.jsx
// ===================================================
// Main search bar component with dropdown suggestions
// Features:
//   - Debounced autocomplete via Trie backend
//   - Highlighted matching prefix in suggestions
//   - Keyboard navigation (↑ ↓ Enter Esc)
//   - Search frequency badges
//   - Animated dropdown
// ===================================================

import React, { useRef, useEffect } from "react";
import { useAutocomplete } from "../hooks/useAutocomplete";

// ─── Highlight the matching prefix in a suggestion word ───────────────────────
// Example: prefix="pro", word="programming" → <mark>pro</mark>gramming
function HighlightedText({ word, prefix }) {
  if (!prefix || !word.toLowerCase().startsWith(prefix.toLowerCase())) {
    return <span>{word}</span>;
  }

  const matchPart = word.slice(0, prefix.length);
  const restPart = word.slice(prefix.length);

  return (
    <span>
      <span className="suggestion-highlight">{matchPart}</span>
      <span className="suggestion-rest">{restPart}</span>
    </span>
  );
}

// ─── Frequency Badge ──────────────────────────────────────────────────────────
function FrequencyBadge({ frequency }) {
  if (frequency === 0) return null;

  // Color-code by popularity
  let badgeClass = "badge badge-low";
  if (frequency >= 50) badgeClass = "badge badge-high";
  else if (frequency >= 25) badgeClass = "badge badge-medium";

  return <span className={badgeClass}>🔥 {frequency}</span>;
}

// ─── Main Search Bar ──────────────────────────────────────────────────────────
export default function SearchBar({ onWordAdded }) {
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  const {
    query,
    suggestions,
    isLoading,
    isOpen,
    activeIndex,
    elapsedMs,
    error,
    handleInputChange,
    handleKeyDown,
    selectSuggestion,
    setIsOpen,
  } = useAutocomplete();

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleOutsideClick(e) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target) &&
        inputRef.current &&
        !inputRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [setIsOpen]);

  return (
    <div className="search-wrapper">
      {/* ── Input Container ── */}
      <div className={`search-container ${isOpen ? "search-active" : ""}`}>
        {/* Search Icon */}
        <span className="search-icon">
          {isLoading ? (
            <span className="spinner" aria-label="Loading..." />
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          )}
        </span>

        {/* Text Input */}
        <input
          ref={inputRef}
          type="text"
          className="search-input"
          placeholder="Search anything... try 'pro', 're', 'alg'"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => suggestions.length > 0 && setIsOpen(true)}
          autoComplete="off"
          spellCheck="false"
          aria-label="Search"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
        />

        {/* Clear Button */}
        {query && (
          <button
            className="clear-btn"
            onClick={() => {
              handleInputChange("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
          >
            ✕
          </button>
        )}
      </div>

      {/* ── Error State ── */}
      {error && (
        <div className="search-error">
          <span>⚠️ {error}</span>
        </div>
      )}

      {/* ── Suggestions Dropdown ── */}
      {isOpen && suggestions.length > 0 && (
        <ul
          ref={dropdownRef}
          className="suggestions-dropdown"
          role="listbox"
          aria-label="Search suggestions"
        >
          {/* Header */}
          <li className="dropdown-header">
            <span>Suggestions</span>
            {elapsedMs !== null && (
              <span className="elapsed-time">{elapsedMs}ms</span>
            )}
          </li>

          {/* Suggestion Items */}
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.word}
              className={`suggestion-item ${index === activeIndex ? "suggestion-active" : ""}`}
              onClick={() => selectSuggestion(suggestion.word)}
              onMouseEnter={() => {}}
              role="option"
              aria-selected={index === activeIndex}
            >
              {/* Search icon prefix */}
              <span className="suggestion-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m19 19-3.5-3.5" />
                </svg>
              </span>

              {/* Highlighted word */}
              <span className="suggestion-text">
                <HighlightedText word={suggestion.word} prefix={query} />
              </span>

              {/* Frequency badge */}
              <FrequencyBadge frequency={suggestion.frequency} />

              {/* Arrow */}
              <span className="suggestion-arrow">↗</span>
            </li>
          ))}

          {/* Footer: keyboard hint */}
          <li className="dropdown-footer">
            <span className="kbd">↑</span>
            <span className="kbd">↓</span>
            <span> navigate </span>
            <span className="kbd">↵</span>
            <span> select </span>
            <span className="kbd">Esc</span>
            <span> close</span>
          </li>
        </ul>
      )}

      {/* ── No results state ── */}
      {isOpen && !isLoading && suggestions.length === 0 && query.trim().length > 0 && (
        <div className="no-results">
          <span className="no-results-icon">🔍</span>
          <span>No suggestions for <strong>"{query}"</strong></span>
          {onWordAdded && (
            <button
              className="add-word-btn"
              onClick={() => onWordAdded && onWordAdded(query)}
            >
              + Add "{query}" to dictionary
            </button>
          )}
        </div>
      )}
    </div>
  );
}
