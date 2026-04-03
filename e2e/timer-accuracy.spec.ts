import { test, expect, type Page } from '@playwright/test';

/**
 * F5: Timer Accuracy Stress Test
 * 
 * This test verifies:
 * 1. Timer uses Date.now() diff mechanism (verified by code review)
 * 2. 60-second countdown accuracy
 * 3. Background tab handling via Page Visibility API
 * 4. Drift calculation (< 3 seconds tolerance)
 */

// Test configuration
const TEST_DURATION_SECONDS = 60;
const DRIFT_TOLERANCE_SECONDS = 3;

interface TimerBackup {
  remainingSeconds: number;
  totalSeconds: number;
  status: 'idle' | 'running' | 'paused';
  startTime: number | null;
  pausedAt: number | null;
  updatedAt: number;
  sessionStartTime: number | null;
}

/**
 * Setup timer with custom duration via localStorage
 * Uses 'paused' status so timer loads with custom duration
 */
async function setupTestTimer(page: Page, durationSeconds: number): Promise<void> {
  const now = Date.now();
  const backup: TimerBackup = {
    remainingSeconds: durationSeconds,
    totalSeconds: durationSeconds,
    status: 'paused', // Use paused so timer loads with our custom duration
    startTime: now,
    pausedAt: now,
    updatedAt: now,
    sessionStartTime: null,
  };

  await page.addInitScript((backupData) => {
    localStorage.setItem('pomofocus-timer-backup', JSON.stringify(backupData));
  }, backup);
}

/**
 * Get current timer display value
 */
async function getTimerDisplay(page: Page): Promise<string> {
  return await page.locator('text=/^\\d{2}:\\d{2}$/').first().textContent() || '';
}

/**
 * Parse time string (MM:SS) to seconds
 */
function parseTimeToSeconds(timeStr: string): number {
  const [minutes, seconds] = timeStr.split(':').map(Number);
  return minutes * 60 + seconds;
}

