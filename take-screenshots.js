const { chromium } = require('/home/ubuntu/node_modules/playwright');

const shots = [
  { name: '1-start.png', query: '?shot=start&seed=1' },
  { name: '2-play.png', query: '?shot=play&seed=1' },
  { name: '3-season.png', query: '?shot=season&seed=1' },
  { name: '4-end.png', query: '?shot=end&seed=1' },
];

async function main() {
  const executablePath = '/home/ubuntu/.cache/ms-playwright/chromium-1148/chrome-linux/chrome';
  const browser = await chromium.launch({ headless: true, executablePath });
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1280, height: 720 });

  page.on('console', msg => console.log('BROWSER:', msg.text()));
  page.on('pageerror', err => console.error('PAGE ERROR:', err.message));

  for (const shot of shots) {
    console.log(`Capturing ${shot.name}...`);
    await page.goto(`http://localhost:8080/${shot.query}`, { waitUntil: 'networkidle' });
    // Wait for the game to signal it's ready for the shot
    await page.waitForFunction(() => window.__shotReady === true, { timeout: 30000 });
    
    // Debug: log state
    const state = await page.evaluate(() => ({
      screen: window.world?.state?.screen,
      day: window.world?.state?.day,
      coins: window.world?.state?.coins,
    }));
    console.log('State:', state);
    
    await page.screenshot({ path: `/home/ubuntu/makefun-best-gardening-game-20261201-2200/screenshots/${shot.name}` });
    console.log(`Saved ${shot.name}`);
  }

  await browser.close();
  console.log('All screenshots captured.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
