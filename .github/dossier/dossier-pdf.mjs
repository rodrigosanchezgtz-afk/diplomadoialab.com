// Genera dossier/dossier-diplomado-ia-lab.pdf a partir del flipbook (con precio, inicio y horario
// leídos de las landings). Uso: node .github/dossier/dossier-pdf.mjs <url-del-flipbook> <forzar:si|no>
// Solo reescribe el PDF si los datos cambiaron (dossier/datos-pdf.json) o si se fuerza.
import { chromium } from 'playwright';
import fs from 'node:fs';

const [url, forzar] = process.argv.slice(2);
const PDF = 'dossier/dossier-diplomado-ia-lab.pdf';
const DATOS = 'dossier/datos-pdf.json';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForFunction(() => document.documentElement.hasAttribute('data-datos'), null, { timeout: 15000 });
const estado = await page.evaluate(() => document.documentElement.getAttribute('data-datos'));
const datos = await page.evaluate(() => {
  const o = {};
  document.querySelectorAll('[data-d]').forEach(e => { o[e.getAttribute('data-d')] = e.textContent.trim(); });
  return o;
});
console.log('fuente:', estado, JSON.stringify(datos));

if (estado !== 'ok' && forzar !== 'si') {
  console.log('La fuente no respondió: se deja el PDF como está.');
  await browser.close();
  process.exit(0);
}
const antes = fs.existsSync(DATOS) ? fs.readFileSync(DATOS, 'utf8') : '';
const ahora = JSON.stringify(datos, null, 2) + '\n';
if (antes === ahora && forzar !== 'si') {
  console.log('Sin cambios en precio, inicio u horario: no se regenera.');
  await browser.close();
  process.exit(0);
}
await page.emulateMedia({ media: 'print' });
await page.evaluate(() => document.fonts && document.fonts.ready);
await page.pdf({ path: PDF, format: 'A4', printBackground: true, preferCSSPageSize: true });
fs.writeFileSync(DATOS, ahora);
console.log('PDF regenerado.');
await browser.close();
