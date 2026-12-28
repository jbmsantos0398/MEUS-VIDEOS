// Lê o links.js de cada pasta da lista
const CONTEUDO = new Map(PASTAS.map(p => [p, []]));

function links(texto) {
  const pasta = PASTAS[document.currentScript.dataset.n];
  for (const linha of texto.split('\n')) {
    const l = linha.trim();
    if (!l || l.startsWith('//')) continue;
    const i = l.lastIndexOf('|');
    const endereco = l.slice(i + 1).trim();
    if (!endereco || /^(javascript|data|vbscript):/i.test(endereco)) continue;
    const externo = /^https?:/i.test(endereco);
    const url = externo ? endereco : 'index_arquivos/' + [...pasta.split('/'), ...endereco.split('/')].map(encodeURIComponent).join('/');
    CONTEUDO.get(pasta).push({ nome: i > 0 ? l.slice(0, i).trim() : endereco.replace(/^https?:\/\/(www\.)?/, ''), url });
  }
}

PASTAS.forEach((p, n) => {
  const s = 'index_arquivos/' + p.split('/').map(encodeURIComponent).join('/') + '/links.js';
  document.write('<script data-n="' + n + '" src="' + s.replace(/"/g, '%22') + '"><\/script>');
});
