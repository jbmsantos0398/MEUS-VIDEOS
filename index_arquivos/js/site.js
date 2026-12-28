const busca = document.getElementById('busca');
const principal = document.querySelector('main');
const secoes = () => [...principal.querySelectorAll('section')];
const links = () => [...document.querySelectorAll('.menu a')];
const limpar = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const vazio = document.getElementById('vazio');
const itens = () => [...principal.querySelectorAll('.item')];

// Mostra só os itens escolhidos, em grade
function filtrar(serve, aviso) {
  document.body.classList.remove('pasta-aberta');
  document.body.classList.add('buscando');
  let total = 0;
  secoes().forEach(s => {
    let n = 0;
    s.querySelectorAll('.item').forEach(i => { i.hidden = !serve(i, s); if (!i.hidden) n++; });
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
    const a = document.querySelector('.menu a[href="#' + h + '"]'), n = itens().filter(i => tem(t, i)).length;
    if (a) n ? a.dataset.n = n : delete a.dataset.n;
  }
  const i = itemAtual();
  if (favBarra && i) favBarra.setAttribute('aria-pressed', tem('fav', i));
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

// Botões extras na barra do player
let favBarra;
const itemAtual = () => window.playerFixo?.atual?.closest('.item');
addEventListener('DOMContentLoaded', () => {
  if (!window.playerFixo) return;
  favBarra = playerFixo.botao('Favoritar', CORACAO, () => itemAtual() && marcar('fav', itemAtual()), 'extra');
  playerFixo.botao('Compartilhar', ENVIAR, () => itemAtual() && compartilhar(itemAtual()), 'extra');
  pintar();
});
document.addEventListener('video-atual', pintar);
document.addEventListener('video-visto', e => { const i = e.detail?.closest('.item'); if (i) marcar('visto', i, true); });

// Janela de compartilhar
function compartilhar(i) {
  const nome = nomeDe(i), v = i.querySelector('[data-video], a[href]');
  const original = v ? v.dataset.video || v.href : '';
  const noAr = /^https?:$/.test(location.protocol);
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

// Põe um vídeo no destaque
const destaque = document.querySelector('.destaque');
function destacar(v) {
  const assistir = destaque?.querySelector('.assistir'), nova = v.querySelector('img, video')?.cloneNode();
  if (!assistir || !nova) return;
  const nome = nomeDe(v.closest('.item'));
  assistir.dataset.video = v.dataset.video;
  assistir.dataset.titulo = nome;
  assistir.dataset.pasta = v.closest('section').querySelector('h2').textContent;
  destaque.querySelector('h1').textContent = nome;
  if (nova.localName === 'img') nova.src = nova.src.replace('hqdefault', 'maxresdefault');
  else { nova.loop = nova.muted = nova.autoplay = true; }
  nova.addEventListener('error', () => { if (nova.localName === 'img' && nova.src.includes('maxresdefault')) nova.src = nova.src.replace('maxresdefault', 'hqdefault'); });
  const antiga = destaque.querySelector(':scope > img, :scope > video');
  antiga ? antiga.replaceWith(nova) : destaque.prepend(nova);
}

// Abre uma pasta, os favoritos, os vistos ou um vídeo compartilhado. Sem id, volta para o início.
function mostrar(id) {
  tela = id;
  busca.value = '';
  const lista = { favoritos: ['fav', 'Nenhum favorito ainda. Toque no coração de um vídeo.'], vistos: ['visto', 'Nenhum vídeo visto ainda.'] }[id];
  const video = !lista && id && itens().find(i => chave(i) === id);
  const alvo = !lista && !video && id && document.getElementById(id);
  const pasta = alvo && alvo.closest('section');
  links().forEach(a => a.classList.toggle('ativo', a.getAttribute('href') === '#' + (lista ? id : pasta ? pasta.id : '')));
  if (lista) { filtrar(i => tem(lista[0], i), lista[1]); return; }
  document.body.classList.toggle('pasta-aberta', !!pasta);
  document.body.classList.remove('buscando');
  secoes().forEach(s => { s.hidden = !!pasta && s !== pasta; });
  principal.querySelectorAll('.item, .sub, .atalhos').forEach(x => { x.hidden = false; });
  vazio.hidden = true;
  const v = video && video.querySelector('[data-video]');
  if (v) { destacar(v); window.playerFixo?.escolher(v); }
  if (alvo && alvo !== pasta) alvo.scrollIntoView();
  else if (video && !v) video.scrollIntoView({ block: 'center' });
  else scrollTo({ top: 0, behavior: 'instant' });
}

document.addEventListener('click', e => {
  const abrir = e.target.closest('.abrir-pasta');
  const a = e.target.closest('.menu a, .atalhos a, a.marca');
  if (!abrir && !a) return;
  const href = abrir ? '#' + abrir.closest('section').id : a.getAttribute('href');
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
  links().forEach(a => a.classList.remove('ativo'));
  filtrar((i, s) => limpar(nomeDe(i) + ' ' + i.textContent + ' ' + (s.querySelector('h2')?.textContent || '') + ' ' + (i.closest('.sub')?.querySelector('.titulo')?.textContent || '')).includes(q), 'Nada encontrado.');
  scrollTo({ top: 0, behavior: 'instant' });
});

// Capa grande do YouTube; se não existir, usa a menor
const capa = destaque && destaque.querySelector('img');
if (capa) {
  const menor = () => { if (capa.src.includes('maxresdefault') && (!capa.complete || capa.naturalWidth < 200)) capa.src = capa.src.replace('maxresdefault', 'hqdefault'); };
  capa.addEventListener('error', menor);
  capa.addEventListener('load', menor);
  if (capa.complete) menor();
}

// Sorteia outro vídeo para o destaque
destaque?.querySelector('.sortear')?.addEventListener('click', () => {
  const assistir = destaque.querySelector('.assistir');
  const outros = [...principal.querySelectorAll('.item [data-video]')].filter(v => v.dataset.video !== assistir.dataset.video);
  const v = outros[Math.floor(Math.random() * outros.length)];
  if (!v) return;
  destacar(v);
  window.playerFixo?.atual || window.playerFixo?.escolher(v);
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
