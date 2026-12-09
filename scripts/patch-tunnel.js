// Makes Expo's tunnel connect through HTTPS_PROXY when one is set (needed in sandboxed
// cloud containers whose only route out is a proxy). Runs after every npm install.
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'node_modules', 'expo', 'node_modules', '@expo', 'ws-tunnel', 'build', 'index.js');
if (!fs.existsSync(file)) { console.log('[patch-tunnel] ws-tunnel not found, skipping'); process.exit(0); }
let s = fs.readFileSync(file, 'utf8');
const MARK = '/*proxy-patch*/';
if (s.includes(MARK)) { console.log('[patch-tunnel] already patched'); process.exit(0); }
const from = 'const t=new n.WebSocket(e,{';
if (!s.includes(from)) { console.warn('[patch-tunnel] tunnel code changed; patch not applied'); process.exit(0); }
s = s.replace(from, MARK + 'const __p=process.env.HTTPS_PROXY||process.env.https_proxy;const __local=/^wss?:\\/\\/(localhost|127\\.)/.test(String(e));' +
  'const t=new n.WebSocket(e,{...(__p&&!__local?{agent:new (require(' + JSON.stringify(require.resolve('https-proxy-agent')) + ').HttpsProxyAgent)(__p)}:{}),');
fs.writeFileSync(file, s);
console.log('[patch-tunnel] patched');
