// hooks/useAutocomplete.js
// ===================================================
// Custom React hook encapsulating all search logic:
//   - Debounced API calls (avoids hammering backend on every keystroke)
//   - Suggestion state management
//   - Keyboard navigation (↑ ↓ Enter Escape)
//   - Word selection with frequency increment
// ===================================================

import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:8000";

// Debounce delay in milliseconds
// 250ms is a good balance between responsiveness and reducing API calls
const DEBOUNCE_DELAY = 250;

export function useAutocomplete() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1); // For keyboard nav
  const [elapsedMs, setElapsedMs] = useState(null);
  const [error, setError] = useState(null);

  // Ref to track the latest debounce timer
  const debounceTimer = useRef(null);
  // Ref to cancel in-flight requests
  const cancelTokenRef = useRef(null);

  // ────────────────────────────────────────────────────
  // Search API Call
  // ────────────────────────────────────────────────────
  const fetchSuggestions = useCallback(async (prefix) => {
    if (!prefix || prefix.trim().length === 0) {
      setSuggestions([]);
      setIsOpen(false);
      setIsLoading(false);
      return;
    }

    // Cancel any previous in-flight request
    if (cancelTokenRef.current) {
      cancelTokenRef.current.cancel("New request initiated");
    }
    cancelTokenRef.current = axios.CancelToken.source();

    setIsLoading(true);
    setError(null);

    try {
      const response = await axios.get(`${API_BASE}/search`, {
        params: { prefix: prefix.trim(), limit: 5 },
        cancelToken: cancelTokenRef.current.token,
      });

      setSuggestions(response.data.suggestions || []);
      setElapsedMs(response.data.elapsed_ms);
      setIsOpen(response.data.suggestions?.length > 0);
      setActiveIndex(-1);
    } catch (err) {
      if (!axios.isCancel(err)) {
        console.error("Search error:", err);
        setError("Search failed. Is the backend running?");
        setSuggestions([]);
        setIsOpen(false);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ────────────────────────────────────────────────────
  // Debounced Input Handler
  // ────────────────────────────────────────────────────
  const handleInputChange = useCallback(
    (value) => {
      setQuery(value);
      setActiveIndex(-1);

      // Clear existing timer
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }

      if (!value.trim()) {
        setSuggestions([]);
        setIsOpen(false);
        setIsLoading(false);
        return;
      }

      setIsLoading(true); // Show loader immediately for perceived performance

      // Set new debounce timer
      debounceTimer.current = setTimeout(() => {
        fetchSuggestions(value);
      }, DEBOUNCE_DELAY);
    },
    [fetchSuggestions]
  );

  // ────────────────────────────────────────────────────
  // Keyboard Navigation
  // ────────────────────────────────────────────────────
  const handleKeyDown = useCallback(
    (e) => {
      if (!isOpen || suggestions.length === 0) return;

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setActiveIndex((prev) =>
            prev < suggestions.length - 1 ? prev + 1 : 0
          );
          break;

        case "ArrowUp":
          e.preventDefault();
          setActiveIndex((prev) =>
            prev > 0 ? prev - 1 : suggestions.length - 1
          );
          break;

        case "Enter":
          e.preventDefault();
          if (activeIndex >= 0 && activeIndex < suggestions.length) {
            selectSuggestion(suggestions[activeIndex].word);
          }
          break;

        case "Escape":
          setIsOpen(false);
          setActiveIndex(-1);
          break;

        default:
          break;
      }
    },
    [isOpen, suggestions, activeIndex]
  );

  // ────────────────────────────────────────────────────
  // Word Selection (notifies backend to boost frequency)
  // ────────────────────────────────────────────────────
  const selectSuggestion = useCallback(async (word) => {
    setQuery(word);
    setSuggestions([]);
    setIsOpen(false);
    setActiveIndex(-1);

    // Tell backend this word was selected → increment frequency
    try {
      await axios.post(`${API_BASE}/select`, { word });
    } catch (err) {
      // Non-critical, don't surface to user
      console.warn("Could not record selection:", err);
    }
  }, []);

  // ────────────────────────────────────────────────────
  // Cleanup on unmount
  // ────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      if (cancelTokenRef.current) cancelTokenRef.current.cancel("Component unmounted");
    };
  }, []);

  return {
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
    setQuery,
  };
}

// ────────────────────────────────────────────────────
// Utility: Add Word API
// ────────────────────────────────────────────────────
export async function addWord(word, frequency = 0) {
  const response = await axios.post(`${API_BASE}/add-word`, { word, frequency });
  return response.data;
}

// ────────────────────────────────────────────────────
// Utility: Health Check
// ────────────────────────────────────────────────────
export async function checkHealth() {
  const response = await axios.get(`${API_BASE}/health`);
  return response.data;
}
