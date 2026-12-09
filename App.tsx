import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, View, useColorScheme } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { File, Paths } from 'expo-file-system';
import PAGE from './src/page.generated';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ug = require('./src/ug.js');

// react-native-webview's class types don't match React 19's JSX types; the component itself is fine.
const WV = WebView as unknown as React.ComponentType<any>;

const store = new File(Paths.document, 'leadsheet-songs.json');
const ORIGIN = 'https://leadsheet.app/';

async function loadItems(): Promise<unknown[]> {
  try {
    if (store.exists) {
      const j = JSON.parse(await store.text());
      if (Array.isArray(j)) return j;
    }
  } catch (e) {
    console.warn('Could not read saved songs', e);
  }
  return [];
}

async function get(url: string): Promise<string> {
  const r = await fetch(url, { headers: { 'User-Agent': ug.UA, 'Accept-Language': 'en' } });
  if (!r.ok) throw new Error(`Ultimate Guitar answered ${r.status}`);
  return r.text();
}

export default function App() {
  const web = useRef<WebView>(null);
  const items = useRef<unknown[] | null>(null);
  const [ready, setReady] = useState(false);
  const dark = useColorScheme() === 'dark';

  useEffect(() => {
    loadItems().then((x) => { items.current = x; setReady(true); });
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      web.current?.injectJavaScript(
        "window.ReactNativeWebView.postMessage(JSON.stringify({type:'back',handled:!!(window.__back&&window.__back())}));true;"
      );
      return true;
    });
    return () => sub.remove();
  }, []);

  const reply = (id: number, ok: boolean, data: unknown) =>
    web.current?.injectJavaScript(`window.__nativeReply(${id},${ok},${JSON.stringify(data ?? null)});true;`);

  const onMessage = async (e: WebViewMessageEvent) => {
    let m: any;
    try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    switch (m.type) {
      case 'log':
        (m.level === 'error' ? console.error : m.level === 'warn' ? console.warn : console.log)('[page]', m.msg);
        return;
      case 'save':
        items.current = m.items;
        try { await store.write(JSON.stringify(m.items)); } catch (err) { console.error('Saving songs failed', err); }
        return;
      case 'back':
        if (!m.handled) BackHandler.exitApp();
        return;
      case 'search':
        try {
          const html = await get('https://www.ultimate-guitar.com/search.php?search_type=title&value=' + encodeURIComponent(m.q));
          reply(m.id, true, ug.parseSearch(html));
        } catch (err: any) { reply(m.id, false, String(err?.message ?? err)); }
        return;
      case 'tab':
        try {
          if (!/^https:\/\/tabs\.ultimate-guitar\.com\//.test(m.url)) throw new Error('Not an Ultimate Guitar song link');
          reply(m.id, true, ug.parseTab(await get(m.url)));
        } catch (err: any) { reply(m.id, false, String(err?.message ?? err)); }
        return;
    }
  };

  if (!ready) return <View style={{ flex: 1, backgroundColor: '#1b1a18' }} />;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1, backgroundColor: '#1b1a18' }}>
        <WV
          ref={web}
          originWhitelist={['*']}
          source={{ html: PAGE, baseUrl: ORIGIN }}
          injectedJavaScriptBeforeContentLoaded={`window.__INITIAL_ITEMS=${JSON.stringify(items.current ?? [])};true;`}
          onMessage={onMessage}
          domStorageEnabled
          javaScriptEnabled
          setSupportMultipleWindows={false}
          style={{ flex: 1, backgroundColor: dark ? '#121212' : '#ffffff' }}
          onShouldStartLoadWithRequest={(r: { url: string }) => {
            if (r.url.startsWith(ORIGIN) || r.url === 'about:blank' || r.url.startsWith('data:')) return true;
            Linking.openURL(r.url);
            return false;
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
