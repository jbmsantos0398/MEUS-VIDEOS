// Lê o info.js de cada pasta listada em pastas.js e monta as telas.
const BASE = 'index_arquivos/';
const NOMES = { filmes: 'Filmes', series: 'Séries' };
const catalogo = new Map();
const tela = document.getElementById('tela');
const busca = document.getElementById('busca');

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const simples = v => String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Chamada por cada info.js; o caminho da pasta vem do próprio <script>.
function registrar(info) {
  const id = document.currentScript.dataset.id;
  const [tipo, cat] = id.split('/');
  catalogo.set(id, { ...info, id, tipo, cat, dir: BASE + id + '/' });
}

const carregar = id => new Promise(fim => {
  const s = document.createElement('script');
  s.src = BASE + id + '/info.js';
  s.dataset.id = id;
  s.onload = fim;
  s.onerror = () => { console.warn('Não encontrei', s.src); fim(); };
  document.head.append(s);
});

// Favoritos e vistos ficam guardados no navegador de cada pessoa.
function guardar(chave) {
  let itens = [];
  try { itens = JSON.parse(localStorage.getItem(chave)) || []; } catch {}
  return {
    tem: x => itens.includes(x),
    todos: () => [...itens].reverse(),
    marcar(xs, sim) {
      itens = itens.filter(x => !xs.includes(x));
      if (sim) itens.push(...xs);
      try { localStorage.setItem(chave, JSON.stringify(itens)); } catch {}
    }
  };
}
const favoritos = guardar('favoritos'), vistos = guardar('vistos');

// Numa série, cada episódio é marcado; ela conta como vista quando todos estiverem.
const chaveEp = (t, e) => `${t.id}#${e.link || e.video || e.youtube}`;
const partes = t => t.episodios ? t.episodios.map(e => chaveEp(t, e)) : [t.id];
// Episódio com "completo": true reúne a série toda: vê-lo basta.
const visto = t => {
  const eps = t.episodios;
  if (!eps) return vistos.tem(t.id);
  const soltos = eps.filter(e => !e.completo);
  return eps.some(e => e.completo && vistos.tem(chaveEp(t, e))) || (soltos.length > 0 && soltos.every(e => vistos.tem(chaveEp(t, e))));
};

// Autoplay: tocar numa capa já começa o vídeo. Só vale logo após um clique;
// em links diretos os navegadores bloqueiam vídeo com som, então fica o botão Play.
let autoplay = true, cliqueEm = 0;
try { autoplay = localStorage.getItem('autoplay') !== 'nao'; } catch {}
document.addEventListener('click', ev => { if (ev.target.closest('a[href^="#"]')) cliqueEm = Date.now(); }, true);

