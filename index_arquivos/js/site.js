const busca = document.getElementById('busca');
const principal = document.querySelector('main');
const secoes = () => [...principal.querySelectorAll('section')];
const linksMenu = () => [...document.querySelectorAll('.menu a')];
const limpar = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const vazio = document.getElementById('vazio');
const itens = () => [...principal.querySelectorAll('.item')];

// Categorias adultas pedem confirmação de idade uma vez por visita
let maior = false;
try { maior = sessionStorage.getItem('maior18') === '1'; } catch {}
const bloqueada = s => !maior && !!s && 'adulto' in s.dataset;
const idade = document.createElement('div');
idade.className = 'idade';
idade.hidden = true;
idade.innerHTML = '<div class="selo">18</div><h3>Advertência: conteúdo adulto</h3><p>Esta categoria é imprópria para menores de 18 anos. Entre somente se você for maior de idade.</p><button type="button">Tenho 18 anos ou mais</button><button type="button">Voltar</button>';
principal.append(idade);
let pedida = '';
idade.querySelectorAll('button')[0].onclick = () => {
  maior = true;
  try { sessionStorage.setItem('maior18', '1'); } catch {}
  mostrar(pedida);
};
idade.querySelectorAll('button')[1].onclick = () => {
  try { history.pushState(null, '', '#'); } catch {}
  mostrar('');
};

// Divide a pasta aberta em páginas. A quantidade por página fica em pastas.js
const porPagina = typeof POR_PAGINA === 'number' && POR_PAGINA > 0 ? Math.floor(POR_PAGINA) : 12;
const paginas = document.createElement('nav');
paginas.className = 'paginas';
paginas.hidden = true;
paginas.setAttribute('aria-label', 'Páginas');
principal.append(paginas);

function paginar(pasta, numero, alvo) {
  paginas.hidden = true;
  if (!pasta) return;
  const l = [...pasta.querySelectorAll('.item')], total = Math.ceil(l.length / porPagina);
  if (total < 2) return;
  // link para um vídeo ou subpasta abre na página em que ele está
  if (alvo) numero = Math.floor(l.findIndex(i => i === alvo || alvo.contains(i)) / porPagina) + 1;
  const atual = Math.min(Math.max(Number(numero) || 1, 1), total);
  l.forEach((i, n) => { i.hidden = Math.floor(n / porPagina) + 1 !== atual; });
  pasta.querySelectorAll('.sub').forEach(d => { d.hidden = !d.querySelector('.item:not([hidden])'); });

  const link = (texto, n, nome) => {
    const a = document.createElement('a');
    a.textContent = texto;
    if (n >= 1 && n <= total) a.href = '#' + pasta.id + '/' + n;
    else a.setAttribute('aria-disabled', 'true');
    if (nome) a.setAttribute('aria-label', nome);
    if (n === atual && !isNaN(texto)) a.setAttribute('aria-current', 'page');
    return a;
  };
  const partes = [link('Anterior', atual - 1)];
  let ultimo = 0;
  for (let n = 1; n <= total; n++) {
    if (n !== 1 && n !== total && Math.abs(n - atual) > 1) continue;
    if (n - ultimo > 1) partes.push(Object.assign(document.createElement('span'), { textContent: '…' }));
    partes.push(link(String(n), n, 'Página ' + n));
    ultimo = n;
  }
  partes.push(link('Próxima', atual + 1));
  paginas.replaceChildren(...partes);
  paginas.hidden = false;
}

// Mostra só os itens escolhidos, em grade
function filtrar(serve, aviso) {
  paginas.hidden = idade.hidden = true;
  document.body.classList.remove('pasta-aberta');
  document.body.classList.add('buscando');
  let total = 0;
  const jaMostrado = new Set(); // filme com várias categorias aparece uma vez só
  secoes().forEach(s => {
    let n = 0;
    s.querySelectorAll('.item').forEach(i => {
      i.hidden = bloqueada(s) || jaMostrado.has(chave(i)) || !serve(i, s);
      if (!i.hidden) { n++; jaMostrado.add(chave(i)); }
    });
    s.querySelectorAll('.sub').forEach(d => { d.hidden = !d.querySelector('.item:not([hidden])'); });
    s.querySelectorAll('.atalhos').forEach(d => { d.hidden = true; });
    s.hidden = !n;
    total += n;
  });
  vazio.textContent = aviso;
  vazio.hidden = total > 0;
}

