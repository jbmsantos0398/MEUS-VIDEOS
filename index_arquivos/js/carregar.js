// Lê o links.js de cada pasta da lista
const CONTEUDO = new Map(PASTAS.map(p => [p, []]));

function links(texto) {
  const pasta = PASTAS[document.currentScript.dataset.n];
  for (const linha of texto.split('\n')) {
    const l = linha.trim();
    if (!l || l.startsWith('//')) continue;
    // Nome | endereço | Categoria, Categoria   (as categorias são opcionais)
    const p = l.split('|').map(x => x.trim());
    const ehEndereco = x => /^https?:\/\//i.test(x) || /\.\w{2,5}$/.test(x);
    const categorias = p.length > 2 && !ehEndereco(p.at(-1)) ? p.pop().split(',').map(x => x.trim()).filter(Boolean) : [];
    const endereco = p.pop(), nome = p.join(' | ');
    if (!endereco || /^(javascript|data|vbscript):/i.test(endereco)) continue;
    const externo = /^https?:/i.test(endereco);
    const url = externo ? endereco : 'index_arquivos/' + [...pasta.split('/'), ...endereco.split('/')].map(encodeURIComponent).join('/');
    CONTEUDO.get(pasta).push({ nome: nome || endereco.replace(/^https?:\/\/(www\.)?/, ''), url, categorias });
  }
}

PASTAS.forEach((p, n) => {
  const s = 'index_arquivos/' + p.split('/').map(encodeURIComponent).join('/') + '/links.js';
  document.write('<script data-n="' + n + '" src="' + s.replace(/"/g, '%22') + '"><\/script>');
});
