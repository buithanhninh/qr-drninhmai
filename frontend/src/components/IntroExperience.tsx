'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Check, QrCode } from 'lucide-react';
import styles from './IntroExperience.module.css';

type IntroMode = 'play' | 'reduce' | 'skip';
type IntroPhase = 'holding' | 'leaving' | 'removed';

declare global {
  interface Window {
    __QR_INTRO_MODE__?: IntroMode;
    __QR_INTRO_FAILSAFE__?: number;
    __QR_INTRO_STARTED_AT__?: number;
    __QR_INTRO_FORCE_EXIT__?: () => void;
    __QR_INTRO_PREHYDRATION_CLEANUP__?: () => void;
  }
}

// The whole intro (hold + exit) stays under one second and never blocks the page:
// the overlay lets clicks through, any key or tap ends it at once.
const NORMAL_HOLD_MS = 600;
const NORMAL_EXIT_MS = 320;
const QUICK_EXIT_MS = 160;
const REDUCED_HOLD_MS = 0;
const REDUCED_EXIT_MS = 120;

const QR_PATTERN = [
  '111111100101001111111',
  '100000101000101000001',
  '101110101010101011101',
  '101110100011001011101',
  '101110101011001011101',
  '100000101000101000001',
  '111111100101001111111',
  '000000000001000000000',
  '001110000101111010101',
  '011000110100011111100',
  '000111000000000101100',
  '111111100100101100000',
  '010011001111011001001',
  '000000001000110100000',
  '111111100010010100101',
  '100000100001110011010',
  '101110100001011001101',
  '101110101110001100111',
  '101110101010110110011',
  '100000100101111110110',
  '111111100010100010100',
];

/**
 * The pre-hydration script may have made the page inert while the intro shows. The intro must
 * never block typing, so the page is released as soon as this component runs.
 */
function releaseShells() {
  document.body.classList.remove('qr-intro-active');
  document.querySelectorAll<HTMLElement>('[data-qr-intro-lock]').forEach((element) => {
    if (element.getAttribute('data-qr-intro-had-inert') !== '1') element.removeAttribute('inert');
    if (element.getAttribute('data-qr-intro-had-busy') === '1') element.setAttribute('aria-busy', element.getAttribute('data-qr-intro-busy') ?? 'true');
    else element.removeAttribute('aria-busy');
    element.removeAttribute('data-qr-intro-lock');
    element.removeAttribute('data-qr-intro-had-inert');
    element.removeAttribute('data-qr-intro-had-busy');
    element.removeAttribute('data-qr-intro-busy');
  });
}