async function compartilhar(t, aviso) {
  const url = location.href.split('#')[0] + '#/' + t.id;
  const texto = `${t.titulo} (${t.ano}) no SANTOS VIP ONLINE`;
  if (navigator.share) {
    try { await navigator.share({ title: t.titulo, text: texto, url }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  aviso.innerHTML = `<a class="botao vazado" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texto + ' ' + url)}">WhatsApp</a>
    <a class="botao vazado" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}">Facebook</a>
    <label>Link<input id="link" readonly value="${esc(url)}"></label><p role="status"></p>`;
  const campo = aviso.querySelector('input'), msg = aviso.querySelector('p');
  campo.onfocus = () => campo.select();
  try { await navigator.clipboard.writeText(url); msg.textContent = 'Link copiado.'; }
  catch { campo.focus(); msg.textContent = 'Copie o link acima.'; }
}

const todos = () => PASTAS.map(p => catalogo.get(p)).filter(Boolean);
const de = (tipo, cat) => todos().filter(t => t.tipo === tipo && (!cat || t.cat === cat));
const categoria = p => CATEGORIAS.find(c => c.pasta === p);
const conta = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

const capa = t => `<a class="capa" href="#/${esc(t.id)}">
  <img src="${esc(t.dir)}capa.jpg" alt="" loading="lazy" width="480" height="640">
  ${visto(t) || favoritos.tem(t.id) ? `<span class="selos">${favoritos.tem(t.id) ? '<i>Favorito</i>' : ''}${visto(t) ? '<i class="v">Visto</i>' : ''}</span>` : ''}
  <b>${esc(t.titulo)}</b><small>${esc(t.ano)} · ${esc(categoria(t.cat)?.nome)}</small></a>`;
const capas = ts => `<div class="capas">${ts.map(capa).join('')}</div>`;

const pasta = (tipo, c, comTipo) => {
  const ts = de(tipo, c.pasta);
  const qtd = !ts.length ? 'Em breve' : tipo === 'filmes' ? conta(ts.length, 'filme', 'filmes') : conta(ts.length, 'série', 'séries');
  return `<a class="pasta${ts.length ? '' : ' vaz'}" style="--c:${esc(c.clara)};--e:${esc(c.escura)}" href="#/${tipo}/${esc(c.pasta)}">
    ${ts.length ? `<img src="${esc(ts[0].dir)}capa.jpg" alt="" loading="lazy">` : ''}<span>${esc(c.nome)}<small>${comTipo && !ts.length ? NOMES[tipo] + ': em breve' : qtd}</small></span></a>`;
};
const pastas = tipo => `<div class="pastas">${CATEGORIAS.map(c => pasta(tipo, c)).join('')}</div>`;

// Barra do topo: Voltar, caminho das pastas e, se houver o que fechar, Fechar.
const barra = (caminho, fechar) => `<div class="barra"><button class="botao vazado" data-acao="voltar">Voltar</button>
  <div class="trilha">${caminho}</div>${fechar ? `<button class="botao vazado" data-acao="fechar">Fechar</button>` : ''}</div>`;
const trilha = (ps, fechar) => barra('<a href="#/">Início</a>' + ps.map(([n, h]) => ' / ' + (h ? `<a href="#/${esc(h)}">${esc(n)}</a>` : esc(n))).join(''), fechar);

// Início: só as categorias. Cada uma reúne os filmes e as séries dela.
function inicio() {
  tela.innerHTML = `<section><div class="topo"><h1>Categorias</h1></div><div class="pastas">${CATEGORIAS.map(c => {
    const fs = de('filmes', c.pasta), ss = de('series', c.pasta), img = fs[0] || ss[0];
    const qtd = [fs.length && conta(fs.length, 'filme', 'filmes'), ss.length && conta(ss.length, 'série', 'séries')].filter(Boolean).join(', ') || 'Em breve';
    return `<a class="pasta${img ? '' : ' vaz'}" style="--c:${esc(c.clara)};--e:${esc(c.escura)}" href="#/categoria/${esc(c.pasta)}">
      ${img ? `<img src="${esc(img.dir)}capa.jpg" alt="">` : ''}<span>${esc(c.nome)}<small>${qtd}</small></span></a>`;
  }).join('')}</div></section>`;
}

function abrirTudo(c) {
  tela.innerHTML = trilha([[c.nome]]) + `<section><h1>${esc(c.nome)}</h1></section>` + ['filmes', 'series'].map(tipo => {
    const ts = de(tipo, c.pasta);
    return `<section><div class="topo"><h2>${NOMES[tipo]}</h2></div>${ts.length ? capas(ts) : '<p>Em breve.</p>'}</section>`;
  }).join('');
}

function secao(tipo) {
  tela.innerHTML = trilha([[NOMES[tipo]]]) + `<section><div class="topo"><h1>${NOMES[tipo]}</h1></div>${pastas(tipo)}</section>
    <section><div class="topo"><h2>${tipo === 'filmes' ? 'Todos os filmes' : 'Todas as séries'}</h2></div>${capas(de(tipo))}</section>`;
}

function abrirCategoria(tipo, c) {
  const ts = de(tipo, c.pasta);
  const outro = tipo === 'filmes' ? 'series' : 'filmes';
  const la = de(outro, c.pasta);
  tela.innerHTML = trilha([[NOMES[tipo], tipo], [c.nome]]) + `<section><div class="topo"><h1>${esc(c.nome)}</h1></div>
    ${ts.length ? capas(ts) : `<p class="vazio">Esta pasta ainda não tem ${tipo === 'filmes' ? 'filmes' : 'séries'}. Novos títulos vão aparecer aqui.</p>`}</section>
    ${la.length ? `<section><div class="topo"><h2>${NOMES[outro]} de ${esc(c.nome.toLowerCase())}</h2></div>${capas(la)}</section>` : ''}`;
}

// Descobre de onde vem o vídeo. Em info.js pode haver "youtube" (código),
// "video" (arquivo na pasta do título) ou "link" (endereço completo).
function fonte(t, item) {
  const v = String(item.link || item.video || item.youtube || '').trim();
  const yt = v.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  if (yt) return { tipo: 'youtube', id: yt[1] };
  if (/^[\w-]{11}$/.test(v) && !item.video) return { tipo: 'youtube', id: v };
  const vimeo = v.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return { tipo: 'quadro', src: `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1` };
  const drive = v.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/);
  if (drive) return { tipo: 'quadro', src: `https://drive.google.com/file/d/${drive[1]}/preview` };
  return { tipo: 'arquivo', src: /^https?:\/\//.test(v) ? v : t.dir + v };
}

let apiYT;
const carregarYT = () => apiYT ||= new Promise((ok, falha) => {
  window.onYouTubeIframeAPIReady = ok;
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => { apiYT = null; falha(); };
  document.head.append(s);
});

// Tela cheia. Onde o navegador não permite (iPhone), o player ocupa a página toda.
function entrarCheia(caixa) {
  const pagina = () => {
    if (caixa.classList.contains('cheia')) return;
    caixa.classList.add('cheia');
    caixa.insertAdjacentHTML('afterend', '<button class="botao sair">Sair da tela cheia</button>');
    caixa.nextElementSibling.onclick = () => sairCheia(caixa);
  };
  const pedir = caixa.requestFullscreen || caixa.webkitRequestFullscreen;
  if (!pedir) return pagina();
  try {
    Promise.resolve(pedir.call(caixa)).then(() => screen.orientation?.lock?.('landscape')?.catch(() => {}), pagina);
  } catch { pagina(); }
}
function sairCheia(caixa) {
  if (caixa.classList.contains('cheia')) {
    caixa.classList.remove('cheia');
    caixa.parentNode.querySelector('.sair')?.remove();
  }
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else if (document.webkitFullscreenElement) document.webkitExitFullscreen?.();
}

// Um só player e um só Play para todos os vídeos. Nas séries, segue para o próximo episódio.
function montarPlayer(t, n) {
  const caixa = tela.querySelector('.player'), itens = t.episodios || [t];
  let atualEp = n, yt = null;
  const linkYT = id => `https://www.youtube.com/watch?v=${id}`;

  const capaPlay = () => {
    caixa.innerHTML = `<button class="capa-play" aria-label="Play: ${esc(t.titulo)}"><img src="${esc(t.dir)}capa.jpg" alt=""><span class="play"><i></i>Play</span></button>`;
    caixa.firstChild.onclick = () => abrir(atualEp);
  };
  const falhou = url => {
    yt = null;
    sairCheia(caixa);
    caixa.innerHTML = `<div class="aviso"><p>Não foi possível tocar este vídeo aqui.</p>${url ? `<a class="botao" target="_blank" rel="noopener" href="${esc(url)}">Abrir no YouTube</a>` : ''}</div>`;
  };
  const proximo = () => {
    const p = itens[atualEp + 1];
    if (!caixa.isConnected) return;
    if (autoplay && p && !p.completo) tocar(atualEp + 1);
    else sairCheia(caixa);
  };

  // Clique da pessoa: tela cheia e vídeo. A troca automática de episódio mantém a tela como está.
  function abrir(k) {
    if (location.protocol !== 'file:' || fonte(t, itens[k]).tipo !== 'youtube') entrarCheia(caixa);
    tocar(k);
  }

  function tocar(k) {
    atualEp = k;
    tela.querySelectorAll('[data-ep]').forEach((b, i) => i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    const f = fonte(t, itens[k]);
    if (f.tipo === 'youtube') {
      // Aberto direto do disco, o YouTube recusa o player: é preciso abrir pelo ABRIR-SITE.
      if (location.protocol === 'file:') {
        caixa.innerHTML = `<div class="aviso"><p>Para o vídeo tocar aqui, feche esta página e abra o site pelo arquivo <b>ABRIR-SITE</b>, no Windows.</p><a class="botao vazado" target="_blank" rel="noopener" href="${linkYT(f.id)}">Abrir no YouTube</a></div>`;
        return;
      }
      if (yt?.loadVideoById) return yt.loadVideoById(f.id);
      caixa.innerHTML = `<iframe src="https://www.youtube.com/embed/${f.id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}&hl=pt-BR&cc_lang_pref=pt" title="${esc(t.titulo)}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      const quadro = caixa.firstChild;
      // Sem a API o vídeo toca do mesmo jeito; só não avança sozinho.
      carregarYT().then(() => {
        if (!quadro.isConnected) return;
        yt = new YT.Player(quadro, { events: {
          onStateChange: e => { if (e.data === 0) proximo(); },
          onError: () => falhou(linkYT(fonte(t, itens[atualEp]).id))
        } });
      }, () => {});
      return;
    }
    yt = null;
    if (f.tipo === 'quadro') {
      caixa.innerHTML = `<iframe src="${esc(f.src)}" title="${esc(t.titulo)}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture"></iframe>`;
      return;
    }
    caixa.innerHTML = `<video controls autoplay playsinline src="${esc(f.src)}"></video>`;
    const v = caixa.firstChild;
    v.onended = proximo;
    v.onerror = () => { if (v.isConnected) falhou(); };
  }
  capaPlay();
  return abrir;
}

function abrirTitulo(t, n = 0) {
  const c = categoria(t.cat), eps = t.episodios;
  if (!eps?.[n]) n = 0;
  const linhas = [['Original', t.original !== t.titulo && t.original], ['Ano', t.ano], ['Direção', t.direcao], ['Elenco', t.elenco], ['Duração', t.duracao], ['Legendas', t.legendas]].filter(l => l[1]);
  tela.innerHTML = trilha([[NOMES[t.tipo], t.tipo], [c.nome, `${t.tipo}/${t.cat}`], [t.titulo]], true) + `<section><div class="ficha">
    <div><div class="player" style="--c:${esc(c.escura)}"></div>
    ${eps ? `<ol class="eps">${eps.map((e, i) => `<li><button data-ep="${i}"${i === n ? ' aria-current="true"' : ''}><span>${e.numero ? 'Ep. ' + esc(e.numero) : ''}</span><b>${esc(e.titulo)}</b><small>${esc(e.duracao)}</small></button><button class="ver" data-ver="${i}">Visto</button></li>`).join('')}</ol>` : ''}</div>
    <div class="dados"><h1>${esc(t.titulo)}</h1><p>${esc(t.sinopse)}</p>
    <dl>${linhas.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
    <div class="acoes"><button class="botao vazado" id="favoritar">Favorito</button><button class="botao vazado" id="ver">Visto</button><button class="botao vazado" id="autoplay">Autoplay</button><button class="botao" id="compartilhar">Compartilhar</button></div><div class="envio"></div></div></div></section>` +
    (o => o.length ? `<section><div class="topo"><h2>Veja também</h2></div>${capas(o)}</section>` : '')(
      [...todos().filter(x => x.cat === t.cat), ...de(t.tipo).filter(x => x.cat !== t.cat)].filter(x => x !== t).slice(0, 6));
  const fav = document.getElementById('favoritar'), ver = document.getElementById('ver');
  const verEps = [...tela.querySelectorAll('[data-ver]')];
  const auto = document.getElementById('autoplay');
  const pintar = () => {
    auto.setAttribute('aria-pressed', autoplay);
    fav.setAttribute('aria-pressed', favoritos.tem(t.id));
    ver.setAttribute('aria-pressed', visto(t));
    verEps.forEach(x => {
      const e = eps[x.dataset.ver];
      x.setAttribute('aria-pressed', vistos.tem(chaveEp(t, e)));
      x.setAttribute('aria-label', `Visto: ${e.titulo}`);
    });
  };
  auto.onclick = () => {
    autoplay = !autoplay;
    try { localStorage.setItem('autoplay', autoplay ? 'sim' : 'nao'); } catch {}
    pintar();
  };
  fav.onclick = () => { favoritos.marcar([t.id], !favoritos.tem(t.id)); pintar(); };
  ver.onclick = () => { vistos.marcar(partes(t), !visto(t)); pintar(); };
  verEps.forEach(x => x.onclick = () => { const k = chaveEp(t, eps[x.dataset.ver]); vistos.marcar([k], !vistos.tem(k)); pintar(); });
  document.getElementById('compartilhar').onclick = () => compartilhar(t, tela.querySelector('.envio'));
  pintar();
  const tocar = montarPlayer(t, n);
  const recusado = location.protocol === 'file:' && fonte(t, eps ? eps[n] : t).tipo === 'youtube';
  if (autoplay && !recusado && Date.now() - cliqueEm < 1500) tocar(n);
  cliqueEm = 0;
  tela.querySelectorAll('[data-ep]').forEach(x => x.onclick = () => {
    tocar(+x.dataset.ep);
    tela.querySelector('.player').scrollIntoView({ block: 'center' });
  });
}

function grade(titulo, ts, vazio, fechar) {
  tela.innerHTML = trilha([[titulo]], fechar) + `<section><div class="topo"><h1>${esc(titulo)}</h1></div>${ts.length ? capas(ts) : `<p class="vazio">${esc(vazio)}</p>`}</section>`;
}

// Procura em tudo: pastas, títulos, pessoas, ano, sinopses e episódios.
function buscar(q) {
  const ps = simples(q).split(/\s+/).filter(Boolean);
  const bate = (...campos) => { const alvo = simples(campos.join(' ')); return ps.every(p => alvo.includes(p)); };
  const achadas = ['filmes', 'series'].flatMap(tipo => CATEGORIAS.filter(c => bate(c.nome, NOMES[tipo])).map(c => pasta(tipo, c, true)));
  const titulos = todos().filter(t => bate(t.titulo, t.original, t.ano, t.direcao, t.elenco, t.sinopse, t.legendas, categoria(t.cat)?.nome, NOMES[t.tipo]))
    .sort((a, b) => bate(b.titulo, b.original) - bate(a.titulo, a.original));
  const eps = todos().flatMap(t => (t.episodios || []).map((e, i) => ({ t, e, i }))).filter(({ e }) => bate(e.titulo));
  const bloco = (nome, html) => `<section><div class="topo"><h2>${nome}</h2></div>${html}</section>`;
  const filmes = titulos.filter(t => t.tipo === 'filmes'), series = titulos.filter(t => t.tipo === 'series');
  const blocos = [
    filmes.length && bloco('Filmes', capas(filmes)),
    series.length && bloco('Séries', capas(series)),
    eps.length && bloco('Episódios', `<ul class="achados">${eps.map(({ t, e, i }) => `<li><a href="#/${esc(t.id)}/ep-${i + 1}"><img src="${esc(t.dir)}capa.jpg" alt="" loading="lazy"><span><b>${esc(e.titulo)}</b><small>${esc(t.titulo)}${e.numero ? ', episódio ' + esc(e.numero) : ''} · ${esc(e.duracao)}</small></span></a></li>`).join('')}</ul>`),
    achadas.length && bloco('Pastas', `<div class="pastas">${achadas.join('')}</div>`)
  ].filter(Boolean);
  const total = titulos.length + eps.length + achadas.length;
  tela.innerHTML = trilha([['Busca']], true) + `<section><h1>Busca: ${esc(q)}</h1><p class="total" role="status">${total ? conta(total, 'resultado', 'resultados') : 'Nada encontrado. Tente outro título, pessoa, ano, categoria ou assunto.'}</p></section>` + blocos.join('');
  document.title = `Busca: ${q} | SANTOS VIP ONLINE`;
}

function rota() {
  let r = '';
  try { r = decodeURIComponent(location.hash.replace(/^#\/?/, '')); } catch {}
  const ep = r.match(/^(.*)\/ep-(\d+)$/);
  const [tipo, cat] = r.split('/'), t = catalogo.get(ep ? ep[1] : r), c = categoria(cat);
  let nome = '';
  if (r === 'favoritos') { nome = 'Favoritos'; grade(nome, favoritos.todos().map(i => catalogo.get(i)).filter(Boolean), 'Você ainda não tem favoritos. Abra um filme ou uma série e toque em “Favorito”.'); }
  else if (r === 'vistos') {
    nome = 'Vistos';
    const ids = [...new Set(vistos.todos().map(k => k.split('#')[0]))];
    grade(nome, ids.map(i => catalogo.get(i)).filter(t => t && visto(t)), 'Nada marcado como visto. Uma série aparece aqui quando todos os episódios estiverem marcados.');
  }
  else if (t) { nome = t.titulo; abrirTitulo(t, ep ? ep[2] - 1 : 0); }
  else if (tipo === 'categoria' && c) { nome = c.nome; abrirTudo(c); }
  else if (NOMES[tipo] && c) { nome = c.nome; abrirCategoria(tipo, c); }
  else if (NOMES[tipo]) { nome = NOMES[tipo]; secao(tipo); }
  else inicio();
  document.title = (nome ? nome + ' | ' : '') + 'SANTOS VIP ONLINE';
  document.querySelectorAll('nav a').forEach(a => a.hash === '#/' + tipo ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}

// Cada página visitada guarda no histórico sua posição (n) e a busca (q).
const altura = {};
let atual = history.state?.n ?? 0;
const anotar = extra => history.replaceState({ ...history.state, n: atual, ...extra }, '');
history.scrollRestoration = 'manual';
addEventListener('scroll', () => { altura[atual] = scrollY; }, { passive: true });

function mostrar() {
  busca.value = history.state?.q || '';
  busca.value ? buscar(busca.value) : rota();
}

addEventListener('hashchange', () => {
  const nova = history.state?.n === undefined;
  if (nova) { atual++; anotar(); } else atual = history.state.n;
  const y = nova ? 0 : altura[atual] || 0;
  mostrar();
  tela.focus({ preventScroll: true });
  scrollTo(0, y);
});

busca.addEventListener('input', () => {
  const q = busca.value.trim();
  anotar({ q });
  q ? buscar(q) : rota();
});

function limparBusca() {
  anotar({ q: '' });
  mostrar();
  scrollTo(0, 0);
}

tela.addEventListener('click', ev => {
  const acao = ev.target.closest('[data-acao]')?.dataset.acao;
  if (!acao) return;
  if (busca.value.trim()) return limparBusca();
  // Uma pasta acima: do título para a categoria, dela para Filmes ou Séries, e daí para o início.
  const acima = '#/' + location.hash.replace(/^#\/?/, '').replace(/\/ep-\d+$/, '').split('/').slice(0, -1).join('/').replace(/^categoria$/, '');
  if (acao === 'voltar' && atual > 0) history.back();
  else { history.replaceState({ n: atual }, '', acima); mostrar(); scrollTo(0, 0); }
});

anotar();
Promise.all(PASTAS.map(carregar)).then(mostrar);

document.addEventListener('click', ev => {
  const a = ev.target.closest('a[href^="#"]');
  if (a && busca.value && a.hash === (location.hash || '#/')) limparBusca();
});
