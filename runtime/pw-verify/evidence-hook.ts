// Copy-paste helper for Playwright fixtures. Captures before/after evidence when EVIDENCE_PHASE is set.
type EvidencePage = {
  screenshot: (opts?: { fullPage?: boolean }) => Promise<Buffer>
}

type EvidenceTestInfo = {
  attach: (name: string, opts: { body: Buffer; contentType: string }) => Promise<void>
}

type EvidenceTestLike = {
  afterEach: (hook: (fixtures: { page: EvidencePage }, testInfo: EvidenceTestInfo) => Promise<void>) => void
}

function getPhase(): 'before' | 'after' | null {
  const phase = process.env.EVIDENCE_PHASE
  return phase === 'before' || phase === 'after' ? phase : null
}

export async function attachEvidenceScreenshot(
  page: EvidencePage,
  testInfo: EvidenceTestInfo,
): Promise<void> {
  const phase = getPhase()
  if (!phase) return
  const body = await page.screenshot({ fullPage: true })
  await testInfo.attach(`evidence-${phase}`, { body, contentType: 'image/png' })
}

export function registerEvidenceHook(test: EvidenceTestLike): void {
  test.afterEach(async ({ page }, testInfo) => {
    await attachEvidenceScreenshot(page, testInfo)
  })
}
