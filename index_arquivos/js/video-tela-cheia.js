// Abre os vídeos em tela cheia, tocando com som. Ao sair da tela cheia, o vídeo fecha.
// Funciona em <button data-video="..."> e em links para .mp4, .webm ou YouTube.
(() => {
  const css = document.createElement('style');
  css.textContent = `
    .abrir-video { position: relative; display: block; width: 100%; aspect-ratio: 16/9; padding: 0; border: 0; border-radius: 10px; overflow: hidden; background: #26262d; color: #fff; cursor: pointer; }
    .abrir-video img, .abrir-video video { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
    .abrir-video::after { content: ''; position: absolute; border-radius: 50%; background: #000b url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M9 7v10l8-5z'/%3E%3C/svg%3E"); }
    .tela-video { position: fixed; inset: 0; z-index: 99999; background: #000; color: #fff; }
    .tela-video > video, .tela-video > iframe { width: 100%; height: 100%; border: 0; display: block; object-fit: contain; }
    .tela-video > .adulto { position: absolute; z-index: 1; top: 60px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 12px; width: max-content; max-width: calc(100% - 32px); padding: 12px 18px; border-radius: 8px; background: #000d; font-size: 17px; font-weight: 600; pointer-events: none; }
    .tela-video > .adulto b { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border-radius: 6px; background: #d41414; font-size: 20px; }
    .tela-video > .recado { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 14px; padding: 24px; text-align: center; font-size: 20px; }
    .tela-video > .recado a { color: #fff; }`;
  document.head.append(css);

  const noAr = /^https?:$/.test(location.protocol);
  const youtube = u => (/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(u) || [])[1];
  const endereco = a => a.dataset.video || a.getAttribute('href') || '';

  let atual, tela, midia, avisado, duracao, respondeu, naPilha = false, ignorar = false;

  // Conta como visto ao passar de 90% do vídeo
  function visto() {
    if (avisado) return;
    avisado = true;
    document.dispatchEvent(new CustomEvent('video-visto', { detail: atual }));
  }
  const progresso = (t, total) => { if (total > 0 && t / total > 0.9) visto(); };

  function fechar() {
    if (!tela) return;
    const t = tela;
    tela = midia = null;
    t.remove();
    if (naPilha) { naPilha = false; ignorar = true; history.back(); }
    if (document.fullscreenElement) document.exitFullscreen();
    atual?.focus({ preventScroll: true });
  }

  function telaCheia() {
    if (document.fullscreenElement === tela) return;
    if (tela.requestFullscreen) {
      tela.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    } else if (tela.webkitRequestFullscreen) tela.webkitRequestFullscreen();
    else if (midia?.webkitEnterFullscreen) {
      // iPhone: usa a tela cheia do próprio vídeo
      const v = midia;
      v.addEventListener('webkitendfullscreen', fechar);
      v.addEventListener('loadedmetadata', () => { try { v.webkitEnterFullscreen(); } catch {} }, { once: true });
    }
  }

  function abrir(a) {
    const url = endereco(a), id = youtube(url);
    if (!url) return;
    atual = a;
    avisado = respondeu = false;
    duracao = 0;
    if (!tela) {
      tela = document.createElement('div');
      tela.className = 'tela-video';
      document.body.append(tela);
      // assim o botão ou gesto de voltar fecha o vídeo
      try { history.pushState(null, '', location.href); naPilha = true; } catch {}
    }
    midia?.remove();
    tela.querySelector('.recado')?.remove();
    midia = null;

    if (id && !noAr) {
      // O YouTube recusa tocar em página aberta direto do computador (erro 153)
      const r = document.createElement('div');
      r.className = 'recado';
      r.innerHTML = '<div>Para este vídeo tocar aqui, abra o site pelo arquivo <b>ABRIR SITE</b>.</div><a target="_blank" rel="noopener">Assistir no YouTube</a><a href="#">Voltar</a>';
      r.querySelector('a').href = 'https://www.youtube.com/watch?v=' + id;
      r.lastChild.onclick = e => { e.preventDefault(); fechar(); };
      tela.prepend(r);
    } else if (id) {
      const f = midia = document.createElement('iframe');
      f.title = 'Vídeo';
      f.allow = 'autoplay; fullscreen; encrypted-media';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.src = 'https://www.youtube.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0&enablejsapi=1';
      // pede ao YouTube para informar quando o vídeo termina
      const pedir = setInterval(() => {
        if (respondeu || midia !== f) return clearInterval(pedir);
        f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*');
      }, 300);
      tela.prepend(f);
    } else {
      const v = midia = document.createElement('video');
      v.controls = v.autoplay = v.playsInline = true;
      v.ontimeupdate = () => progresso(v.currentTime, v.duration);
      v.onended = seguir;
      v.src = url;
      tela.prepend(v);
      v.play().catch(e => { if (e.name === 'NotAllowedError') { v.muted = true; v.play().catch(() => {}); } });
    }
    // Advertência nos primeiros segundos dos vídeos adultos
    tela.querySelector('.adulto')?.remove();
    if (a.closest('[data-adulto]')) {
      const d = document.createElement('div');
      d.className = 'adulto';
      d.innerHTML = '<b>18</b><span>Conteúdo adulto. Impróprio para menores de 18 anos.</span>';
      tela.append(d);
      setTimeout(() => d.remove(), 6000);
    }
    telaCheia();
  }

  // Quando um vídeo termina, toca o próximo da pasta; no último, fecha
  function seguir() {
    visto();
    const l = [...(atual.closest('section') || document).querySelectorAll('.item [data-video]')], i = l.indexOf(atual);
    if (i >= 0 && i < l.length - 1) abrir(l[i + 1]); else fechar();
  }

  addEventListener('message', e => {
    if (!midia || e.source !== midia.contentWindow || typeof e.data !== 'string') return;
    let d;
    try { d = JSON.parse(e.data); } catch { return; }
    respondeu = true;
    if (d.info?.duration) duracao = d.info.duration;
    if (d.info?.currentTime) progresso(d.info.currentTime, duracao);
    if (d.event === 'onStateChange' && d.info === 0) seguir();
  });

  addEventListener('popstate', e => {
    // voltar com o vídeo aberto só fecha o vídeo; a página de trás fica como estava
    if (!tela && !ignorar) return;
    e.stopImmediatePropagation();
    ignorar = false;
    if (tela) { naPilha = false; fechar(); }
  }, true);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) fechar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-video], a[href]');
    if (!a || a.closest('.tela-video, dialog')) return;
    const url = endereco(a);
    if (!a.hasAttribute('data-video') && !youtube(url) && !/\.(mp4|webm|mov|m4v|ogv)([?#]|$)/i.test(url)) return;
    e.preventDefault();
    abrir(a);
  });
})();
