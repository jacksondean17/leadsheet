// Ultimate Guitar import: pure functions over page HTML, shared by the app and tests.
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
const unent = s => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const text = s => unent(s.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
const TYPES = { CRD: 'Chords', TAB: 'Tab', UKE: 'Ukulele', BASS: 'Bass', PRO: 'Pro', PWR: 'Power', VID: 'Video', DRUM: 'Drums' };

function store(html) {
  const m = html.match(/class="js-store"\s+data-content="([^"]*)"/);
  if (!m) return null;
  try { return JSON.parse(unent(m[1])); } catch (e) { return null; }
}

function parseSearch(html) {
  const out = [];
  const st = store(html);
  const res = st && st.store && st.store.page && st.store.page.data && st.store.page.data.results;
  if (Array.isArray(res)) {
    for (const r of res) if (r.tab_url) out.push({ url: r.tab_url, title: r.song_name + (r.version > 1 ? ` (ver ${r.version})` : ''), artist: r.artist_name || '', type: r.type || '', votes: r.votes || 0, rating: r.rating || 0 });
    return out;
  }
  const re = /<article[^>]*data-tab-id="\d+"[^>]*>([\s\S]*?)<\/article>/g;
  let m;
  while ((m = re.exec(html))) {
    const a = m[1];
    const link = a.match(/<a href="(https:\/\/tabs\.ultimate-guitar\.com\/tab\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!link) continue;
    const artist = a.match(/<footer[^>]*>[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/);
    const votes = a.match(/ig-list--rating[^>]*>\s*(\d+)/);
    const stars = (a.match(/ugm-icon__star active/g) || []).length + (a.match(/ugm-icon__star half/g) || []).length / 2;
    const type = a.match(/ugm-list--type">\s*([A-Z]+)/);
    out.push({ url: link[1], title: text(link[2]), artist: artist ? text(artist[1]) : '', type: type ? (TYPES[type[1]] || type[1]) : '', votes: votes ? +votes[1] : 0, rating: stars });
  }
  return out;
}

function parseTab(html) {
  const st = store(html);
  const d = st && st.store && st.store.page && st.store.page.data;
  const raw = d && d.tab_view && d.tab_view.wiki_tab && d.tab_view.wiki_tab.content;
  if (!raw) return null;
  const t = d.tab || {};
  const meta = (d.tab_view && d.tab_view.meta) || {};
  const body = raw.replace(/\r/g, '').replace(/\[\/?tab\]/g, '').replace(/\[ch\]([^\[]*?)\[\/ch\]/g, '$1');
  const capo = typeof meta.capo === 'number' ? meta.capo : parseInt(meta.capo, 10) || 0;
  return { title: t.song_name || '', artist: t.artist_name || '', key: t.tonality_name || '', capo, url: t.tab_url || '', body };
}

module.exports = { UA, parseSearch, parseTab };
