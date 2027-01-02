const SAL="wi6LBu3b7eFbpMTB9pRsdQ==",VAPID="BMbYoqrer1MggrDaJShZ-3lR-GwML6FdDan-ZYTou_mbPkuKCZ4KRKDfvhKQd1g53-xBuPPEKO-EBEtXW92T0KQ",VERSAO="70fc56c063";
/* Entrada da app: pede a palavra-passe uma vez por aparelho, decifra os dados e arranca. */
(() => {
  const $ = s => document.querySelector(s), API = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard';
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const bd = () => new Promise((ok, no) => { const r = indexedDB.open('inbounds', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const mexe = async (m, f) => { const d = await bd(); return new Promise((ok, no) => { const t = d.transaction('k', m), r = f(t.objectStore('k')); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }); };
  /* a chave fica no aparelho sem poder ser lida de volta, nem pela própria página */
  const deriva = async (p, sal) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: b64(sal) }, await crypto.subtle.importKey('raw', new TextEncoder().encode(p.normalize('NFC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const abre = async (k, b) => new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)));
  const script = (o, u) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.body.append(s); });
  const limite = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);

  /* pedidos de quarterback: um issue no repositório privado, com uma chave do GitHub que só trata de issues. Vem cifrada com os dados (segredo PEDIDOS_QB); sem ela, vale a que estiver neste aparelho */
  const REPO = 'randomdigitalprojects/Inbounds', falha = (t, chave) => Object.assign(Error(t), { chave });
  const gh = async (c, chave, corpo) => { let r; try { r = await fetch('https://api.github.com' + c, { method: corpo ? 'POST' : 'GET', cache: 'no-store', headers: { Authorization: 'Bearer ' + chave, Accept: 'application/vnd.github+json' }, body: corpo && JSON.stringify(corpo) }); } catch { throw falha('Sem ligação ao GitHub. Tenta outra vez.'); }
    if (r.ok) return r.json(); if (r.status === 401) { if (window.IBQ === chave) throw falha('A chave do GitHub acabou o prazo. Cria outra e troca o segredo PEDIDOS_QB.'); await mexe('readwrite', s => s.delete('gh')); throw falha('A chave já não é válida. Cria uma nova.', true); }
    throw falha(r.status === 403 || r.status === 404 ? 'A chave não tem acesso ao repositório Inbounds, ou falta-lhe a permissão Issues.' : 'O GitHub não respondeu bem. Tenta outra vez.'); };
  const chaveGh = async () => window.IBQ || mexe('readonly', s => s.get('gh')).catch(() => null);
  const pedidos = {
    tem: async () => !!await chaveGh(),
    liga: async c => { if (!/^github_pat_\w{20,}$/.test(c)) throw falha('Isto não parece a chave certa. Começa por github_pat_.');
      const eu = await gh('/user', c); if (eu.login.toLowerCase() !== REPO.split('/')[0]) throw falha('Esta chave é de outra conta do GitHub.');
      await gh(`/repos/${REPO}/issues?per_page=1`, c); await mexe('readwrite', s => s.put(c, 'gh')); },
    manda: async (t, n) => { if (!/^[A-Z]{2,3}$/.test(t) || !/^\p{L}[\p{L}\p{N}_ .'’-]{2,40}$/u.test(n)) throw falha('Escreve o nome completo, só com letras.');
      return (await gh(`/repos/${REPO}/issues`, await chaveGh(), { title: `Quarterback ${t}: ${n}`, body: `### Equipa\n\n${t}\n\n### Quarterback\n\n${n}` })).number; },
    estado: async num => { const c = await chaveGh(), i = await gh(`/repos/${REPO}/issues/${num}`, c); if (i.state !== 'closed') return null; const l = i.comments ? await gh(`/repos/${REPO}/issues/${num}/comments`, c) : []; return l.at(-1)?.body || 'Feito.'; },
  };

  async function arranca(txt, k) {
    const placar = limite(fetch(API, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null), 1800);
    const media = limite(fetch('media.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).catch(() => ({})), 1800);
    const pl = await placar;
    window.IBA = { vivo: true, placar: pl, media: await media || {}, push: alertas, pedidos,
      /* os vídeos também estão cifrados no servidor */
      abre: async u => { const r = await fetch(u + '.bin'); if (!r.ok) throw Error(r.status); const b = new Uint8Array(await r.arrayBuffer()); return new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12))], { type: u.endsWith('.png') ? 'image/png' : 'video/mp4' }); } };
    const u = URL.createObjectURL(new Blob([txt], { type: 'text/javascript' })); await script(0, u); URL.revokeObjectURL(u);
    $('#porta')?.remove(); document.documentElement.classList.remove('fechado'); await script(0, 'app.js?v=' + VERSAO);
  }
  async function pede(sal, b) {
    const f = $('#porta form'); $('#porta').hidden = false; $('#abre')?.remove(); f.senha.focus();
    f.onsubmit = async e => { e.preventDefault(); const bt = f.querySelector('button'), av = $('#porta p'); bt.disabled = true; bt.textContent = 'A abrir';
      let t, k; try { k = await deriva(f.senha.value, sal); t = await abre(k, b); await mexe('readwrite', s => s.put({ k, sal }, 'k')).catch(() => 0); navigator.storage?.persist?.(); f.senha.value = ''; }
      catch { av.textContent = 'Palavra-passe errada. Tenta outra vez.'; av.classList.add('mal'); bt.disabled = false; bt.textContent = 'Entrar'; f.senha.select(); return; }
      await arranca(t, k); };
  }
  async function alertas(c) {
    if (!c || !VAPID) return; const inst = matchMedia('(display-mode: standalone)').matches, pode = 'PushManager' in window && 'serviceWorker' in navigator;
    const mostra = (t, b, f) => { c.innerHTML = `<h2 style="margin-bottom:4px">Alertas</h2><p class="s p">${t}</p>${b ? `<button class="mais" style="margin-top:12px">${b}</button>` : ''}`; if (b) c.querySelector('button').onclick = f; };
    if (!pode) return mostra(inst ? 'Este aparelho não suporta alertas.' : 'Para receberes alertas, instala primeiro a app no ecrã principal.');
    const r = await navigator.serviceWorker.ready, s = await r.pushManager.getSubscription();
    const copia = async s => { try { await navigator.clipboard.writeText(JSON.stringify(s)); mostra('Código copiado. Cola-o no GitHub, no segredo ALERTAS. Só tens de fazer isto uma vez por aparelho.', 'Copiar outra vez', () => copia(s)); } catch { mostra('Não deu para copiar. Tenta outra vez.', 'Copiar código', () => copia(s)); } };
    if (s && Notification.permission === 'granted') return mostra('Ativos neste aparelho: posts para publicar, mudanças de quarterback e resultados.', 'Copiar código do aparelho', () => copia(s));
    mostra('Recebe um aviso quando houver posts para publicar, quando um quarterback mudar e quando saírem os resultados.', 'Ativar alertas', async () => {
      if (await Notification.requestPermission() !== 'granted') return mostra('Os alertas estão desligados nas Definições do iPhone.');
      copia(await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64((VAPID + '='.repeat((4 - VAPID.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')) })); });
  }
  (async () => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => 0);
    try { const r = await fetch('dados.bin', { cache: 'no-store' }); if (!r.ok) throw 0; const b = new Uint8Array(await r.arrayBuffer()), g = await mexe('readonly', s => s.get('k')).catch(() => null);
      if (g && g.sal === SAL) try { return await arranca(await abre(g.k, b), g.k); } catch { }
      await pede(SAL, b);
    } catch { $('#abre')?.remove(); $('#porta').hidden = false; $('#porta form').remove(); $('#porta').insertAdjacentHTML('beforeend', '<p>Sem ligação à internet. Abre outra vez quando tiveres rede.</p>'); }
  })();
})();
