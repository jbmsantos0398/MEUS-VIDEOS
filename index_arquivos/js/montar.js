// Monta o menu e as pastas com o que está em cada links.js
{
  const el = (tag, props = {}, ...filhos) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...filhos);
    return e;
  };
  const youtube = u => (/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(u) || [])[1];

  // Coloca cada filme em todas as categorias dele
  const limpo = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const ehAdulta = p => typeof ADULTAS !== 'undefined' && ADULTAS.includes(p.split('/')[0]);
  for (const p of PASTAS) {
    for (const f of [...CONTEUDO.get(p)]) {
      for (const c of f.categorias) {
        const destino = PASTAS.find(x => limpo(x) === limpo(c));
        if (!destino) console.warn('Categoria não encontrada em pastas.js: ' + c + ' (' + f.nome + ')');
        else if (!CONTEUDO.get(destino).some(x => x.url === f.url)) CONTEUDO.get(destino).push(f);
      }
    }
  }
  // Filme adulto fica só na categoria adulta
  const adultos = new Set(PASTAS.filter(ehAdulta).flatMap(p => CONTEUDO.get(p).map(f => f.url)));
  for (const p of PASTAS) if (!ehAdulta(p)) CONTEUDO.set(p, CONTEUDO.get(p).filter(f => !adultos.has(f.url)));

  // Um código por filme, igual em todas as categorias: serve para favoritos, vistos e links
  const onde = new Map(), codigos = new Map(), usados = new Set();
  for (const p of PASTAS) for (const f of CONTEUDO.get(p)) {
    const raiz = p.split('/')[0];
    if (!onde.has(f.url)) {
      onde.set(f.url, new Set());
      const c = 'video-' + (limpo(f.nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'filme');
      let u = c;
      for (let n = 2; usados.has(u); n++) u = c + '-' + n;
      usados.add(u);
      codigos.set(f.url, u);
    }
    onde.get(f.url).add(raiz);
  }
  const raizes = [...new Set(PASTAS.map(p => p.split('/')[0]))];
  // Nomes das categorias embaixo da capa, quando o filme tem mais de uma
  function etiquetas(url) {
    const l = [...onde.get(url)];
    if (l.length < 2) return [];
    return [el('div', { className: 'cats' }, ...l.map(r => el('a', { href: '#pasta-' + (raizes.indexOf(r) + 1), textContent: r })))];
  }

  function item({ nome, url }) {
    const caminho = url.split(/[?#]/)[0], id = youtube(url);
    let c;
    if (id || /\.(mp4|webm|mov|m4v|ogv)$/i.test(caminho)) {
      c = el('button', { type: 'button', className: 'abrir-video' }, id
        ? el('img', { src: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg', alt: '', loading: 'lazy' })
        : el('video', { src: url + '#t=0.1', muted: true, playsInline: true, preload: 'metadata' }));
      c.dataset.video = url;
      c.setAttribute('aria-label', 'Assistir: ' + nome);
    } else if (/\.(png|jpe?g|gif|webp|svg|avif)$/i.test(caminho)) {
      c = el('a', { className: 'foto', href: url }, el('img', { src: url, alt: nome, loading: 'lazy' }));
    } else {
      c = el('a', { className: 'arquivo', href: url, target: '_blank', rel: 'noopener' }, 'Abrir link');
    }
    const a = el('article', { className: 'item' }, c, el('h3', { textContent: nome }), ...etiquetas(url));
    a.dataset.chave = codigos.get(url);
    return a;
  }

  const principal = document.querySelector('main'), menu = document.querySelector('.menu'), secoes = new Map();
  // Tela inicial: só os nomes das categorias
  const inicio = el('nav', { className: 'categorias' });
  inicio.setAttribute('aria-label', 'Categorias');
  // Relógio e data, no horário do aparelho de quem visita
  const hora = el('time', { className: 'hora' }), data = el('div', { className: 'data' });
  principal.prepend(el('div', { className: 'relogio' }, hora, data), inicio);
  const acertar = () => {
    const agora = new Date();
    hora.textContent = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const d = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    data.textContent = d[0].toUpperCase() + d.slice(1);
    setTimeout(acertar, 1000 - agora.getMilliseconds());
  };
  acertar();
  // Capas de filmes na tela inicial: um de cada categoria por vez, sem repetir
  function vitrine() {
    const filas = PASTAS.filter(p => !ehAdulta(p)).map(p => [...CONTEUDO.get(p)]), vistos = new Set(), capas = [];
    while (capas.length < 24 && filas.some(f => f.length)) {
      for (const fila of filas) {
        const f = fila.shift();
        if (!f || vistos.has(f.url) || capas.length >= 24) continue;
        const original = principal.querySelector('.item[data-chave="' + codigos.get(f.url) + '"] .abrir-video');
        if (!original) continue;
        vistos.add(f.url);
        const b = el('button', { type: 'button', className: 'abrir-video' }, original.firstElementChild.cloneNode());
        b.setAttribute('aria-label', 'Assistir: ' + f.nome);
        b.onclick = () => original.click();
        capas.push(el('div', { className: 'capa' }, b, el('h3', { textContent: f.nome }), ...etiquetas(f.url)));
      }
    }
    if (capas.length) inicio.before(el('div', { className: 'vitrine' }, ...capas));
  }

  PASTAS.forEach((p, n) => {
    const [raiz, ...resto] = p.split('/');
    if (!secoes.has(raiz)) {
      const s = el('section', { id: 'pasta-' + (secoes.size + 1), hidden: true }, el('h2', { textContent: raiz }));
      if (typeof ADULTAS !== 'undefined' && ADULTAS.includes(raiz)) s.dataset.adulto = '';
      secoes.set(raiz, s);
      principal.insertBefore(s, document.getElementById('vazio'));
      menu.append(el('a', { href: '#' + s.id, textContent: raiz }));
      inicio.append(el('a', { href: '#' + s.id, textContent: raiz }));
    }
    const s = secoes.get(raiz), grade = el('div', { className: 'grade' }, ...CONTEUDO.get(p).map(item));
    if (!resto.length) return s.querySelector('h2').after(grade);
    const id = s.id + '-' + (n + 1), nome = resto.join(' / ');
    let atalhos = s.querySelector('.atalhos');
    if (!atalhos) s.querySelector('h2').after(atalhos = el('nav', { className: 'atalhos' }));
    atalhos.append(el('a', { href: '#' + id, textContent: nome }));
    s.append(el('div', { className: 'sub', id }, el('h3', { className: 'titulo', textContent: nome }), grade));
  });
  vitrine();
}