test.describe('F5: Timer Accuracy Stress Test', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for app to load
    await page.waitForSelector('text=/^\\d{2}:\\d{2}$/', { timeout: 5000 });
  });

  test('60-second accuracy test', async ({ page }) => {
    // Setup: Configure 60-second timer
    await setupTestTimer(page, TEST_DURATION_SECONDS);
    await page.reload();
    await page.waitForSelector('text=/^\\d{2}:\\d{2}$/', { timeout: 5000 });

    // Verify initial state shows 01:00
    const initialDisplay = await getTimerDisplay(page);
    expect(initialDisplay).toBe('01:00');

    // Record start time
    const testStartTime = Date.now();

    // Start the timer
    await page.click('button:has-text("START")');

    // Wait for 60 seconds
    await page.waitForTimeout(TEST_DURATION_SECONDS * 1000);

    // Record end time
    const testEndTime = Date.now();
    const actualElapsedMs = testEndTime - testStartTime;
    const actualElapsedSeconds = actualElapsedMs / 1000;

    // Get final timer display
    const finalDisplay = await getTimerDisplay(page);
    const finalSeconds = parseTimeToSeconds(finalDisplay);

    // Calculate drift
    const expectedRemaining = Math.max(0, TEST_DURATION_SECONDS - actualElapsedSeconds);
    const driftSeconds = Math.abs(finalSeconds - expectedRemaining);

    // Log results
    console.log('\n=== 60-Second Accuracy Test Results ===');
    console.log(`Actual elapsed time: ${actualElapsedSeconds.toFixed(2)}s`);
    console.log(`Final timer display: ${finalDisplay} (${finalSeconds}s)`);
    console.log(`Expected remaining: ${expectedRemaining.toFixed(2)}s`);
    console.log(`Drift: ${driftSeconds.toFixed(2)}s`);
    console.log(`Drift tolerance: ${DRIFT_TOLERANCE_SECONDS}s`);
    console.log(`Result: ${driftSeconds <= DRIFT_TOLERANCE_SECONDS ? 'PASS' : 'FAIL'}`);
    console.log('=====================================\n');

    // Assert: Timer should show 00:00 or very close
    expect(finalSeconds).toBeLessThanOrEqual(DRIFT_TOLERANCE_SECONDS);
    expect(driftSeconds).toBeLessThanOrEqual(DRIFT_TOLERANCE_SECONDS);
  });

  test('background tab handling', async ({ page, context }) => {
    // Setup: Configure 30-second timer for faster test
    const shortDuration = 30;
    await setupTestTimer(page, shortDuration);
    await page.reload();
    await page.waitForSelector('text=/^\\d{2}:\\d{2}$/', { timeout: 5000 });

    // Start timer
    await page.click('button:has-text("START")');

    // Wait 5 seconds
    await page.waitForTimeout(5000);

    // Get time before hiding
    const beforeHideDisplay = await getTimerDisplay(page);
    const beforeHideSeconds = parseTimeToSeconds(beforeHideDisplay);

    // Simulate background tab by dispatching visibilitychange event
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', {
        value: true,
        writable: true,
        configurable: true,
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    // Wait 5 seconds while "hidden"
    await page.waitForTimeout(5000);

    // Restore visibility
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', {
        value: false,
        writable: true,
        configurable: true,
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    // Wait a moment for timer to sync
    await page.waitForTimeout(500);

    // Get time after showing
    const afterShowDisplay = await getTimerDisplay(page);
    const afterShowSeconds = parseTimeToSeconds(afterShowDisplay);

    // Calculate expected: Should have counted down ~5 seconds (not 10)
    // because timer pauses when hidden
    const expectedSeconds = beforeHideSeconds - 5; // Only ~5s passed while visible
    const drift = Math.abs(afterShowSeconds - expectedSeconds);

    console.log('\n=== Background Tab Test Results ===');
    console.log(`Before hide: ${beforeHideDisplay} (${beforeHideSeconds}s)`);
    console.log(`After show: ${afterShowDisplay} (${afterShowSeconds}s)`);
    console.log(`Expected (with pause): ~${expectedSeconds}s`);
    console.log(`Drift: ${drift.toFixed(2)}s`);
    console.log(`Result: ${drift <= DRIFT_TOLERANCE_SECONDS ? 'PASS' : 'FAIL'}`);
    console.log('===================================\n');

    // The timer should have paused while hidden, so it should only have
    // decreased by ~5 seconds, not 10
    expect(drift).toBeLessThanOrEqual(DRIFT_TOLERANCE_SECONDS);
  });

  test('timer recovery after page reload', async ({ page }) => {
    // Setup: Configure 45-second timer
    const duration = 45;
    await setupTestTimer(page, duration);
    await page.reload();
    await page.waitForSelector('text=/^\\d{2}:\\d{2}$/', { timeout: 5000 });

    // Start timer
    await page.click('button:has-text("START")');

    // Wait 10 seconds
    await page.waitForTimeout(10000);

    // Get time before reload
    const beforeReloadDisplay = await getTimerDisplay(page);
    const beforeReloadSeconds = parseTimeToSeconds(beforeReloadDisplay);

    // Reload page
    await page.reload();
    await page.waitForSelector('text=/^\\d{2}:\\d{2}$/', { timeout: 5000 });

    // Wait a moment for recovery
    await page.waitForTimeout(500);

    // Get time after reload
    const afterReloadDisplay = await getTimerDisplay(page);
    const afterReloadSeconds = parseTimeToSeconds(afterReloadDisplay);

    // Calculate drift - should have continued counting while away
    const expectedSeconds = beforeReloadSeconds - 2; // ~2s for reload
    const drift = Math.abs(afterReloadSeconds - expectedSeconds);

    console.log('\n=== Recovery Test Results ===');
    console.log(`Before reload: ${beforeReloadDisplay} (${beforeReloadSeconds}s)`);
    console.log(`After reload: ${afterReloadDisplay} (${afterReloadSeconds}s)`);
    console.log(`Expected: ~${expectedSeconds}s`);
    console.log(`Drift: ${drift.toFixed(2)}s`);
    console.log(`Result: ${drift <= DRIFT_TOLERANCE_SECONDS ? 'PASS' : 'FAIL'}`);
    console.log('=============================\n');

    expect(drift).toBeLessThanOrEqual(DRIFT_TOLERANCE_SECONDS);
  });
});
