import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const popupDir = path.resolve(currentDir, '../src/popup');

function collectJsxFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsxFiles(full));
    } else if (entry.name.endsWith('.jsx')) {
      results.push(full);
    }
  }
  return results;
}

/**
 * Checks the exported default React component in each `.jsx` file to ensure no
 * React hook (`useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`, etc.)
 * is ever called at component top level after a conditional early `return`.
 */
function findHooksAfterEarlyReturn(source) {
  const lines = source.split(/\r?\n/);
  let compStart = lines.findIndex((line) => /^export\s+default\s+function\s+[A-Z]/.test(line));
  if (compStart === -1) return [];

  let depth = 0;
  let enteredBody = false;
  let ifBlockDepth = -1;
  let sawTopLevelEarlyReturn = false;
  let earlyReturnLine = -1;
  const violations = [];

  for (let i = compStart; i < lines.length; i += 1) {
    const raw = lines[i];
    const line = raw.replace(/\/\/.*$/, '');

    // Track entering an `if` block directly at component body depth (depth === 1).
    if (enteredBody && depth === 1 && /^\s*if\s*\(/.test(line)) {
      if (/\breturn\b/.test(line)) {
        sawTopLevelEarlyReturn = true;
        earlyReturnLine = i + 1;
      } else {
        ifBlockDepth = 1;
      }
    }

    // Detect `return ...` directly inside a top-level `if` block (NOT inside useEffect/useCallback).
    if (enteredBody && ifBlockDepth === 1 && depth === 2 && /^\s*return\b/.test(line)) {
      sawTopLevelEarlyReturn = true;
      earlyReturnLine = i + 1;
    }

    if (
      enteredBody &&
      depth === 1 &&
      sawTopLevelEarlyReturn &&
      /\buse(?:State|Effect|LayoutEffect|Memo|Callback|Ref|Context|Reducer|Id)\s*\(/.test(line)
    ) {
      violations.push({ line: i + 1, earlyReturnLine, code: raw.trim() });
    }

    for (const ch of line) {
      if (ch === '{') {
        depth += 1;
        if (!enteredBody && depth === 1) {
          enteredBody = true;
        }
      } else if (ch === '}') {
        depth -= 1;
        if (ifBlockDepth === 1 && depth === 1) {
          ifBlockDepth = -1;
        }
      }
    }

    if (enteredBody && depth === 0) {
      break;
    }
  }

  return violations;
}

describe('React Hooks Rules regression guard (error #310 prevention)', () => {
  it('ensures no popup component calls hooks after a conditional early return', () => {
    const jsxFiles = collectJsxFiles(popupDir);
    assert.ok(jsxFiles.length > 0, 'Expected JSX popup files to audit');

    const allViolations = [];
    for (const filePath of jsxFiles) {
      const source = fs.readFileSync(filePath, 'utf8');
      const found = findHooksAfterEarlyReturn(source);
      for (const v of found) {
        allViolations.push(
          `${path.relative(popupDir, filePath)}:${v.line} (after early return at line ${v.earlyReturnLine}): ${v.code}`
        );
      }
    }

    assert.deepEqual(
      allViolations,
      [],
      `Found React Hooks called after conditional return:\n${allViolations.join('\n')}`
    );
  });

  it('catches a synthetic hook-after-early-return violation (self-test)', () => {
    const bad = [
      'export default function Bad({ loading }) {',
      '  if (loading) {',
      '    return null;',
      '  }',
      '  const x = useMemo(() => 1, []);',
      '  return <div>{x}</div>;',
      '}',
    ].join('\n');
    const found = findHooksAfterEarlyReturn(bad);
    assert.equal(found.length, 1);
    assert.equal(found[0].line, 5);
  });
});
