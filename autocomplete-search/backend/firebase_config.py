"""
Firebase Firestore Configuration & Operations
==============================================
Handles all database interactions for:
  - Storing/retrieving words (persistent word list)
  - Recording search history
  - Tracking search frequencies

Collections used:
  - 'words'          : { word: string, frequency: number, created_at: timestamp }
  - 'search_history' : { query: string, timestamp: timestamp, results_count: number }
"""

import os
import logging
from datetime import datetime
from typing import Optional

logger = logging.getLogger(__name__)

# Firebase is optional — app works in-memory without it
FIREBASE_ENABLED = False
db = None

try:
    import firebase_admin
    from firebase_admin import credentials, firestore

    # Try to initialize Firebase from environment variable or service account file
    firebase_cred_path = os.environ.get("FIREBASE_CREDENTIALS_PATH", "serviceAccountKey.json")
    firebase_project_id = os.environ.get("FIREBASE_PROJECT_ID", "")

    if os.path.exists(firebase_cred_path):
        cred = credentials.Certificate(firebase_cred_path)
        firebase_admin.initialize_app(cred)
        db = firestore.client()
        FIREBASE_ENABLED = True
        logger.info("✅ Firebase Firestore connected successfully")
    elif firebase_project_id:
        # Use Application Default Credentials (e.g., on Google Cloud)
        cred = credentials.ApplicationDefault()
        firebase_admin.initialize_app(cred, {"projectId": firebase_project_id})
        db = firestore.client()
        FIREBASE_ENABLED = True
        logger.info("✅ Firebase connected via Application Default Credentials")
    else:
        logger.warning("⚠️  Firebase credentials not found — running in in-memory mode")

except ImportError:
    logger.warning("⚠️  firebase-admin not installed — running in in-memory mode")
except Exception as e:
    logger.warning(f"⚠️  Firebase init failed ({e}) — running in in-memory mode")


# ──────────────────────────────────────────────────────────
# WORD OPERATIONS
# ──────────────────────────────────────────────────────────

def save_word_to_db(word: str, frequency: int = 0) -> bool:
    """
    Save or update a word in Firestore.
    Uses word as document ID for easy lookup and deduplication.
    """
    if not FIREBASE_ENABLED:
        return False

    try:
        word_ref = db.collection("words").document(word.lower().strip())
        doc = word_ref.get()

        if doc.exists:
            # Update frequency if word already exists
            word_ref.update({
                "frequency": doc.to_dict().get("frequency", 0) + frequency,
                "updated_at": datetime.utcnow()
            })
        else:
            word_ref.set({
                "word": word.lower().strip(),
                "frequency": frequency,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            })
        return True
    except Exception as e:
        logger.error(f"Error saving word to Firestore: {e}")
        return False


def get_all_words_from_db() -> list[dict]:
    """
    Fetch all words from Firestore on startup to populate the Trie.
    Returns list of { word, frequency } dicts.
    """
    if not FIREBASE_ENABLED:
        return []

    try:
        words_ref = db.collection("words")
        docs = words_ref.stream()
        words = []
        for doc in docs:
            data = doc.to_dict()
            if "word" in data:
                words.append({
                    "word": data["word"],
                    "frequency": data.get("frequency", 0)
                })
        logger.info(f"Loaded {len(words)} words from Firestore")
        return words
    except Exception as e:
        logger.error(f"Error fetching words from Firestore: {e}")
        return []


def delete_word_from_db(word: str) -> bool:
    """Delete a word document from Firestore."""
    if not FIREBASE_ENABLED:
        return False

    try:
        db.collection("words").document(word.lower().strip()).delete()
        return True
    except Exception as e:
        logger.error(f"Error deleting word from Firestore: {e}")
        return False


def increment_word_frequency_in_db(word: str) -> bool:
    """
    Increment search frequency for a word in Firestore.
    Called when a user selects a suggestion.
    """
    if not FIREBASE_ENABLED:
        return False

    try:
        from firebase_admin.firestore import Increment
        word_ref = db.collection("words").document(word.lower().strip())
        word_ref.update({"frequency": Increment(1), "updated_at": datetime.utcnow()})
        return True
    except Exception as e:
        logger.error(f"Error incrementing frequency in Firestore: {e}")
        return False


# ──────────────────────────────────────────────────────────
# SEARCH HISTORY
# ──────────────────────────────────────────────────────────

def save_search_history(query: str, results_count: int) -> bool:
    """
    Store a search query in the search_history collection.
    Useful for analytics and discovering popular searches.
    """
    if not FIREBASE_ENABLED:
        return False

    try:
        db.collection("search_history").add({
            "query": query.lower().strip(),
            "timestamp": datetime.utcnow(),
            "results_count": results_count
        })
        return True
    except Exception as e:
        logger.error(f"Error saving search history: {e}")
        return False


def get_popular_searches(limit: int = 10) -> list[dict]:
    """
    Return the most frequently searched queries.
    Aggregates by query string and counts occurrences.
    """
    if not FIREBASE_ENABLED:
        return []

    try:
        # Get recent search history
        history_ref = (db.collection("search_history")
                       .order_by("timestamp", direction="DESCENDING")
                       .limit(200))
        docs = history_ref.stream()

        # Count query frequencies
        query_counts = {}
        for doc in docs:
            data = doc.to_dict()
            query = data.get("query", "")
            if query:
                query_counts[query] = query_counts.get(query, 0) + 1

        # Sort by count
        popular = [{"query": q, "count": c} for q, c in query_counts.items()]
        popular.sort(key=lambda x: -x["count"])
        return popular[:limit]
    except Exception as e:
        logger.error(f"Error fetching popular searches: {e}")
        return []
