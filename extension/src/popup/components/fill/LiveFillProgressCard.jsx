import { useState } from 'react';
import { IconFormDoc } from '../ui/Icons.jsx';

const TILE_CLASSES = {
  filled: 'border-[#166534] bg-[#15803d]',
  ai: 'border-[#7c3aed] bg-[#c4b5fd]',
  active: 'border-[#114239] bg-[#114239] animate-pulse',
  needs_input: 'border-[#c25e18] bg-[#ffedd5]',
  skipped: 'border-[#dcd5c8] bg-[#efeae0]',
  file: 'border-[#6d6689] bg-[#f5f3ff]',
  pending: 'border-[#ded8cb] bg-white',
};

const WIRE_CLASSES = {
  filled: 'bg-[#15803d] border-[#15803d]',
  ai: 'bg-[#c4b5fd] border-[#7c3aed]',
  needs_input: 'bg-[#fff7ed] border-[#c25e18] ring-1 ring-[#c25e18]/40',
  skipped: 'bg-[#ebe5d9] border-[#dcd5c8]',
  file: 'bg-[#f5f3ff] border-[#7c3aed]',
  pending: 'bg-white border-[#dcd5c8]',
};

function getHintForField(item) {
  if (!item) return 'Review on page';
  if (item.attentionKind === 'resume_upload' || item.type === 'file') return 'Upload file';
  if (item.attentionKind === 'legal') return 'Review & check';
  if (item.type === 'select' || item.type === 'custom-select' || item.type === 'radio-group') {
    return 'Pick an option';
  }
  return 'Type it';
}

function buildFallbackTiles(totalDetected, filledCount, unresolvedCount, skippedCount, isFilling) {
  const count = Math.min(48, Math.max(0, totalDetected));
  const tiles = [];
  for (let i = 0; i < count; i += 1) {
    let status = 'pending';
    if (!isFilling) {
      if (i < filledCount) status = 'filled';
      else if (i < filledCount + unresolvedCount) status = 'needs_input';
      else if (i < filledCount + unresolvedCount + skippedCount) status = 'skipped';
    }
    tiles.push({ fieldId: `tile:${i}`, status, kind: 'field' });
  }
  return tiles;
}

/**
 * Reference-aligned live Fill Application progress & completion card.
 * Reproduces the MP4 recording's visual hierarchy in Autofy branding:
 * - Compact "Application form" sub-header strip with region/status pill
 * - Opening / Reading the form + live square question-tile matrix
 * - Filling "X of Y" counter + color-coded tile matrix + Cancel button
 * - Completion summary: "N to answer" Next callout, "M to check" AI pill,
 *   Your résumé row, interactive mini wireframe form map, 2-col filled/optional
 *   stats, collapsible "All questions", "Said for you" AI preview (Wrong? / Read),
 *   and bottom "Stop here" | "Take me there" + "Hide on page" controls.
 */
