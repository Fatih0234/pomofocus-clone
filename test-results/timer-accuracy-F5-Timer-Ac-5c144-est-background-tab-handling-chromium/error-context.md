# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: timer-accuracy.spec.ts >> F5: Timer Accuracy Stress Test >> background tab handling
- Location: e2e/timer-accuracy.spec.ts:117:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('button:has-text("START")')

```

# Page snapshot

```yaml
- main [ref=e3]:
  - status [ref=e4]
  - generic [ref=e5]:
    - generic [ref=e6]:
      - paragraph [ref=e7]: Pomofocus clone
      - heading "Focus foundation" [level=1] [ref=e8]
      - paragraph [ref=e9]: Friday, April 3
    - generic [ref=e10]:
      - button "Reports" [ref=e11]
      - button "Open settings" [ref=e12]:
        - img [ref=e13]
      - generic [ref=e16]:
        - img [ref=e17]
        - text: Ready to focus
  - generic [ref=e19]:
    - generic [ref=e20]:
      - paragraph [ref=e21]: Focus time
      - generic [ref=e22]:
        - generic [ref=e23]: "25"
        - generic [ref=e24]: ":"
        - generic [ref=e25]: "00"
      - paragraph [ref=e26]: Scaffold complete. Timer behavior comes next.
    - complementary [ref=e27]:
      - paragraph [ref=e28]: Starter controls
      - radiogroup "Timer mode selector" [ref=e29]:
        - radio "Focus" [checked] [ref=e30]
        - radio "Short break" [ref=e31]
        - radio "Long break" [ref=e32]
      - generic [ref=e33]:
        - paragraph [ref=e34]:
          - img [ref=e35]
          - text: Vite + React + TypeScript
        - paragraph [ref=e38]:
          - img [ref=e39]
          - text: Tailwind configured
        - paragraph [ref=e42]:
          - img [ref=e43]
          - text: Zustand ready for timer state