// Favoritos e vistos ficam guardados no navegador de quem visita
const local = 'videos:' + location.pathname.replace(/[^/]*$/, '');
let guardado = { fav: [], visto: [] };
try { guardado = { ...guardado, ...JSON.parse(localStorage.getItem(local) || '{}') }; } catch {}
const guardar = () => { try { localStorage.setItem(local, JSON.stringify(guardado)); } catch {} };
const nomeDe = i => i.querySelector('h3')?.textContent.trim() || 'Vídeo';
const apelido = i => 'video-' + limpar((i.closest('section')?.querySelector('h2')?.textContent || '') + '-' + nomeDe(i)).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const chave = i => i.dataset.chave ||= apelido(i);
// marcações feitas na versão antiga, que separava o filme por categoria
for (const t of ['fav', 'visto']) itens().forEach(i => {
  const n = guardado[t].indexOf(apelido(i));
  if (n >= 0) { guardado[t].splice(n, 1); if (!guardado[t].includes(chave(i))) guardado[t].push(chave(i)); }
});
const tem = (tipo, i) => guardado[tipo].includes(chave(i));
let tela = '';

function marcar(tipo, i, valor = !tem(tipo, i)) {
  guardado[tipo] = guardado[tipo].filter(k => k !== chave(i));
  if (valor) guardado[tipo].push(chave(i));
  guardar();
  pintar();
  if (tela === 'favoritos' || tela === 'vistos') mostrar(tela);
}

const icone = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
const CORACAO = icone('M12 20s-7.5-4.6-9-9.3C2 7 4.5 4.5 7.3 4.5c2 0 3.7 1.1 4.7 3 1-1.9 2.7-3 4.7-3C19.5 4.5 22 7 21 10.7 19.5 15.4 12 20 12 20z');
const CERTO = icone('M4 12.5l5.5 5.5L20 7');
const ENVIAR = icone('M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v8h14v-8');

function pintar() {
  itens().forEach(i => {
    const b = i.querySelectorAll('.acoes button');
    if (!b.length) return;
    b[0].setAttribute('aria-pressed', tem('fav', i));
    b[1].setAttribute('aria-pressed', tem('visto', i));
    i.classList.toggle('visto', tem('visto', i));
  });
  for (const [h, t] of [['favoritos', 'fav'], ['vistos', 'visto']]) {
    const a = document.querySelector('.menu a[href="#' + h + '"]'), n = new Set(itens().filter(i => tem(t, i)).map(chave)).size;
    if (a) n ? a.dataset.n = n : delete a.dataset.n;
  }
}

itens().forEach(i => {
  const d = document.createElement('div');
  d.className = 'acoes';
  for (const [nome, desenho, acao, classe] of [
    ['Favoritar', CORACAO, () => marcar('fav', i), 'fav'],
    ['Marcar como visto', CERTO, () => marcar('visto', i), 'ok'],
    ['Compartilhar', ENVIAR, () => compartilhar(i), 'env'],
  ]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = classe;
    b.title = nome;
    b.setAttribute('aria-label', nome + ': ' + nomeDe(i));
    b.innerHTML = desenho;
    b.onclick = acao;
    d.append(b);
  }
  i.append(d);
});

document.addEventListener('video-visto', e => { const i = e.detail?.closest('.item'); if (i) marcar('visto', i, true); });

// Janela de compartilhar
function compartilhar(i) {
  const nome = nomeDe(i), v = i.querySelector('[data-video], a[href]');
  const original = v ? v.dataset.video || v.href : '';
  const noAr = /^https?:$/.test(location.protocol) && location.hostname !== 'localhost';
  const link = noAr ? location.href.split('#')[0] + '#' + chave(i) : /^https?:/.test(original) ? original : '';
  const t = encodeURIComponent(nome), u = encodeURIComponent(link);
  const d = document.createElement('dialog');
  d.className = 'compartilhar';
  d.innerHTML = '<h2></h2><button type="button" class="x" aria-label="Fechar">✕</button>' + (link
    ? '<div class="redes"><a href="https://wa.me/?text=' + t + '%20' + u + '">WhatsApp</a><a href="https://www.facebook.com/sharer/sharer.php?u=' + u + '">Facebook</a><a href="https://t.me/share/url?url=' + u + '&text=' + t + '">Telegram</a><a href="https://twitter.com/intent/tweet?text=' + t + '&url=' + u + '">X</a></div><input readonly aria-label="Link"><button type="button" class="copiar">Copiar link</button>'
    : '<p>Este vídeo só terá um link depois que o site estiver na internet.</p>');
  d.querySelector('h2').textContent = nome;
  d.querySelectorAll('a').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
  const campo = d.querySelector('input'), copiar = d.querySelector('.copiar');
  if (link) {
    campo.value = link;
    copiar.onclick = async () => {
      campo.select();
      let ok = false;
      try { await navigator.clipboard.writeText(link); ok = true; } catch { ok = document.execCommand('copy'); }
      copiar.textContent = ok ? 'Link copiado' : 'Copie o link acima';
    };
    if (navigator.share) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'copiar';
      b.style.marginTop = '8px';
      b.textContent = 'Outros aplicativos';
      b.onclick = () => navigator.share({ title: nome, url: link }).catch(() => {});
      d.append(b);
    }
  }
  d.querySelector('.x').onclick = () => d.close();
  d.onclick = e => { if (e.target === d) d.close(); };
  d.onclose = () => d.remove();
  document.body.append(d);
  d.showModal();
}

