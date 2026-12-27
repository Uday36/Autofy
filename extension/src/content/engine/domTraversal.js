/**
 * Collects elements matching selector across the main document, open Shadow DOM roots,
 * and same-origin iframes. Cross-origin frames are skipped safely.
 */
export function collectElementsAcrossRoots(rootDoc, selector, { maxDepth = 4 } = {}) {
  const results = [];
  const visitedRoots = new Set();

  const walkRoot = (root, depth) => {
    if (!root || visitedRoots.has(root) || depth > maxDepth) return;
    visitedRoots.add(root);

    if (typeof root.querySelectorAll === 'function') {
      try {
        for (const el of root.querySelectorAll(selector)) {
          results.push({ el, root });
        }
      } catch {
        // Skip selector errors on unusual nodes.
      }

      // Traverse open Shadow DOM hosts and same-origin iframes (never cross-origin).
      if (depth < maxDepth) {
        try {
          const iframes = root.querySelectorAll('iframe');
          for (const frame of iframes) {
            try {
              const frameDoc = frame.contentDocument;
              if (frameDoc) {
                walkRoot(frameDoc, depth + 1);
              }
            } catch {
              // Cross-origin iframe blocked by browser security — skip honestly.
            }
          }
        } catch {
          // Ignore iframe lookup errors on minimal DOM stubs.
        }

        try {
          const allNodes = root.querySelectorAll('*');
          for (const node of allNodes) {
            if (node?.shadowRoot) {
              walkRoot(node.shadowRoot, depth + 1);
            }
          }
        } catch {
          // Ignore wildcard traversal errors on minimal DOM stubs.
        }
      }
    }
  };

  walkRoot(rootDoc, 0);
  return results;
}
