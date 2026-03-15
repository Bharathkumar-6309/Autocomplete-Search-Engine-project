"""
Trie (Prefix Tree) Data Structure Implementation
=================================================
A Trie is a tree-like data structure where each node represents a character.
Words are stored by linking characters from root to a terminal node.

Structure:
  Root
   ├── 'p' → 'r' → 'o' → [ject, gramming, duct, blem solving, grammer]
   ├── 'r' → 'e' → 'a' → 'c' → 't'
   ├── 'f' → 'i' → 'r' → 'e' → 'b' → 'a' → 's' → 'e'
   └── 'a' → 'l' → 'g' → 'o' → 'r' → 'i' → 't' → 'h' → 'm'

Time Complexity:
  - Insert: O(m) where m = length of word
  - Search: O(m + k) where k = number of suggestions returned
Space Complexity: O(ALPHABET_SIZE * m * n) in worst case
"""


class TrieNode:
    """
    Represents a single node in the Trie.
    Each node stores:
      - children: dict mapping char → TrieNode
      - is_end: marks if this node completes a valid word
      - frequency: how many times this word has been searched
      - word: the full word if this is a terminal node (for easy retrieval)
    """

    def __init__(self):
        self.children: dict[str, "TrieNode"] = {}
        self.is_end: bool = False
        self.frequency: int = 0
        self.word: str | None = None


class Trie:
    """
    Trie data structure optimized for autocomplete search.

    Key operations:
      1. insert(word)     - Add a word into the Trie
      2. search(prefix)   - Return all words with the given prefix
      3. delete(word)     - Remove a word from the Trie
      4. increment_freq() - Boost search frequency for ranking
    """

    def __init__(self):
        # The root node has no character; it's the entry point
        self.root = TrieNode()
        self._word_count = 0

    # ──────────────────────────────────────────────────────
    # INSERT
    # ──────────────────────────────────────────────────────
    def insert(self, word: str, frequency: int = 0) -> None:
        """
        Insert a word into the Trie.

        Algorithm:
          1. Start at root
          2. For each character in the word:
             - If char doesn't exist as a child, create a new TrieNode
             - Move current pointer to that child node
          3. After last character, mark node as end-of-word

        Example: inserting "python"
          root → p → y → t → h → o → n (is_end=True, word="python")
        """
        word = word.lower().strip()
        if not word:
            return

        current = self.root

        for char in word:
            # If character path doesn't exist, create it
            if char not in current.children:
                current.children[char] = TrieNode()
            # Traverse down the path
            current = current.children[char]

        # Mark the last node as a complete word
        if not current.is_end:
            self._word_count += 1

        current.is_end = True
        current.word = word
        current.frequency = max(current.frequency, frequency)  # Keep higher frequency

    # ──────────────────────────────────────────────────────
    # SEARCH (Prefix-based autocomplete)
    # ──────────────────────────────────────────────────────
    def search(self, prefix: str, limit: int = 5) -> list[dict]:
        """
        Return autocomplete suggestions for a given prefix.

        Algorithm:
          1. Traverse Trie following each character of the prefix
          2. If prefix path doesn't exist → return []
          3. From the node reached, do a DFS to collect all complete words
          4. Sort by: frequency (desc) then alphabetically (asc)
          5. Return top `limit` results

        Example: search("pro") returns ["problem solving", "product", "programming", "project"]
        """
        prefix = prefix.lower().strip()
        if not prefix:
            return []

        # Step 1: Navigate to the end of the prefix
        current = self.root
        for char in prefix:
            if char not in current.children:
                # Prefix not found in Trie
                return []
            current = current.children[char]

        # Step 2: Collect all words from this node using DFS
        suggestions = []
        self._dfs_collect(current, suggestions)

        # Step 3: Sort — frequency descending, then alphabetically
        suggestions.sort(key=lambda x: (-x["frequency"], x["word"]))

        return suggestions[:limit]

    def _dfs_collect(self, node: TrieNode, results: list) -> None:
        """
        Depth-First Search to collect all complete words beneath a node.
        Recursively visits every child, adding words when is_end=True.
        """
        if node.is_end and node.word:
            results.append({
                "word": node.word,
                "frequency": node.frequency
            })

        # Recurse into each child node
        for child_node in node.children.values():
            self._dfs_collect(child_node, results)

    # ──────────────────────────────────────────────────────
    # INCREMENT FREQUENCY
    # ──────────────────────────────────────────────────────
    def increment_frequency(self, word: str) -> bool:
        """
        Increment the search frequency of a word.
        Called when a user selects a suggestion — popular searches rise to top.
        Returns True if word was found, False otherwise.
        """
        word = word.lower().strip()
        current = self.root

        for char in word:
            if char not in current.children:
                return False
            current = current.children[char]

        if current.is_end:
            current.frequency += 1
            return True
        return False

    # ──────────────────────────────────────────────────────
    # DELETE
    # ──────────────────────────────────────────────────────
    def delete(self, word: str) -> bool:
        """
        Remove a word from the Trie.
        Uses recursive post-order DFS to clean up unused nodes.
        Returns True if word was deleted, False if not found.
        """
        word = word.lower().strip()
        return self._delete_helper(self.root, word, 0)

    def _delete_helper(self, node: TrieNode, word: str, depth: int) -> bool:
        """
        Recursive deletion helper.
        Returns True if the current node should be deleted (it's now a leaf with no word).
        """
        if depth == len(word):
            if not node.is_end:
                return False  # Word not found
            node.is_end = False
            node.word = None
            self._word_count -= 1
            # Delete node only if it has no children
            return len(node.children) == 0

        char = word[depth]
        if char not in node.children:
            return False  # Character path doesn't exist

        should_delete_child = self._delete_helper(node.children[char], word, depth + 1)

        if should_delete_child:
            del node.children[char]
            # Delete current node if it's not end of another word and has no other children
            return not node.is_end and len(node.children) == 0

        return False

    # ──────────────────────────────────────────────────────
    # UTILITY
    # ──────────────────────────────────────────────────────
    def get_all_words(self) -> list[dict]:
        """Return every word stored in the Trie with frequencies."""
        results = []
        self._dfs_collect(self.root, results)
        results.sort(key=lambda x: (-x["frequency"], x["word"]))
        return results

    def word_exists(self, word: str) -> bool:
        """Check if an exact word exists in the Trie."""
        word = word.lower().strip()
        current = self.root
        for char in word:
            if char not in current.children:
                return False
            current = current.children[char]
        return current.is_end

    @property
    def word_count(self) -> int:
        """Total number of words stored in the Trie."""
        return self._word_count

    def bulk_insert(self, words: list) -> int:
        """
        Insert multiple words at once.
        Accepts list of strings or list of dicts with 'word' and 'frequency'.
        Returns count of successfully inserted words.
        """
        inserted = 0
        for item in words:
            if isinstance(item, str):
                self.insert(item)
                inserted += 1
            elif isinstance(item, dict) and "word" in item:
                self.insert(item["word"], item.get("frequency", 0))
                inserted += 1
        return inserted