// Abre uma pasta, os favoritos, os vistos ou um vídeo compartilhado. Sem id, volta para o início.
function mostrar(endereco) {
  // "pasta-1/2" é a página 2 da pasta-1
  const [, id, numero] = /^(.*?)(?:\/(\d+))?$/.exec(endereco);
  tela = id;
  busca.value = '';
  const lista = { favoritos: ['fav', 'Nenhum favorito ainda. Toque no coração de um vídeo.'], vistos: ['visto', 'Nenhum vídeo visto ainda.'] }[id];
  const video = !lista && id && itens().find(i => chave(i) === id || apelido(i) === id);
  const alvo = !lista && id && (video || document.getElementById(id));
  const pasta = alvo && alvo.closest('section');
  linksMenu().forEach(a => a.classList.toggle('ativo', a.getAttribute('href') === '#' + (lista ? id : pasta ? pasta.id : '')));
  document.body.classList.toggle('pasta-aberta', !!pasta);
  // rola o menu até a categoria aberta
  const aberta = document.querySelector('.menu a.ativo');
  if (aberta) {
    const m = aberta.parentElement;
    m.scrollTop = aberta.offsetTop - m.offsetTop - m.clientHeight / 2;
    m.scrollLeft = aberta.offsetLeft - innerWidth / 3;
  }
  if (lista) { filtrar(i => tem(lista[0], i), lista[1]); return; }
  document.body.classList.toggle('pasta-aberta', !!pasta);
  document.body.classList.remove('buscando');
  // sem pasta escolhida, a página inicial mostra só os nomes das categorias
  secoes().forEach(s => { s.hidden = s !== pasta; });
  principal.querySelectorAll('.item, .sub, .atalhos').forEach(x => { x.hidden = false; });
  vazio.textContent = 'Esta pasta ainda não tem links.';
  vazio.hidden = !pasta || !!pasta.querySelector('.item');
  idade.hidden = !bloqueada(pasta);
  if (bloqueada(pasta)) {
    pedida = endereco;
    pasta.querySelectorAll('.item, .sub, .atalhos').forEach(x => { x.hidden = true; });
    vazio.hidden = paginas.hidden = true;
    scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  paginar(pasta, numero, alvo === pasta ? null : alvo);
  if (alvo && alvo !== pasta) alvo.scrollIntoView({ block: video ? 'center' : 'start' });
  else scrollTo({ top: 0, behavior: 'instant' });
}

document.addEventListener('click', e => {
  const a = e.target.closest('.menu a, .categorias a, .atalhos a, .cats a, .paginas a[href], a.marca');
  if (!a) return;
  const href = a.getAttribute('href');
  if (href[0] !== '#') return;
  e.preventDefault();
  try { history.pushState(null, '', href); } catch {}
  mostrar(href.slice(1));
});
addEventListener('popstate', () => mostrar(location.hash.slice(1)));

// Busca em todas as pastas
busca.addEventListener('input', () => {
  const q = limpar(busca.value.trim());
  if (!q) return mostrar('');
  tela = '';
  linksMenu().forEach(a => a.classList.remove('ativo'));
  filtrar((i, s) => limpar(nomeDe(i) + ' ' + i.textContent + ' ' + (s.querySelector('h2')?.textContent || '') + ' ' + (i.closest('.sub')?.querySelector('.titulo')?.textContent || '')).includes(q), 'Nada encontrado.');
  scrollTo({ top: 0, behavior: 'instant' });
});

// Foto ampliada
document.addEventListener('click', e => {
  const a = e.target.closest('a.foto');
  if (!a) return;
  e.preventDefault();
  const t = document.createElement('div');
  t.className = 'tela-foto';
  const img = document.createElement('img');
  img.src = a.querySelector('img').src;
  img.alt = a.querySelector('img').alt;
  t.append(img);
  const fechar = () => { t.remove(); removeEventListener('keydown', tecla); };
  const tecla = k => { if (k.key === 'Escape') fechar(); };
  t.onclick = fechar;
  addEventListener('keydown', tecla);
  document.body.append(t);
});

pintar();
addEventListener('load', () => { if (location.hash.length > 1) mostrar(location.hash.slice(1)); });
