# 🔍 Autocomplete Search Engine (Trie-Powered)

A full-stack autocomplete search engine built with a **Trie (Prefix Tree)** data structure for ultra-fast prefix-based lookups. Features a FastAPI backend, React frontend, and optional Firebase Firestore persistence.

---

## 📁 Project Structure

```
autocomplete-search/
├── backend/
│   ├── main.py              # FastAPI application & REST endpoints
│   ├── trie.py              # Trie data structure implementation
│   ├── firebase_config.py   # Firestore integration
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx                          # Root component
│   │   ├── index.js                         # Entry point
│   │   ├── components/
│   │   │   ├── SearchBar.jsx                # Search input + dropdown
│   │   │   ├── AddWordModal.jsx             # Add word form
│   │   │   ├── TrieVisualizer.jsx           # Interactive tree viz
│   │   │   └── StatusBar.jsx                # Backend health status
│   │   ├── hooks/
│   │   │   └── useAutocomplete.js           # Custom hook (debounce, API, keyboard nav)
│   │   └── styles/
│   │       └── index.css                    # Full dark theme CSS
│   ├── public/
│   │   └── index.html
│   ├── package.json
│   └── .env.example
├── firebase-config/
│   └── firebaseConfig.js    # Firebase setup template + Security Rules
└── README.md
```

---

## 🧠 How the Trie Works

A **Trie** (pronounced "try") is a tree where each node represents a single character. Words are stored by linking characters from root → terminal node.

### Visual Example

Inserting: `python`, `programming`, `project`, `react`

```
ROOT
 ├── p
 │   └── y → t → h → o → n  ✅ (python)
 │   └── r → o → g → r → a → m → m → i → n → g  ✅ (programming)
 │           └── j → e → c → t  ✅ (project)
 └── r → e → a → c → t  ✅ (react)
```

When you type `"pro"`:
1. Navigate: root → `p` → `r` → `o`
2. DFS from that node collects: `programming`, `project`
3. Sort by frequency, return top 5

### Time Complexity

| Operation | Complexity | Notes |
|-----------|------------|-------|
| Insert    | O(m)       | m = word length |
| Search    | O(m + k)   | k = number of results returned |
| Delete    | O(m)       | With path cleanup |

### Space Complexity
- O(ALPHABET × m × n) worst case
- In practice much better due to shared prefixes — "pro**gramming**" and "pro**ject**" share the same `p→r→o` path

---

## 🚀 Quick Start

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the server
uvicorn main:app --reload --port 8000
```

Backend runs at: `http://localhost:8000`
API docs at: `http://localhost:8000/docs` (Swagger UI)

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env if backend runs on a different port

# Start the dev server
npm start
```

Frontend runs at: `http://localhost:3000`

---

## 🔌 API Reference

### `GET /health`
Health check — returns backend status and word count.

```json
{
  "status": "healthy",
  "word_count": 37,
  "firebase_enabled": false
}
```

---

### `POST /add-word`
Add a new word to the Trie and Firestore.

**Request body:**
```json
{
  "word": "machine learning",
  "frequency": 10
}
```

**Response:**
```json
{
  "message": "Word added successfully",
  "word": "machine learning",
  "frequency": 10,
  "total_words": 38,
  "firebase_saved": true
}
```

---

### `GET /search?prefix=pro`
Return autocomplete suggestions for a prefix.

**Query params:**
- `prefix` (required) — the prefix to search
- `limit` (optional, default 5) — max results

**Response:**
```json
{
  "prefix": "pro",
  "suggestions": [
    { "word": "programming", "frequency": 38 },
    { "word": "project",     "frequency": 35 },
    { "word": "product",     "frequency": 30 },
    { "word": "programmer",  "frequency": 25 },
    { "word": "problem solving", "frequency": 27 }
  ],
  "count": 5,
  "firebase_enabled": false,
  "elapsed_ms": 0.142
}
```

---

### `DELETE /delete-word/{word}`
Remove a word from Trie and Firestore.

---

### `POST /select`
Increment frequency when user clicks a suggestion.

```json
{ "word": "programming" }
```

---

### `GET /popular`
Get most frequently searched queries.

---

## 🔥 Firebase Setup

Firebase is **optional** — the app works in fully in-memory mode without it. When connected, Firebase provides:
- Persistent word storage (survives restarts)
- Search history analytics
- Popular searches ranking

### Steps to enable Firebase:

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a new project
3. Enable **Firestore Database**
4. Go to Project Settings → Service Accounts → Generate new private key
5. Save as `backend/serviceAccountKey.json`
6. Set environment variable:

```bash
export FIREBASE_CREDENTIALS_PATH=serviceAccountKey.json
```

Or use `.env` file:
```
FIREBASE_CREDENTIALS_PATH=serviceAccountKey.json
```

### Firestore Collections

| Collection       | Document ID | Fields |
|-----------------|-------------|--------|
| `words`          | `{word}`    | word, frequency, created_at, updated_at |
| `search_history` | auto        | query, timestamp, results_count |

---

## ✨ Features

- **Trie-based search** — O(m) prefix lookup
- **Debounced input** — 250ms delay prevents API hammering
- **Keyboard navigation** — ↑↓ to navigate, Enter to select, Esc to close
- **Prefix highlighting** — matching characters shown in amber
- **Frequency ranking** — popular searches rise to top
- **Interactive Trie visualizer** — see the tree structure
- **Firebase persistence** — optional Firestore integration
- **No results → add word** — directly add missing words to the dictionary
- **Health monitoring** — live backend status bar

---

## 📦 Sample Data

Pre-loaded words with frequencies:

```
python (42), react (50), algorithm (45), machine learning (60),
javascript (55), typescript (47), data structure (48),
programming (38), project (35), product (30),
firebase (33), firestore (28), fastapi (26),
dynamic programming (32), binary search (36),
recursion (34), rest api (41), web development (53)
... and 20+ more
```

---

## 🏗 Scalability Notes

For thousands of words the Trie is highly efficient:
- **Memory**: ~500MB handles ~1M words (estimated)
- **Search speed**: Sub-millisecond for most queries (see `elapsed_ms` in responses)
- **Concurrent requests**: FastAPI is async — handles many simultaneous searches
- **Firebase**: Lazy-load only on startup; all reads served from in-memory Trie

For production scale (millions of words), consider:
- Redis Trie with sorted sets
- Elasticsearch with prefix queries
- Shard the Trie by first character
