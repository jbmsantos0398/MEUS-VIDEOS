// Monta o menu e as pastas com o que está em cada links.js
{
  const el = (tag, props = {}, ...filhos) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...filhos);
    return e;
  };
  const youtube = u => (/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(u) || [])[1];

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
    return el('article', { className: 'item' }, c, el('h3', { textContent: nome }));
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
}