```

# Test source

```ts
  25  | }
  26  | 
  27  | /**
  28  |  * Setup timer with custom duration via localStorage
  29  |  * Uses 'paused' status so timer loads with custom duration
  30  |  */
  31  | async function setupTestTimer(page: Page, durationSeconds: number): Promise<void> {
  32  |   const now = Date.now();
  33  |   const backup: TimerBackup = {
  34  |     remainingSeconds: durationSeconds,
  35  |     totalSeconds: durationSeconds,
  36  |     status: 'paused', // Use paused so timer loads with our custom duration
  37  |     startTime: now,
  38  |     pausedAt: now,
  39  |     updatedAt: now,
  40  |     sessionStartTime: null,
  41  |   };
  42  | 
  43  |   await page.addInitScript((backupData) => {
  44  |     localStorage.setItem('pomofocus-timer-backup', JSON.stringify(backupData));
  45  |   }, backup);
  46  | }
  47  | 
  48  | /**
  49  |  * Get current timer display value
  50  |  */
  51  | async function getTimerDisplay(page: Page): Promise<string> {
  52  |   return await page.locator('text=/^\\d{2}:\\d{2}$/').first().textContent() || '';
  53  | }
  54  | 
  55  | /**
  56  |  * Parse time string (MM:SS) to seconds
  57  |  */
  58  | function parseTimeToSeconds(timeStr: string): number {
  59  |   const [minutes, seconds] = timeStr.split(':').map(Number);
  60  |   return minutes * 60 + seconds;
  61  | }
  62  | 
  63  | test.describe('F5: Timer Accuracy Stress Test', () => {
  64  |   test.beforeEach(async ({ page }) => {
  65  |     await page.goto('/');
  66  |     // Wait for app to load
  67  |     await page.waitForSelector('text=/^\\d{2}:\\d{2}$/', { timeout: 5000 });
  68  |   });
  69  | 
  70  |   test('60-second accuracy test', async ({ page }) => {
  71  |     // Setup: Configure 60-second timer
  72  |     await setupTestTimer(page, TEST_DURATION_SECONDS);
  73  |     await page.reload();
  74  |     await page.waitForSelector('text=/^\\d{2}:\\d{2}$/', { timeout: 5000 });
  75  | 
  76  |     // Verify initial state shows 01:00
  77  |     const initialDisplay = await getTimerDisplay(page);
  78  |     expect(initialDisplay).toBe('01:00');
  79  | 
  80  |     // Record start time
  81  |     const testStartTime = Date.now();
  82  | 
  83  |     // Start the timer
  84  |     await page.click('button:has-text("START")');
  85  | 
  86  |     // Wait for 60 seconds
  87  |     await page.waitForTimeout(TEST_DURATION_SECONDS * 1000);
  88  | 
  89  |     // Record end time
  90  |     const testEndTime = Date.now();
  91  |     const actualElapsedMs = testEndTime - testStartTime;
  92  |     const actualElapsedSeconds = actualElapsedMs / 1000;
  93  | 
  94  |     // Get final timer display
  95  |     const finalDisplay = await getTimerDisplay(page);
  96  |     const finalSeconds = parseTimeToSeconds(finalDisplay);
  97  | 
  98  |     // Calculate drift
  99  |     const expectedRemaining = Math.max(0, TEST_DURATION_SECONDS - actualElapsedSeconds);
  100 |     const driftSeconds = Math.abs(finalSeconds - expectedRemaining);
  101 | 
  102 |     // Log results
  103 |     console.log('\n=== 60-Second Accuracy Test Results ===');
  104 |     console.log(`Actual elapsed time: ${actualElapsedSeconds.toFixed(2)}s`);
  105 |     console.log(`Final timer display: ${finalDisplay} (${finalSeconds}s)`);
  106 |     console.log(`Expected remaining: ${expectedRemaining.toFixed(2)}s`);
  107 |     console.log(`Drift: ${driftSeconds.toFixed(2)}s`);
  108 |     console.log(`Drift tolerance: ${DRIFT_TOLERANCE_SECONDS}s`);
  109 |     console.log(`Result: ${driftSeconds <= DRIFT_TOLERANCE_SECONDS ? 'PASS' : 'FAIL'}`);
  110 |     console.log('=====================================\n');
  111 | 
  112 |     // Assert: Timer should show 00:00 or very close
  113 |     expect(finalSeconds).toBeLessThanOrEqual(DRIFT_TOLERANCE_SECONDS);
  114 |     expect(driftSeconds).toBeLessThanOrEqual(DRIFT_TOLERANCE_SECONDS);
  115 |   });
  116 | 
  117 |   test('background tab handling', async ({ page, context }) => {
  118 |     // Setup: Configure 30-second timer for faster test
  119 |     const shortDuration = 30;
  120 |     await setupTestTimer(page, shortDuration);
  121 |     await page.reload();
  122 |     await page.waitForSelector('text=/^\\d{2}:\\d{2}$/', { timeout: 5000 });
  123 | 
  124 |     // Start timer
> 125 |     await page.click('button:has-text("START")');
      |                ^ Error: page.click: Test timeout of 30000ms exceeded.
  126 | 
  127 |     // Wait 5 seconds
  128 |     await page.waitForTimeout(5000);
  129 | 
  130 |     // Get time before hiding
  131 |     const beforeHideDisplay = await getTimerDisplay(page);
  132 |     const beforeHideSeconds = parseTimeToSeconds(beforeHideDisplay);
  133 | 
  134 |     // Simulate background tab by dispatching visibilitychange event
  135 |     await page.evaluate(() => {
  136 |       Object.defineProperty(document, 'hidden', {
  137 |         value: true,
  138 |         writable: true,
  139 |         configurable: true,
  140 |       });
  141 |       document.dispatchEvent(new Event('visibilitychange'));
  142 |     });
  143 | 
  144 |     // Wait 5 seconds while "hidden"
  145 |     await page.waitForTimeout(5000);
  146 | 
  147 |     // Restore visibility
  148 |     await page.evaluate(() => {
  149 |       Object.defineProperty(document, 'hidden', {
  150 |         value: false,
  151 |         writable: true,
  152 |         configurable: true,
  153 |       });
  154 |       document.dispatchEvent(new Event('visibilitychange'));
  155 |     });
  156 | 
  157 |     // Wait a moment for timer to sync
  158 |     await page.waitForTimeout(500);
  159 | 
  160 |     // Get time after showing
  161 |     const afterShowDisplay = await getTimerDisplay(page);
  162 |     const afterShowSeconds = parseTimeToSeconds(afterShowDisplay);
  163 | 
  164 |     // Calculate expected: Should have counted down ~5 seconds (not 10)
  165 |     // because timer pauses when hidden
  166 |     const expectedSeconds = beforeHideSeconds - 5; // Only ~5s passed while visible
  167 |     const drift = Math.abs(afterShowSeconds - expectedSeconds);
  168 | 
  169 |     console.log('\n=== Background Tab Test Results ===');
  170 |     console.log(`Before hide: ${beforeHideDisplay} (${beforeHideSeconds}s)`);
  171 |     console.log(`After show: ${afterShowDisplay} (${afterShowSeconds}s)`);
  172 |     console.log(`Expected (with pause): ~${expectedSeconds}s`);
  173 |     console.log(`Drift: ${drift.toFixed(2)}s`);
  174 |     console.log(`Result: ${drift <= DRIFT_TOLERANCE_SECONDS ? 'PASS' : 'FAIL'}`);
  175 |     console.log('===================================\n');
  176 | 
  177 |     // The timer should have paused while hidden, so it should only have
  178 |     // decreased by ~5 seconds, not 10
  179 |     expect(drift).toBeLessThanOrEqual(DRIFT_TOLERANCE_SECONDS);
  180 |   });
  181 | 
  182 |   test('timer recovery after page reload', async ({ page }) => {
  183 |     // Setup: Configure 45-second timer
  184 |     const duration = 45;
  185 |     await setupTestTimer(page, duration);
  186 |     await page.reload();
  187 |     await page.waitForSelector('text=/^\\d{2}:\\d{2}$/', { timeout: 5000 });
  188 | 
  189 |     // Start timer
  190 |     await page.click('button:has-text("START")');
  191 | 
  192 |     // Wait 10 seconds
  193 |     await page.waitForTimeout(10000);
  194 | 
  195 |     // Get time before reload
  196 |     const beforeReloadDisplay = await getTimerDisplay(page);
  197 |     const beforeReloadSeconds = parseTimeToSeconds(beforeReloadDisplay);
  198 | 
  199 |     // Reload page
  200 |     await page.reload();
  201 |     await page.waitForSelector('text=/^\\d{2}:\\d{2}$/', { timeout: 5000 });
  202 | 
  203 |     // Wait a moment for recovery
  204 |     await page.waitForTimeout(500);
  205 | 
  206 |     // Get time after reload
  207 |     const afterReloadDisplay = await getTimerDisplay(page);
  208 |     const afterReloadSeconds = parseTimeToSeconds(afterReloadDisplay);
  209 | 
  210 |     // Calculate drift - should have continued counting while away
  211 |     const expectedSeconds = beforeReloadSeconds - 2; // ~2s for reload
  212 |     const drift = Math.abs(afterReloadSeconds - expectedSeconds);
  213 | 
  214 |     console.log('\n=== Recovery Test Results ===');
  215 |     console.log(`Before reload: ${beforeReloadDisplay} (${beforeReloadSeconds}s)`);
  216 |     console.log(`After reload: ${afterReloadDisplay} (${afterReloadSeconds}s)`);
  217 |     console.log(`Expected: ~${expectedSeconds}s`);
  218 |     console.log(`Drift: ${drift.toFixed(2)}s`);
  219 |     console.log(`Result: ${drift <= DRIFT_TOLERANCE_SECONDS ? 'PASS' : 'FAIL'}`);
  220 |     console.log('=============================\n');
  221 | 
  222 |     expect(drift).toBeLessThanOrEqual(DRIFT_TOLERANCE_SECONDS);
  223 |   });
  224 | });
  225 | 
```