export default function LiveFillProgressCard({
  liveProgress = null,
  busy = null,
  automationStage = '',
  sectionsDetected = [],
  totalDetected = 0,
  completedCount = 0,
  pendingCount = 0,
  unresolvedCount = 0,
  skippedCount = 0,
  unresolvedItems = [],
  aiReviewItems = [],
  resumeFileName = '',
  countryLabel = '',
  repeatableSummary = null,
  isFinalStep = false,
  isStopped = false,
  onStop,
  onTakeMeThere,
  onHideOnPage,
  onHighlightField,
  onReviewAiItem,
  missingQuestionsNode = null,
}) {
  const [showAllQuestions, setShowAllQuestions] = useState(false);
  const [expandedAiId, setExpandedAiId] = useState(null);
  const [overlayHidden, setOverlayHidden] = useState(false);

  const isScanning = busy === 'scan' || liveProgress?.stage === 'scanning';
  const isFilling = busy === 'fill' || busy === 'ai' || liveProgress?.stage === 'filling';
  const isActive = isScanning || isFilling;

  const displayTotal = isFilling
    ? Number(liveProgress?.total || totalDetected || 0)
    : Number(totalDetected || liveProgress?.total || 0);
  const displayIndex = isFilling ? Number(liveProgress?.currentIndex || 0) : displayTotal;
  const displayDone = isFilling
    ? Number(liveProgress?.filled || 0) + Number(liveProgress?.alreadyPopulated || 0)
    : completedCount;
  const displayPending = isFilling
    ? Number(liveProgress?.pending ?? Math.max(0, displayTotal - displayIndex))
    : pendingCount;
  const displayUnresolved = isFilling
    ? Number(liveProgress?.unresolved || 0)
    : unresolvedCount;
  const displaySkipped = isFilling
    ? Number(liveProgress?.skipped || 0)
    : skippedCount;

  const liveTiles =
    Array.isArray(liveProgress?.statuses) && liveProgress.statuses.length > 0
      ? liveProgress.statuses.slice(0, 48)
      : buildFallbackTiles(displayTotal, displayDone, displayUnresolved, displaySkipped, isFilling || isScanning);

  const nextTarget = unresolvedItems[0] || null;
  const aiCount = aiReviewItems.length;
  const firstAi = aiReviewItems[0] || null;

  // 2-column mini wireframe map bars built directly from real tile statuses.
  const leftWire = [];
  const rightWire = [];
  const wireSource = liveTiles.slice(0, 14);
  wireSource.forEach((tile, idx) => {
    if (idx % 2 === 0) leftWire.push({ ...tile, idx });
    else rightWire.push({ ...tile, idx });
  });

  const handleHideClick = () => {
    setOverlayHidden(true);
    if (typeof onHideOnPage === 'function') onHideOnPage();
  };

  const renderStatusHeader = () => (
    <div className="flex items-center justify-between gap-2 rounded-[4px] border border-[#dcd5c8] bg-white px-3 py-2 shadow-[0_1px_2px_rgba(16,55,48,0.03)]">
      <div className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] bg-[#ffedd5] text-[#c25e18]"
        >
          <IconFormDoc className="h-3.5 w-3.5" />
        </span>
        <span className="truncate text-[12px] font-bold text-[#18221f]">
          Application form
        </span>
      </div>
      <span
        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
          isActive
            ? 'border-[#d8d1c4] bg-[#faf8f4] text-[#4c5652]'
            : displayUnresolved > 0
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
        }`}
      >
        {countryLabel || (isScanning ? 'Scanning' : isFilling ? 'Filling' : isStopped ? 'Stopped' : 'Ready')}
      </span>
    </div>
  );

  // Active Scanning & Filling View (matches MP4 00:00 – 00:23)
  if (isActive) {
    const activeHeading = isScanning ? 'Reading application form' : `Filling ${Math.min(displayIndex, displayTotal)} of ${displayTotal}`;
    const subLine = isScanning
      ? sectionsDetected.length > 0
        ? `Finding every question · ${sectionsDetected.slice(0, 2).join(', ')}`
        : automationStage || 'Finding every question on the page'
      : [liveProgress?.sectionHeading, liveProgress?.currentLabel].filter(Boolean).join(' · ') ||
        automationStage ||
        'Verifying values against the page...';

    return (
      <div className="space-y-2.5" aria-live="polite">
        {renderStatusHeader()}

        <section className="rounded-[4px] border border-[#dcd5c8] bg-white p-3.5 shadow-[0_1px_3px_rgba(16,55,48,0.05)]">
          <div className="flex items-baseline justify-between gap-2">
            {isScanning ? (
              <div className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true" className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#114239]" />
                <p className="truncate text-[13px] font-bold text-[#114239]">
                  {activeHeading}
                </p>
              </div>
            ) : (
              <p className="tabular-nums leading-none">
                <span className="text-[22px] font-extrabold text-[#18221f]">
                  {Math.min(displayIndex, displayTotal)}
                </span>
                <span className="ml-1 text-[13px] font-medium text-[#6a726f]">
                  of {displayTotal}
                </span>
              </p>
            )}

            <span className="shrink-0 text-[11px] font-medium tabular-nums text-[#5c6562]">
              {isScanning
                ? `${displayTotal} question${displayTotal === 1 ? '' : 's'}`
                : `${displayDone} done`}
            </span>
          </div>

          {/* Square Question Tile Matrix */}
          {liveTiles.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-[5px]" aria-label="Field progress grid">
              {liveTiles.map((tile, idx) => (
                <span
                  key={`${tile.fieldId}:${idx}`}
                  title={tile.status}
                  className={`h-[14px] w-[14px] rounded-[2px] border transition-colors duration-150 ${
                    TILE_CLASSES[tile.status] || TILE_CLASSES.pending
                  }`}
                />
              ))}
            </div>
          )}

          <p className="mt-2.5 truncate text-[11px] text-[#5c6562]">{subLine}</p>

          {/* Subtle status legend counters */}
          <div className="mt-2.5 flex flex-wrap items-center gap-3 border-t border-[#f0ebe0] pt-2 text-[10px] text-[#5c6562]">
            <span className="tabular-nums">
              <strong className="font-semibold text-emerald-700">{displayDone}</strong> Done
            </span>
            <span className="tabular-nums">
              <strong className="font-semibold text-slate-700">{displayPending}</strong> Pending
            </span>
            <span className="tabular-nums">
              <strong className="font-semibold text-amber-700">{displayUnresolved}</strong> Unresolved
            </span>
            <span className="tabular-nums">
              <strong className="font-semibold text-slate-600">{displaySkipped}</strong> Skipped
            </span>
          </div>
        </section>

        {typeof onStop === 'function' && (
          <button
            type="button"
            onClick={onStop}
            className="h-8 rounded-[4px] border border-[#d8d1c4] bg-white px-3.5 text-[11px] font-semibold text-[#3b4441] shadow-[0_1px_1px_rgba(16,55,48,0.03)] hover:bg-[#faf8f4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/30"
          >
            Cancel
          </button>
        )}
      </div>
    );
  }

  // Completion / Stopped View (matches MP4 00:24 – 00:30)
  return (
    <div className="space-y-2.5" aria-live="polite">
      {renderStatusHeader()}

      <section className="overflow-hidden rounded-[4px] border border-[#dcd5c8] bg-white shadow-[0_1px_3px_rgba(16,55,48,0.05)]">
        {/* Top "N to answer" / Next Callout */}
        <div className="flex items-start justify-between gap-2.5 p-3.5">
          <div className="flex min-w-0 items-start gap-3">
            <div className="shrink-0">
              <p className="text-[22px] font-extrabold leading-none tabular-nums text-[#c25e18]">
                {isStopped ? displayDone : displayUnresolved}
              </p>
              <p className="mt-1 text-[10px] font-semibold text-[#5c6562]">
                {isStopped ? 'kept' : displayUnresolved === 1 ? 'to answer' : 'to answer'}
              </p>
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[#c25e18]">
                {isStopped ? 'Stopped' : displayUnresolved > 0 ? 'Next' : 'Ready'}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[12px] font-bold leading-snug text-[#18221f]">
                {isStopped
                  ? 'Verified fields were kept on the page.'
                  : nextTarget
                    ? nextTarget.label
                    : isFinalStep
                      ? 'Review your form and click Submit manually.'
                      : 'Review filled fields before continuing.'}
              </p>
              {!isStopped && nextTarget && (
                <p className="mt-0.5 text-[10px] text-[#6a726f]">
                  {getHintForField(nextTarget)}
                </p>
              )}
            </div>
          </div>

          {aiCount > 0 && (
            <span className="shrink-0 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
              {aiCount} to check
            </span>
          )}
        </div>

        {/* Resume row */}
        {resumeFileName && (
          <div className="flex items-center gap-2.5 border-t border-[#f0ebe0] bg-[#faf8f4]/60 px-3.5 py-2.5">
            <IconFormDoc className="h-4 w-4 shrink-0 text-[#5c6562]" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-bold text-[#18221f]">Your résumé</p>
              <p className="truncate text-[10px] text-[#5c6562]">
                {resumeFileName} · Attach manually if required by site.
              </p>
            </div>
          </div>
        )}

        {/* Repeatable section summary (only shown when sections were processed) */}
        {Array.isArray(repeatableSummary?.sections) && repeatableSummary.sections.length > 0 && (
          <div className="space-y-1 border-t border-[#f0ebe0] bg-[#faf8f4]/70 px-3.5 py-2">
            {repeatableSummary.sections.map((sec) => {
              const hasIssue = sec.entriesFailed > 0;
              return (
                <div key={sec.kind} className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-semibold text-[#18221f]">{sec.label}</span>
                  <span className={hasIssue ? 'font-medium text-amber-800' : 'font-medium text-emerald-700'}>
                    {sec.entriesFilled > 0
                      ? `${sec.entriesFilled} filled${sec.entriesAdded > 0 ? ` (${sec.entriesAdded} added)` : ''}`
                      : sec.entriesSkippedExisting > 0
                        ? `${sec.entriesSkippedExisting} already present`
                        : 'No entries filled'}
                    {hasIssue ? ` · ${sec.entriesFailed} failed` : ''}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Mini Wireframe Form Map */}
        {wireSource.length > 0 && (
          <div className="border-t border-[#f0ebe0] bg-[#fcfbf8] px-3.5 py-3">
            <div className="grid grid-cols-2 gap-2.5 rounded-[4px] border border-[#ebe5d9] bg-white p-2.5">
              <div className="space-y-1.5">
                {leftWire.map((tile) => (
                  <button
                    key={`wl:${tile.fieldId}:${tile.idx}`}
                    type="button"
                    onClick={() => onHighlightField?.(tile.fieldId)}
                    title={tile.status}
                    className={`block h-[9px] w-full rounded-[2px] border transition ${
                      WIRE_CLASSES[tile.status] || WIRE_CLASSES.pending
                    }`}
                  />
                ))}
              </div>
              <div className="space-y-1.5">
                {rightWire.map((tile) => (
                  <button
                    key={`wr:${tile.fieldId}:${tile.idx}`}
                    type="button"
                    onClick={() => onHighlightField?.(tile.fieldId)}
                    title={tile.status}
                    className={`block h-[9px] w-full rounded-[2px] border transition ${
                      WIRE_CLASSES[tile.status] || WIRE_CLASSES.pending
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Clean 2-col stats matching MP4 ("10 filled | 12 optional") */}
        <div className="grid grid-cols-2 divide-x divide-[#ebe5d9] border-t border-[#ebe5d9]">
          <div className="px-3 py-2.5 text-center">
            <p className="text-[18px] font-extrabold leading-none tabular-nums text-[#18221f]">
              {displayDone}
            </p>
            <p className="mt-1 text-[10px] font-medium text-[#5c6562]">filled</p>
          </div>
          <div className="px-3 py-2.5 text-center">
            <p className="text-[18px] font-extrabold leading-none tabular-nums text-[#18221f]">
              {displaySkipped}
            </p>
            <p className="mt-1 text-[10px] font-medium text-[#5c6562]">Skipped</p>
          </div>
        </div>

        {/* Tiny honest secondary row so Unresolved count is never hidden */}
        <div className="flex items-center justify-between border-t border-[#f0ebe0] bg-[#faf8f4]/50 px-3.5 py-1.5 text-[10px] text-[#5c6562]">
          <span>
            <strong className="font-semibold text-amber-700">{displayUnresolved}</strong> Unresolved
          </span>
          <span>
            <strong className="font-semibold text-slate-700">{displayTotal}</strong> total detected
          </span>
        </div>

        {/* Collapsible "All questions" row housing MissingQuestionsCard */}
        {missingQuestionsNode && (
          <div className="border-t border-[#ebe5d9]">
            <button
              type="button"
              onClick={() => setShowAllQuestions((prev) => !prev)}
              aria-expanded={showAllQuestions}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#18221f] hover:bg-[#faf8f4]"
            >
              <span>All questions</span>
              <span className="text-[10px] text-[#6a726f]">
                {showAllQuestions ? '▲' : '▼'}
              </span>
            </button>
            {showAllQuestions && (
              <div className="border-t border-[#f0ebe0] bg-[#faf8f4]/40 p-2.5">
                {missingQuestionsNode}
              </div>
            )}
          </div>
        )}
      </section>

      {/* "Said for you" compact AI review card (matches MP4 00:24 – 00:25) */}
      {firstAi && (
        <section className="rounded-[4px] border border-[#dcd5c8] bg-white p-3 shadow-[0_1px_2px_rgba(16,55,48,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold text-[#18221f]">Said for you</p>
            <div className="flex items-center gap-1">
              {aiReviewItems.slice(0, 5).map((item) => (
                <span
                  key={item.fieldId}
                  className="h-[4px] w-[10px] rounded-full bg-violet-400"
                />
              ))}
            </div>
          </div>
          <div className="mt-2 flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold text-[#18221f]">
                {firstAi.label}
              </p>
              <p
                className={`mt-0.5 text-[10px] leading-snug text-[#5c6562] ${
                  expandedAiId === firstAi.fieldId ? '' : 'line-clamp-2'
                }`}
              >
                &ldquo;{firstAi.value}&rdquo;
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setShowAllQuestions(true);
                  onReviewAiItem?.(firstAi);
                }}
                className="rounded-[4px] border border-[#d8d1c4] bg-white px-2 py-1 text-[10px] font-semibold text-[#3b4441] hover:bg-[#faf8f4]"
              >
                Wrong?
              </button>
              <button
                type="button"
                onClick={() => {
                  setExpandedAiId((prev) =>
                    prev === firstAi.fieldId ? null : firstAi.fieldId
                  );
                  onHighlightField?.(firstAi.fieldId);
                }}
                className="rounded-[4px] border border-[#d8d1c4] bg-white px-2 py-1 text-[10px] font-semibold text-[#114239] hover:bg-[#faf8f4]"
              >
                {expandedAiId === firstAi.fieldId ? 'Hide' : 'Read'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Bottom Action Bar: Stop here | Take me there (+ Hide on page) */}
      <div className="flex items-center gap-2">
        {!overlayHidden && typeof onHideOnPage === 'function' ? (
          <button
            type="button"
            onClick={handleHideClick}
            className="h-9 flex-1 rounded-[4px] border border-[#d8d1c4] bg-white px-3 text-[11px] font-semibold text-[#3b4441] hover:bg-[#faf8f4]"
          >
            Hide on page
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStop?.()}
            className="h-9 flex-1 rounded-[4px] border border-[#d8d1c4] bg-white px-3 text-[11px] font-semibold text-[#3b4441] hover:bg-[#faf8f4]"
          >
            Stop here
          </button>
        )}

        <button
          type="button"
          onClick={() => onTakeMeThere?.(nextTarget)}
          className="h-9 flex-[1.35] rounded-[4px] bg-[#114239] px-3 text-[11px] font-semibold text-white hover:bg-[#0d332c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#114239]/40"
        >
          → Take me there
        </button>
      </div>
    </div>
  );
}
