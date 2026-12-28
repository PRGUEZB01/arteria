// node capturar.cjs CARPETA obra-031 …  Necesita Playwright.
const { chromium } = require('playwright');
const [carpeta, ...obras] = process.argv.slice(2);
(async () => {
  const navegador = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pagina = await navegador.newPage({ viewport: { width: 432, height: 900 }, deviceScaleFactor: 2 });
  for (const obra of obras) {
    await pagina.goto(`http://localhost:8124/index.html?obra=${obra}`);
    await pagina.waitForFunction('window.listo');
    const [width, height] = await pagina.evaluate('window.listo');
    await pagina.screenshot({ path: `${carpeta}/${obra}.png`, omitBackground: true, clip: { x: 0, y: 0, width, height } });
  }
  await navegador.close();
})();
