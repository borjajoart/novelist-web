import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

for (const colorScheme of /** @type {const} */ (['light', 'dark'])) {
  test(`sin problemas de accesibilidad (tema ${colorScheme === 'light' ? 'claro' : 'oscuro'})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/');
    // Abrir las preguntas para analizar también su contenido.
    for (const d of await page.locator('details').all()) await d.evaluate((el) => el.setAttribute('open', ''));
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
}

test('estructura: un h1, encabezados en orden y textos alternativos', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveCount(1);
  const levels = await page.locator('h1, h2, h3').evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
  for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
  for (const img of await page.locator('img').all()) expect(await img.getAttribute('alt')).not.toBeNull();
});

test('el enlace «Saltar al contenido» es lo primero al tabular', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Sin teclado en móvil');
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Saltar al contenido' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#contenido$/);
});

test('todas las imágenes, PDF y enlaces internos existen', async ({ page, request }) => {
  await page.goto('/');
  const urls = await page.evaluate(() => [
    ...new Set(
      [...document.querySelectorAll('img[src], a[href], link[href], script[src]')]
        .map((el) => el.getAttribute('src') ?? el.getAttribute('href') ?? '')
        .filter((u) => u && !u.startsWith('#') && !u.startsWith('http')),
    ),
  ]);
  expect(urls.length).toBeGreaterThan(10);
  for (const url of urls) expect((await request.get(url)).status(), url).toBe(200);
  for (const id of await page.locator('a[href^="#"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
    if (id !== '#') await expect(page.locator(id), id).toHaveCount(1);
  }
});

test('los instaladores apuntan a la versión publicada', async ({ page }) => {
  await page.goto('/');
  const links = page.locator('.descarga:not([data-sistema="tableta"]) a.boton');
  await expect(links).toHaveCount(3);
  for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
    expect(href).toMatch(/^https:\/\/github\.com\/borjajoart\/novelist-web\/releases\/download\/v\d+\.\d+\.\d+\//);
  }
  await expect(page.locator('body')).not.toContainText(/TAMANO_/);
});

test('destaca la descarga del sistema del visitante', async ({ browser }) => {
  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36',
  });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.descarga--recomendada')).toHaveAttribute('data-sistema', 'mac');
  await expect(page.locator('#boton-principal')).toHaveText('Descargar para Mac');
  await context.close();
});

test('en un iPad ofrece instalar la tableta y no la descarga de Mac', async ({ browser }) => {
  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
    hasTouch: true,
  });
  await context.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }));
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.descarga--recomendada')).toHaveAttribute('data-sistema', 'tableta');
  await page.getByRole('link', { name: 'Instalar en la tableta' }).first().click();
  await expect(page.getByRole('heading', { name: 'Instálala antes de escribir' })).toBeInViewport();
  await context.close();
});

test('en un móvil no se destaca ninguna descarga', async ({ browser }) => {
  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.descarga--recomendada')).toHaveCount(0);
  await context.close();
});

test('sin desplazamiento horizontal en ningún ancho', async ({ page }) => {
  for (const width of [320, 390, 820, 1024, 1180, 1300, 1440]) {
    await page.setViewportSize({ width, height: 640 });
    await page.goto('/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `a ${width}px`).toBeLessThanOrEqual(0);
  }
});

test('sin errores en la consola', async ({ page }) => {
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});

test('las fuentes propias cargan y las marcas de la muestra aparecen al llegar a ella', async ({ page }) => {
  await page.goto('/');
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [document.fonts.check('800 48px "Alegreya Sans"'), document.fonts.check('20px Alegreya')];
  });
  expect(loaded).toEqual([true, true]);
  const sample = page.locator('.muestra');
  await sample.scrollIntoViewIfNeeded();
  await expect(sample).not.toHaveClass(/muestra--pendiente/);
});

test('en la ventana de ejemplo se escribe, se cambia de tema y se destaca el párrafo', async ({ page }) => {
  await page.goto('/');
  const paper = page.getByRole('textbox', { name: 'Escena de ejemplo' });
  await expect(page.locator('#demo-palabras')).toHaveText('67 palabras');
  await paper.locator('p').last().click();
  await page.keyboard.press('Control+End');
  await page.keyboard.type(' Y sonrió.');
  await expect(page.locator('#demo-palabras')).toHaveText('69 palabras');
  await page.getByLabel('Modo concentración').check();
  await expect(paper.locator('p').last()).toHaveCSS('opacity', '1');
  await expect(paper.locator('p').first()).toHaveCSS('opacity', '0.3');
  await page.getByRole('radio', { name: 'Sepia' }).check();
  await expect(paper).toHaveCSS('background-color', 'rgb(246, 238, 221)');
});

test('todos los temas de la ventana de ejemplo tienen contraste suficiente', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const theme of await page.locator('.temas input').all()) {
    await theme.check();
    const { violations } = await new AxeBuilder({ page }).include('#demo').withRules(['color-contrast']).analyze();
    expect(violations.flatMap((v) => v.nodes.map((n) => n.failureSummary))).toEqual([]);
  }
});

test('las escenas se ordenan como se leen o como ocurren, y las vistas se alternan', async ({ page }) => {
  await page.goto('/');
  const first = page.locator('.escena h3').first();
  await expect(first).toHaveText('Prólogo');
  await page.getByRole('radio', { name: 'Como ocurre' }).check();
  await expect(first).toHaveText('Cartas sin remitente');
  const dates = await page.locator('.escena time').evaluateAll((ts) => ts.map((t) => t.dateTime));
  expect(dates).toEqual([...dates].sort());
  await page.getByRole('radio', { name: 'Como se lee' }).check();
  await expect(first).toHaveText('Prólogo');
  for (const [name, id] of [
    ['Esquema', 'esquema'],
    ['Línea de tiempo', 'tiempo'],
    ['Búsqueda', 'busqueda'],
  ]) {
    await page.getByRole('radio', { name }).check();
    await expect(page.locator('.vista:visible')).toHaveCount(1);
    await expect(page.locator(`.vista--${id}`)).toBeVisible();
  }
});

test('sin JavaScript la muestra ya está marcada y las descargas funcionan', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.muestra')).not.toHaveClass(/muestra--pendiente/);
  await expect(page.locator('.descarga a.boton')).toHaveCount(4);
  await context.close();
});

for (const [enlace, titulo] of [
  ['Privacidad', 'Privacidad'],
  ['Condiciones de uso', 'Condiciones de uso'],
]) {
  test(`la página «${titulo}» se abre desde la portada y es accesible`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await page.getByRole('link', { name: enlace, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('los textos legales no tienen huecos sin rellenar y enlazan las licencias', async ({ page }) => {
  for (const pagina of ['/privacidad.html', '/condiciones.html']) {
    await page.goto(pagina);
    await expect.soft(page.locator('main')).not.toContainText(/\[(NOMBRE|CORREO)\]/);
  }
  for (const enlace of await page.locator('main a[href$=".txt"]').all()) {
    const respuesta = await page.request.get(new URL(await enlace.getAttribute('href'), page.url()).href);
    expect(respuesta.ok()).toBe(true);
  }
});

test('la versión de tableta arranca con su almacenamiento y sin errores', async ({ page }) => {
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/app/');
  await page.getByRole('button', { name: 'Seguir en el navegador' }).click();
  await expect(page.getByRole('button', { name: 'Nuevo proyecto' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Google Drive…' })).toBeVisible();
  expect(errors).toEqual([]);
});
