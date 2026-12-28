// Player fixo com vídeos em tela cheia e reprodução automática.
// Abre <button data-video="..."> e links para .mp4, .webm ou YouTube.
// data-auto abre o vídeo junto com a página. O navegador só permite isso sem som.
// <body data-player> mostra o player fixo desde o começo.
(() => {
  const css = document.createElement('style');
  css.textContent = `
    .abrir-video { position: relative; display: block; width: 100%; max-width: 560px; aspect-ratio: 16/9; padding: 0; border: 0; border-radius: 10px; overflow: hidden; background: #26262d; color: #fff; font: 600 16px sans-serif; cursor: pointer; }
    .abrir-video img, .abrir-video video { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
    .abrir-video::after { content: ''; position: absolute; left: 50%; top: 50%; width: 60px; height: 60px; transform: translate(-50%, -50%); border-radius: 50%; background: #000b url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M9 7v10l8-5z'/%3E%3C/svg%3E"); }
    .play-fixo { position: fixed; inset: auto 0 0 0; z-index: 9000; display: flex; align-items: center; gap: 12px; height: 76px; padding: 0 16px; background: #1c1c22; color: #fff; border-top: 1px solid #3a3a44; font: 15px/1.3 sans-serif; font-family: inherit; }
    .play-fixo[hidden] { display: none; }
    .play-fixo > img { width: 88px; height: 50px; object-fit: cover; border-radius: 6px; background: #33333d; }
    .play-fixo > div { flex: 1; min-width: 0; }
    .play-fixo strong, .play-fixo small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .play-fixo small { color: #b9b9c4; font-size: 13px; }
    .play-fixo button { flex: none; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: none; color: #fff; cursor: pointer; }
    .play-fixo button:hover { background: #3a3a44; }
    .play-fixo button.tocar { width: 54px; height: 54px; background: var(--cor, #fff); color: #101014; }
    .play-fixo svg { width: 24px; height: 24px; fill: currentColor; }
    .quadro { position: fixed; right: 16px; bottom: 92px; z-index: 8999; width: min(320px, calc(100vw - 32px)); height: 244px; padding-top: 44px; background: #1c1c22; color: #fff; border-radius: 10px; overflow: hidden; box-shadow: 0 10px 30px #0008; }
    .quadro > video, .quadro > iframe { width: 100%; height: 100%; border: 0; display: block; object-fit: contain; }
    .quadro > .janela { position: absolute; top: 0; left: 0; right: 0; z-index: 1; display: flex; justify-content: flex-end; }
    .quadro button { min-height: 44px; padding: 0 16px; border: 0; background: none; color: #fff; font: 600 15px sans-serif; font-family: inherit; cursor: pointer; }
    .quadro button:hover { background: #3a3a44; }
    .quadro .youtube { margin-right: auto; padding: 0 14px; color: #fff; font-size: 14px; line-height: 44px; }
    .quadro:not(.tela-video) .youtube { font-size: 13px; padding: 0 10px; }
    .quadro:not(.tela-video) button { padding: 0 10px; }
    .quadro.tela-video { padding-top: 0; background: #000; }
    .quadro.tela-video > .janela { top: 60px; left: 50%; right: auto; width: max-content; max-width: 100%; transform: translateX(-50%); }
    .quadro.tela-video > .janela > * { background: #000b; border-radius: 8px; margin-left: 8px; transition: opacity .3s; }
    .quadro.tela-video > .janela > :first-child { margin-left: 0; }
    .quadro.tela-video > .janela > .youtube { line-height: 48px; }
    .quadro.tela-video.quieto > .janela:not(:hover):not(:focus-within) > * { opacity: 0; }
    .quadro.tela-video.quieto > .janela:not(:hover):not(:focus-within) > .fechar { opacity: .35; }
    .quadro.tela-video button { min-height: 48px; }
    .quadro .som { margin-right: auto; background: #fff; color: #101014; }
    .quadro.tela-video { inset: 0; width: 100%; height: 100%; z-index: 99999; border-radius: 0; }
    @media (max-width: 560px) { .play-fixo { gap: 6px; padding: 0 10px; } .play-fixo > img { display: none; } .play-fixo button { width: 40px; } .play-fixo .extra { display: none; } }`;
  document.head.append(css);

  const icone = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  const PLAY = icone('M8 5v14l11-7z'), PAUSA = icone('M7 5h4v14H7zM13 5h4v14h-4z');
  const youtube = u => (/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(u) || [])[1];

  // Barra fixa
  const barra = document.createElement('div');
  barra.className = 'play-fixo';
  barra.hidden = true;
  barra.innerHTML = '<img alt=""><div><strong></strong><small></small></div>';
  const botao = (nome, desenho, acao, classe) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = nome;
    b.setAttribute('aria-label', nome);
    b.innerHTML = desenho;
    b.className = classe || '';
    b.onclick = acao;
    barra.append(b);
    return b;
  };
  botao('Vídeo anterior', icone('M6 5h3v14H6zM20 5v14L9 12z'), () => pular(-1));
  const tocar = botao('Tocar', PLAY, alternar, 'tocar');
  botao('Próximo vídeo', icone('M15 5h3v14h-3zM4 5v14l11-7z'), () => pular(1));
  botao('Tela cheia', icone('M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z'), () => quadro ? expandir() : alternar());
  document.body.append(barra);

  let atual, quadro, midia, tocando = false, avisado = false;
  const noAr = /^https?:$/.test(location.protocol);
  const avisar = nome => document.dispatchEvent(new CustomEvent(nome, { detail: atual }));
  // Conta como visto ao passar de 90% do vídeo
  const progresso = (t, total) => { if (!avisado && total > 0 && t / total > 0.9) { avisado = true; avisar('video-visto'); } };
  window.playerFixo = { barra, botao, abrir: a => abrir(a), escolher: a => escolher(a), get atual() { return atual; } };

  const endereco = a => a.dataset.video || a.getAttribute('href') || '';
  const lista = () => [...((atual && atual.closest('section')) || document.querySelector('.pasta-aberta section:not([hidden])') || document).querySelectorAll('.item [data-video], .abrir-video[data-video]')];

  function escolher(a) {
    atual = a;
    const nome = a.dataset.titulo || a.closest('.item')?.querySelector('h3')?.textContent || (a.getAttribute('aria-label') || a.textContent).replace(/^Assistir(: | ao )/, '');
    barra.querySelector('strong').textContent = nome.trim() || 'Vídeo';
    barra.querySelector('small').textContent = a.dataset.pasta || a.closest('section')?.querySelector('h2')?.textContent || '';
    const capa = a.querySelector('img'), id = youtube(endereco(a)), img = barra.querySelector('img');
    const src = capa ? capa.src : id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : '';
    img.style.visibility = src ? '' : 'hidden';
    if (src) img.src = src;
    barra.hidden = false;
    document.body.style.paddingBottom = '92px';
    avisar('video-atual');
  }

  function estado(t) {
    tocando = t;
    tocar.innerHTML = t ? PAUSA : PLAY;
    tocar.title = t ? 'Pausar' : 'Tocar';
    tocar.setAttribute('aria-label', tocar.title);
  }
  const mandar = f => midia.contentWindow.postMessage(JSON.stringify({ event: 'command', func: f, args: [] }), '*');

  function alternar() {
    if (!midia) { const a = atual || lista()[0]; if (a) abrir(a); return; }
    if (midia.localName === 'video') { if (midia.paused) { expandir(); midia.play().catch(() => {}); } else midia.pause(); return; }
    if (!tocando) expandir();
    mandar(tocando ? 'pauseVideo' : 'playVideo');
  }

  // manter: na passagem automática, continua do tamanho em que estava
  function pular(n, manter) {
    const l = lista();
    if (!l.length) return;
    const i = l.indexOf(atual), novo = i < 0 ? l[0] : l[(i + n + l.length) % l.length];
    if (!noAr && youtube(endereco(novo))) return escolher(novo);
    abrir(novo, false, manter && quadro && !quadro.classList.contains('tela-video'));
  }

  // Os botões de cima somem depois de 3 segundos e voltam ao mexer no alto da tela
  let espera;
  function acordar() {
    if (!quadro) return;
    quadro.classList.remove('quieto');
    clearTimeout(espera);
    espera = setTimeout(() => quadro?.classList.add('quieto'), 3000);
  }
  document.addEventListener('mousemove', acordar);
  document.addEventListener('touchstart', acordar, { passive: true });

  function expandir() {
    acordar();
    quadro.classList.add('tela-video');
    quadro.querySelector('.tamanho').textContent = 'Diminuir';
    if (quadro.requestFullscreen) {
      quadro.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    } else if (quadro.webkitRequestFullscreen) quadro.webkitRequestFullscreen();
    else if (midia?.webkitEnterFullscreen) {
      // iPhone: usa a tela cheia do próprio vídeo
      const v = midia;
      v.readyState ? v.webkitEnterFullscreen() : v.addEventListener('loadedmetadata', () => { try { v.webkitEnterFullscreen(); } catch {} }, { once: true });
    }
  }
  // Sai da tela cheia e continua tocando no canto
  function reduzir() {
    if (!quadro) return;
    quadro.classList.remove('tela-video');
    quadro.querySelector('.tamanho').textContent = 'Aumentar';
    if (document.fullscreenElement) document.exitFullscreen();
  }
  // Para o vídeo e fecha a janela. A barra continua embaixo.
  function fechar() {
    if (!quadro) return;
    if (document.fullscreenElement) document.exitFullscreen();
    quadro.remove();
    quadro = midia = null;
    estado(false);
  }

  function avisoLocal(id) {
    const d = document.createElement('dialog');
    d.className = 'compartilhar';
    d.innerHTML = '<h2>Abra pelo ABRIR SITE</h2><button type="button" class="x" aria-label="Fechar">✕</button><p>O YouTube só toca aqui dentro quando o site é aberto pelo arquivo <b>ABRIR SITE</b>, que está na mesma pasta do index.html. Feche esta página e dê dois cliques nele.</p><a target="_blank" rel="noopener">Assistir no YouTube desta vez</a>';
    d.querySelector('a').href = 'https://www.youtube.com/watch?v=' + id;
    d.querySelector('.x').onclick = () => d.close();
    d.onclose = () => d.remove();
    document.body.append(d);
    d.showModal();
  }

  function abrir(a, semSom, pequeno) {
    const url = endereco(a), id = youtube(url);
    if (!url) return;
    escolher(a);
    // O YouTube recusa tocar em página aberta direto do computador (erro 153).
    if (id && !noAr) { fechar(); avisoLocal(id); return; }
    if (!quadro) {
      quadro = document.createElement('div');
      const faixa = document.createElement('div');
      faixa.className = 'janela';
      const tamanho = document.createElement('button');
      tamanho.className = 'tamanho';
      tamanho.onclick = () => quadro.classList.contains('tela-video') ? reduzir() : expandir();
      const x = document.createElement('button');
      x.textContent = 'Fechar ✕';
      x.className = 'fechar';
      x.onclick = fechar;
      faixa.append(tamanho, x);
      quadro.append(faixa);
      document.body.append(quadro);
      quadro.className = 'quadro';
      tamanho.textContent = 'Aumentar';
    }
    if (midia) midia.remove();
    duracao = 0;
    quadro.querySelectorAll('.som, .youtube').forEach(x => x.remove());
    midia = document.createElement(id ? 'iframe' : 'video');
    if (id) {
      midia.allow = 'autoplay; fullscreen; encrypted-media';
      midia.title = 'Vídeo';
      midia.referrerPolicy = 'strict-origin-when-cross-origin';
      midia.src = 'https://www.youtube.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0&enablejsapi=1' + (semSom ? '&mute=1' : '');
      const este = midia;
      // repete o pedido até o YouTube responder; ele passa a informar se está tocando
      respondeu = false;
      estado(false);
      const pedir = setInterval(() => {
        if (respondeu || midia !== este) return clearInterval(pedir);
        este.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*');
      }, 300);
      const l = document.createElement('a');
      l.className = 'youtube';
      l.href = 'https://www.youtube.com/watch?v=' + id;
      l.target = '_blank';
      l.rel = 'noopener';
      l.textContent = 'Abrir no YouTube';
      quadro.querySelector('.janela').prepend(l);
    } else {
      const v = midia;
      v.controls = v.autoplay = v.playsInline = true;
      v.muted = !!semSom;
      v.onplay = () => estado(true);
      v.onpause = () => estado(false);
      v.ontimeupdate = () => progresso(v.currentTime, v.duration);
      v.onended = seguir;
      v.src = url;
    }
    quadro.append(midia);
    avisado = false;
    if (semSom) {
      const s = document.createElement('button');
      s.className = 'som';
      s.textContent = 'Tela cheia com som';
      s.onclick = () => {
        s.remove();
        if (id) { mandar('unMute'); mandar('playVideo'); } else { midia.muted = false; midia.play().catch(() => {}); }
        expandir();
      };
      quadro.querySelector('.janela').prepend(s);
      quadro.classList.add('tela-video');
      quadro.querySelector('.tamanho').textContent = 'Diminuir';
    } else if (!pequeno && !quadro.classList.contains('tela-video')) expandir();
    if (!id) midia.play().catch(e => { if (e.name === 'NotAllowedError') { midia.muted = true; midia.play().catch(() => {}); } });
  }

  let duracao = 0, respondeu = false;
  // Quando um vídeo acaba, toca o próximo da pasta
  function seguir() {
    estado(false);
    if (!avisado) { avisado = true; avisar('video-visto'); }
    const l = lista(), i = l.indexOf(atual);
    if (i >= 0 && i < l.length - 1) pular(1, true);
  }
  addEventListener('message', e => {
    if (!midia || e.source !== midia.contentWindow || typeof e.data !== 'string') return;
    let d;
    try { d = JSON.parse(e.data); } catch { return; }
    respondeu = true;
    const p = d.event === 'onStateChange' ? d.info : d.info && d.info.playerState;
    if (d.info && d.info.duration) duracao = d.info.duration;
    if (d.info && d.info.currentTime) progresso(d.info.currentTime, duracao);
    if (p === 0 && tocando) seguir();
    else if (p === 1 || p === 3) estado(true);
    else if (typeof p === 'number') estado(false);
  });

  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) reduzir(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') reduzir(); });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-video], a[href]');
    if (!a || a.closest('.quadro, dialog')) return;
    const url = endereco(a);
    if (!a.hasAttribute('data-video') && !youtube(url) && !/\.(mp4|webm|mov|m4v|ogv)([?#]|$)/i.test(url)) return;
    e.preventDefault();
    abrir(a);
  });

  let iniciou = false;
  function auto() {
    const a = document.querySelector('[data-auto][data-video]'), p = document.body.hasAttribute('data-player');
    if (a && !iniciou) { iniciou = true; abrir(a, true); }
    else if (p && !atual) {
      barra.querySelector('strong').textContent = 'Nenhum vídeo escolhido';
      barra.querySelector('img').style.visibility = 'hidden';
      barra.hidden = false;
      document.body.style.paddingBottom = '92px';
    }
  }
  if (document.readyState === 'complete') auto(); else addEventListener('load', auto);
  addEventListener('midia-pronta', auto);
})();
