"""
Autocomplete Search Engine — FastAPI Backend
============================================
REST API powering the Trie-based autocomplete system.

Endpoints:
  POST  /add-word              → Insert a word into Trie + Firestore
  GET   /search?prefix=        → Get autocomplete suggestions
  GET   /words                 → List all words in Trie
  DELETE /delete-word/{word}   → Remove a word
  POST  /select                → Record word selection (boosts frequency)
  GET   /popular               → Get most searched queries
  GET   /health                → Health check

The Trie is loaded into memory on startup with data from Firestore.
All search operations are O(m) where m = prefix length.
"""

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import logging
import time

from trie import Trie
from firebase_config import (
    save_word_to_db,
    get_all_words_from_db,
    delete_word_from_db,
    increment_word_frequency_in_db,
    save_search_history,
    get_popular_searches,
    FIREBASE_ENABLED,
)

# ──────────────────────────────────────────────────────────
# App Setup
# ──────────────────────────────────────────────────────────

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Trie Autocomplete Search API",
    description="Prefix-based search engine powered by a Trie data structure",
    version="1.0.0",
)

# Allow frontend dev server to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict to your frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ──────────────────────────────────────────────────────────
# Global Trie Instance (in-memory, loaded at startup)
# ──────────────────────────────────────────────────────────

trie = Trie()

# Sample data — always loaded as baseline
SAMPLE_WORDS = [
    {"word": "python", "frequency": 42},
    {"word": "programming", "frequency": 38},
    {"word": "project", "frequency": 35},
    {"word": "product", "frequency": 30},
    {"word": "problem solving", "frequency": 27},
    {"word": "programmer", "frequency": 25},
    {"word": "react", "frequency": 50},
    {"word": "redux", "frequency": 20},
    {"word": "firebase", "frequency": 33},
    {"word": "firestore", "frequency": 28},
    {"word": "algorithm", "frequency": 45},
    {"word": "array", "frequency": 40},
    {"word": "async await", "frequency": 22},
    {"word": "api design", "frequency": 18},
    {"word": "binary search", "frequency": 36},
    {"word": "breadth first search", "frequency": 15},
    {"word": "data structure", "frequency": 48},
    {"word": "depth first search", "frequency": 14},
    {"word": "dynamic programming", "frequency": 32},
    {"word": "fastapi", "frequency": 26},
    {"word": "frontend", "frequency": 29},
    {"word": "graph traversal", "frequency": 12},
    {"word": "hash table", "frequency": 31},
    {"word": "javascript", "frequency": 55},
    {"word": "linked list", "frequency": 37},
    {"word": "machine learning", "frequency": 60},
    {"word": "merge sort", "frequency": 20},
    {"word": "neural network", "frequency": 44},
    {"word": "object oriented", "frequency": 24},
    {"word": "queue", "frequency": 19},
    {"word": "recursion", "frequency": 34},
    {"word": "rest api", "frequency": 41},
    {"word": "software engineering", "frequency": 39},
    {"word": "stack overflow", "frequency": 65},
    {"word": "trie", "frequency": 16},
    {"word": "typescript", "frequency": 47},
    {"word": "web development", "frequency": 53},
]


@app.on_event("startup")
async def startup_event():
    """
    On startup:
      1. Load words from Firestore (if connected)
      2. Fall back to sample data for any missing words
      3. Populate in-memory Trie
    """
    logger.info("🚀 Starting up Autocomplete Search Engine...")

    # Try to load from Firebase first
    db_words = get_all_words_from_db()
    if db_words:
        trie.bulk_insert(db_words)
        logger.info(f"✅ Loaded {len(db_words)} words from Firestore")

    # Always ensure sample data is in the Trie
    sample_inserted = 0
    for item in SAMPLE_WORDS:
        if not trie.word_exists(item["word"]):
            trie.insert(item["word"], item["frequency"])
            # Persist sample data to Firebase if connected
            if FIREBASE_ENABLED:
                save_word_to_db(item["word"], item["frequency"])
            sample_inserted += 1

    logger.info(f"✅ Trie ready — {trie.word_count} words total ({sample_inserted} sample words added)")


# ──────────────────────────────────────────────────────────
# Request / Response Models
# ──────────────────────────────────────────────────────────

class AddWordRequest(BaseModel):
    word: str = Field(..., min_length=1, max_length=100, description="Word to add to the Trie")
    frequency: int = Field(0, ge=0, description="Initial search frequency")


class SelectWordRequest(BaseModel):
    word: str = Field(..., description="Word that was selected from suggestions")


class WordResponse(BaseModel):
    word: str
    frequency: int


