// components/TrieVisualizer.jsx
// ===================================================
// Visual representation of how the Trie stores words
// Shows the prefix tree branching structure
// ===================================================

import React, { useState } from "react";

// Simplified in-browser Trie for visualization (mirrors backend logic)
function buildVisualTrie(words) {
  const root = { char: "", children: {}, isEnd: false };

  for (const word of words.slice(0, 15)) { // Limit for visual clarity
    let node = root;
    for (const char of word.toLowerCase()) {
      if (!node.children[char]) {
        node.children[char] = { char, children: {}, isEnd: false };
      }
      node = node.children[char];
    }
    node.isEnd = true;
  }

  return root;
}

function TrieNode({ node, depth = 0, maxDepth = 6 }) {
  const [expanded, setExpanded] = useState(depth < 3);
  const children = Object.values(node.children);
  const hasChildren = children.length > 0;

  if (depth > maxDepth) return <span className="trie-ellipsis">…</span>;

  return (
    <div className={`trie-node-wrapper depth-${depth}`}>
      <div
        className={`trie-node ${node.isEnd ? "trie-node-end" : ""} ${hasChildren ? "trie-node-branch" : ""}`}
        onClick={() => hasChildren && setExpanded(!expanded)}
        title={node.isEnd ? `"${node.char}" completes a word` : `Character: "${node.char}"`}
      >
        <span className="trie-char">{node.char || "·"}</span>
        {node.isEnd && <span className="trie-end-marker">⬤</span>}
        {hasChildren && (
          <span className="trie-toggle">{expanded ? "−" : "+"}</span>
        )}
      </div>

      {expanded && hasChildren && (
        <div className="trie-children">
          {children.map((child) => (
            <TrieNode key={child.char} node={child} depth={depth + 1} maxDepth={maxDepth} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function TrieVisualizer({ words = [] }) {
  const DEMO_WORDS = ["python", "programming", "project", "product", "react", "redux", "firebase"];
  const displayWords = words.length > 0 ? words : DEMO_WORDS;
  const trie = buildVisualTrie(displayWords);

  return (
    <div className="trie-visualizer">
      <div className="trie-header">
        <h3>Trie Structure</h3>
        <p>Click nodes to expand/collapse branches</p>
      </div>

      <div className="trie-legend">
        <span><span className="legend-node" /> Node</span>
        <span><span className="legend-end" />⬤ Word end</span>
        <span><span className="legend-branch" /> Branch</span>
      </div>

      <div className="trie-tree">
        <div className="trie-root-label">ROOT</div>
        <div className="trie-children trie-root-children">
          {Object.values(trie.children).map((child) => (
            <TrieNode key={child.char} node={child} depth={1} />
          ))}
        </div>
      </div>

      <div className="trie-words-used">
        <strong>Words shown:</strong>{" "}
        {displayWords.slice(0, 7).join(", ")}{displayWords.length > 7 ? `... +${displayWords.length - 7} more` : ""}
      </div>
    </div>
  );
}
