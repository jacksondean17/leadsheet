// Bundles web/index.html into a JS module the app can load. `--watch` rebuilds on every save,
// which makes Metro live-reload the app on the phone.
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '..', 'web', 'index.html');
const out = path.join(__dirname, '..', 'src', 'page.generated.ts');
function build() {
  const html = fs.readFileSync(src, 'utf8');
  fs.writeFileSync(out, '// Generated from web/index.html by scripts/build-page.js. Do not edit.\nexport default ' + JSON.stringify(html) + ';\n');
  console.log(`[page] built ${(html.length / 1024).toFixed(0)} KB at ${new Date().toLocaleTimeString()}`);
}
build();
if (process.argv.includes('--watch')) fs.watchFile(src, { interval: 300 }, build);