class SearchResponse(BaseModel):
    prefix: str
    suggestions: list[WordResponse]
    count: int
    firebase_enabled: bool
    elapsed_ms: float


# ──────────────────────────────────────────────────────────
# Endpoints
# ──────────────────────────────────────────────────────────

@app.get("/health")
def health_check():
    """Quick health check — confirms API and Trie are running."""
    return {
        "status": "healthy",
        "word_count": trie.word_count,
        "firebase_enabled": FIREBASE_ENABLED,
    }


@app.post("/add-word", status_code=201)
def add_word(request: AddWordRequest):
    """
    Add a new word to the in-memory Trie and persist to Firestore.

    - Word is lowercased and trimmed automatically
    - If word exists, frequency is updated
    - Returns error 400 if word is empty after cleaning
    """
    word = request.word.lower().strip()
    if not word:
        raise HTTPException(status_code=400, detail="Word cannot be empty")

    already_exists = trie.word_exists(word)
    trie.insert(word, request.frequency)

    # Persist to Firebase
    firebase_saved = save_word_to_db(word, request.frequency)

    return {
        "message": f"Word {'updated' if already_exists else 'added'} successfully",
        "word": word,
        "frequency": request.frequency,
        "total_words": trie.word_count,
        "firebase_saved": firebase_saved,
    }


@app.get("/search", response_model=SearchResponse)
def search(
    prefix: str = Query(..., min_length=1, description="Prefix to search for"),
    limit: int = Query(5, ge=1, le=20, description="Max suggestions to return"),
):
    """
    Return autocomplete suggestions for a prefix.

    Algorithm:
      1. Navigate Trie to end of prefix — O(m)
      2. DFS from that node collecting all complete words — O(k)
      3. Sort by frequency desc, then alphabetically
      4. Return top `limit` results

    Also saves search query to Firestore history.
    """
    start = time.perf_counter()
    prefix_clean = prefix.lower().strip()

    if not prefix_clean:
        raise HTTPException(status_code=400, detail="Prefix cannot be empty")

    suggestions_raw = trie.search(prefix_clean, limit=limit)
    elapsed = (time.perf_counter() - start) * 1000  # ms

    # Persist search query to history (non-blocking)
    save_search_history(prefix_clean, len(suggestions_raw))

    suggestions = [WordResponse(word=s["word"], frequency=s["frequency"]) for s in suggestions_raw]

    return SearchResponse(
        prefix=prefix_clean,
        suggestions=suggestions,
        count=len(suggestions),
        firebase_enabled=FIREBASE_ENABLED,
        elapsed_ms=round(elapsed, 3),
    )


@app.get("/words")
def get_all_words(limit: int = Query(100, ge=1, le=1000)):
    """Return all words stored in the Trie, sorted by frequency."""
    all_words = trie.get_all_words()
    return {
        "total": trie.word_count,
        "words": all_words[:limit],
        "firebase_enabled": FIREBASE_ENABLED,
    }


@app.delete("/delete-word/{word}")
def delete_word(word: str):
    """Remove a word from both the Trie and Firestore."""
    word_clean = word.lower().strip()
    deleted_from_trie = trie.delete(word_clean)

    if not deleted_from_trie:
        raise HTTPException(status_code=404, detail=f"Word '{word_clean}' not found in Trie")

    firebase_deleted = delete_word_from_db(word_clean)

    return {
        "message": f"Word '{word_clean}' deleted successfully",
        "firebase_deleted": firebase_deleted,
        "total_words": trie.word_count,
    }


@app.post("/select")
def select_word(request: SelectWordRequest):
    """
    Called when user clicks on a suggestion.
    Increments word's frequency so popular searches rank higher.
    """
    word = request.word.lower().strip()
    updated = trie.increment_frequency(word)

    if not updated:
        raise HTTPException(status_code=404, detail=f"Word '{word}' not found")

    # Also update Firestore
    increment_word_frequency_in_db(word)

    return {"message": f"Frequency incremented for '{word}'", "word": word}


@app.get("/popular")
def popular_searches(limit: int = Query(10, ge=1, le=50)):
    """
    Return the most frequently searched queries from Firestore history.
    Falls back to returning top words from Trie if Firebase is disabled.
    """
    if FIREBASE_ENABLED:
        popular = get_popular_searches(limit)
        if popular:
            return {"popular_searches": popular, "source": "firestore"}

    # Fallback: return highest-frequency words from Trie
    top_words = trie.get_all_words()[:limit]
    return {
        "popular_searches": [{"query": w["word"], "count": w["frequency"]} for w in top_words],
        "source": "trie",
    }