export function IntroExperience() {
  const [phase, setPhase] = useState<IntroPhase>('holding');
  const introRef = useRef<HTMLDivElement>(null);
  const exitRef = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const root = document.documentElement;
    const mode = window.__QR_INTRO_MODE__ ?? (root.dataset.qrIntro as IntroMode | undefined) ?? 'skip';

    root.dataset.qrIntro = mode;
    releaseShells();
    if (mode === 'skip') return;

    let holdTimer = 0;
    let removeTimer = 0;
    let settled = false;
    let cleaned = false;

    const removeListeners = () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('pageshow', handlePageShow);
    };

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      window.clearTimeout(holdTimer);
      window.clearTimeout(removeTimer);
      window.__QR_INTRO_PREHYDRATION_CLEANUP__?.();
      removeListeners();
      releaseShells();
      exitRef.current = () => {};
      delete window.__QR_INTRO_FORCE_EXIT__;
      delete window.__QR_INTRO_PREHYDRATION_CLEANUP__;
    };

    const complete = () => {
      cleanup();
      window.__QR_INTRO_MODE__ = 'skip';
      root.dataset.qrIntro = 'skip';
      setPhase('removed');
    };

    const beginExit = (exitDuration: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(holdTimer);
      introRef.current?.style.setProperty('--intro-exit-duration', `${exitDuration}ms`);
      setPhase('leaving');
      releaseShells();
      removeTimer = window.setTimeout(complete, exitDuration);
    };

    // Any key or tap ends the intro immediately; the event still reaches the page.
    function handleKeyDown() {
      beginExit(0);
    }

    function handlePointerDown() {
      beginExit(0);
    }

    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) beginExit(0);
    }

    exitRef.current = () => beginExit(QUICK_EXIT_MS);
    window.__QR_INTRO_FORCE_EXIT__ = () => beginExit(0);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('pageshow', handlePageShow);

    const totalDuration = mode === 'reduce'
      ? REDUCED_HOLD_MS + REDUCED_EXIT_MS
      : NORMAL_HOLD_MS + NORMAL_EXIT_MS;
    const exitDuration = mode === 'reduce' ? REDUCED_EXIT_MS : NORMAL_EXIT_MS;
    const exitAt = totalDuration - exitDuration;
    const elapsed = Math.max(0, performance.now() - (window.__QR_INTRO_STARTED_AT__ ?? performance.now()));

    if (elapsed >= exitAt) beginExit(Math.max(0, totalDuration - elapsed));
    else holdTimer = window.setTimeout(() => beginExit(exitDuration), exitAt - elapsed);

    return cleanup;
  }, []);

  const handleSkip = useCallback(() => {
    exitRef.current();
  }, []);

  if (phase === 'removed') return null;

  return (
    <div
      ref={introRef}
      className={`${styles.intro} ${phase === 'leaving' ? styles.leaving : ''}`}
      data-testid="payload-pattern-intro"
      data-intro-phase={phase}
      aria-hidden="true"
    >
      <div className={`${styles.curtain} ${styles.curtainStart}`} aria-hidden="true" />
      <div className={`${styles.curtain} ${styles.curtainEnd}`} aria-hidden="true" />

      <div className={styles.stage} aria-hidden="true">
        <header className={styles.brandBar}>
          <div className={styles.brand}>
            <span className={styles.brandIcon}><QrCode /></span>
            <span>QR.<strong>DrNinhMai</strong></span>
          </div>
          <span className={styles.sessionLabel}>Mở đầu một lần mỗi phiên</span>
        </header>

        <div className={styles.composition}>
          <section className={styles.payloadSide}>
            <div className={styles.eyebrow}>Payload → Pattern</div>
            <div className={styles.statement}>
              Dữ liệu vào.
              <span>Mã QR sẵn sàng.</span>
            </div>
            <p className={styles.supportingCopy}>Mọi liên kết, danh thiếp và kết nối được nén thành một điểm chạm chính xác.</p>

            <div className={styles.dataLanes}>
              <div className={styles.dataLane}>
                <span>URL</span>
                <code>qr.drninhmai.io.vn</code>
                <i />
              </div>
              <div className={styles.dataLane}>
                <span>vCard</span>
                <code>contact://verified</code>
                <i />
              </div>
              <div className={styles.dataLane}>
                <span>Wi-Fi</span>
                <code>network://secured</code>
                <i />
              </div>
            </div>
          </section>

          <section className={styles.patternSide}>
            <div className={styles.patternCard}>
              <div className={styles.cardHeader}>
                <span>payload://ready</span>
                <span className={styles.liveState}><i /> trực tiếp</span>
              </div>

              <div className={styles.matrixShell}>
                <svg className={styles.matrix} viewBox="0 0 21 21" role="presentation">
                  {QR_PATTERN.flatMap((row, rowIndex) =>
                    Array.from(row).map((cell, columnIndex) => {
                      if (cell !== '1') return null;
                      const delay = 60 + ((rowIndex * 13 + columnIndex * 7) % 15) * 16;
                      return (
                        <rect
                          key={`${rowIndex}-${columnIndex}`}
                          className={styles.module}
                          x={columnIndex + 0.08}
                          y={rowIndex + 0.08}
                          width="0.84"
                          height="0.84"
                          rx="0.18"
                          style={{ animationDelay: `${delay}ms` } as CSSProperties}
                        />
                      );
                    }),
                  )}
                </svg>
                <div className={styles.scanLine} />
                <div className={styles.cornerLabel}>QR / 01</div>
              </div>

              <div className={styles.verification}>
                <span><Check /></span>
                <div>
                  <strong>Đã xác minh</strong>
                  <small>Sẵn sàng tạo mã</small>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className={styles.handoffLine}>
          <span>01</span>
          <i />
          <span>Tạo mã ngay</span>
        </div>
      </div>

      <button type="button" data-qr-intro-skip className={styles.skip} onClick={handleSkip} tabIndex={-1} aria-label="Bỏ qua phần mở đầu">
        Bỏ qua <span aria-hidden="true">↗</span>
      </button>
    </div>
  );
}
