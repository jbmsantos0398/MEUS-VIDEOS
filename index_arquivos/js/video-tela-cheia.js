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
    .quadro.tela-video { padding-top: 48px; background: #000; }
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
  botao('Tela cheia', icone('M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z'), () => quadro ? expandir() : atual && abrir(atual));
  document.body.append(barra);

  let atual, quadro, midia, tocando = false, avisado = false;
  const avisar = nome => document.dispatchEvent(new CustomEvent(nome, { detail: atual }));
  // Conta como visto ao passar de 90% do vídeo
  const progresso = (t, total) => { if (!avisado && total > 0 && t / total > 0.9) { avisado = true; avisar('video-visto'); } };
  window.playerFixo = { barra, botao, abrir: a => abrir(a), escolher: a => escolher(a), get atual() { return atual; } };

  const endereco = a => a.dataset.video || a.getAttribute('href') || '';
  const lista = () => [...((atual && atual.closest('section')) || document).querySelectorAll('.item [data-video], .abrir-video[data-video]')];

  function escolher(a) {
    // o destaque usa o mesmo vídeo que está na pasta, para anterior e próximo funcionarem
    if (!a.closest('.item')) a = [...document.querySelectorAll('.item [data-video]')].find(v => v.dataset.video === a.dataset.video) || a;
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
    if (!midia) { if (atual) abrir(atual); return; }
    if (midia.localName === 'video') { midia.paused ? midia.play() : midia.pause(); return; }
    mandar(tocando ? 'pauseVideo' : 'playVideo');
    estado(!tocando);
  }

  function pular(n) {
    const l = lista();
    if (!l.length) return;
    const i = l.indexOf(atual);
    abrir(l[(i + n + l.length) % l.length], false, quadro && !quadro.classList.contains('tela-video'));
  }

  function expandir() {
    quadro.classList.add('tela-video');
    quadro.querySelector('.tamanho').textContent = 'Diminuir';
    if (quadro.requestFullscreen) quadro.requestFullscreen().catch(() => {});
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

  function abrir(a, semSom, pequeno) {
    const url = endereco(a), id = youtube(url);
    if (!url) return;
    escolher(a);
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
    quadro.querySelector('.som')?.remove();
    midia = document.createElement(id ? 'iframe' : 'video');
    if (id) {
      midia.allow = 'autoplay; fullscreen; encrypted-media';
      midia.title = 'Vídeo';
      midia.referrerPolicy = 'strict-origin-when-cross-origin';
      midia.src = 'https://www.youtube.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0&enablejsapi=1' + (semSom ? '&mute=1' : '');
      const este = midia;
      midia.onload = () => este.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*');
      estado(true);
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
        if (id) { mandar('unMute'); mandar('playVideo'); } else { midia.muted = false; midia.play(); }
        expandir();
      };
      quadro.querySelector('.janela').prepend(s);
      quadro.classList.add('tela-video');
      quadro.querySelector('.tamanho').textContent = 'Diminuir';
    } else if (!pequeno && !quadro.classList.contains('tela-video')) expandir();
    if (!id) midia.play().catch(e => { if (e.name === 'NotAllowedError') { midia.muted = true; midia.play().catch(() => {}); } });
  }

  let duracao = 0;
  // Quando um vídeo acaba, toca o próximo da pasta
  function seguir() {
    estado(false);
    if (!avisado) { avisado = true; avisar('video-visto'); }
    const l = lista(), i = l.indexOf(atual);
    if (i >= 0 && i < l.length - 1) pular(1);
  }
  addEventListener('message', e => {
    if (!midia || e.source !== midia.contentWindow || typeof e.data !== 'string') return;
    let d;
    try { d = JSON.parse(e.data); } catch { return; }
    const p = d.event === 'onStateChange' ? d.info : d.info && d.info.playerState;
    if (d.info && d.info.duration) duracao = d.info.duration;
    if (d.info && d.info.currentTime) progresso(d.info.currentTime, duracao);
    if (p === 1) estado(true);
    if (p === 2) estado(false);
    if (p === 0 && tocando) seguir();
  });

  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) reduzir(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') reduzir(); });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-video], a[href]');
    if (!a) return;
    const url = endereco(a);
    if (!a.hasAttribute('data-video') && !youtube(url) && !/\.(mp4|webm|mov|m4v|ogv)([?#]|$)/i.test(url)) return;
    e.preventDefault();
    abrir(a);
  });

  let iniciou = false;
  function auto() {
    const a = document.querySelector('[data-auto][data-video]'), p = document.querySelector('.assistir[data-video]') || document.querySelector('.item [data-video]');
    if (a && !iniciou) { iniciou = true; abrir(a, true); }
    else if (p && !atual && document.body.hasAttribute('data-player')) escolher(p);
  }
  if (document.readyState === 'complete') auto(); else addEventListener('load', auto);
  addEventListener('midia-pronta', auto);
})();
