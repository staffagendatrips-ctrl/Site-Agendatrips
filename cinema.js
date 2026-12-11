(() => {
  const abertura = document.querySelector(".cine");
  const canvas = abertura?.querySelector(".cine-canvas");
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)");
  if (!canvas || reduzir.matches) return;

  const contexto = canvas.getContext("2d", { alpha: false });
  if (!contexto) return;

  const { total, desktop, mobile } = window.SITE.frames;
  const telaPequena = matchMedia("(max-width: 760px) and (orientation: portrait)");
  const quadrosProntos = new Map();
  const solicitados = new Set();
  const ordem = [...new Set([1, total, ...[8, 4, 2, 1].flatMap(passo =>
    Array.from({ length: Math.ceil(total / passo) }, (_, i) => i * passo + 1)
  )])];
  let animacao = null;
  let desenhado = 0;
  let fila = 0;
  let conjunto = 0;

  function agendar() {
    if (animacao === null) animacao = requestAnimationFrame(atualizar);
  }

  function carregar(numero) {
    if (solicitados.has(numero)) return Promise.resolve();
    solicitados.add(numero);
    const imagem = new Image();
    const atual = conjunto;
    const caminho = telaPequena.matches ? mobile : desktop;
    return new Promise(resolve => {
      imagem.onload = () => {
        if (atual === conjunto) {
          quadrosProntos.set(numero, imagem);
          agendar();
        }
        resolve();
      };
      imagem.onerror = resolve;
      imagem.src = caminho.replace("{n}", String(numero).padStart(4, "0"));
    });
  }

  function atualizar() {
    animacao = null;
    const hero = abertura.firstElementChild;
    const curso = Math.max(1, abertura.offsetHeight - hero.offsetHeight);
    const progresso = Math.min(1, Math.max(0, -abertura.getBoundingClientRect().top / curso));
    const alvo = 1 + Math.round(progresso * (total - 1));
    carregar(alvo);

    let proximo = 0;
    for (const numero of quadrosProntos.keys()) {
      if (!proximo || Math.abs(numero - alvo) < Math.abs(proximo - alvo)) proximo = numero;
    }
    if (!proximo || proximo === desenhado) return;

    const imagem = quadrosProntos.get(proximo);
    const escala = Math.max(canvas.width / imagem.width, canvas.height / imagem.height);
    const largura = imagem.width * escala;
    const altura = imagem.height * escala;
    contexto.drawImage(imagem, (canvas.width - largura) / 2, (canvas.height - altura) / 2, largura, altura);
    desenhado = proximo;
    canvas.classList.add("pronto");
  }

  function redimensionar() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    desenhado = 0;
    agendar();
  }

  async function preencher(atual) {
    while (atual === conjunto && fila < ordem.length) {
      await carregar(ordem[fila++]);
    }
  }

  function carregarConjunto() {
    conjunto++;
    fila = 0;
    desenhado = 0;
    quadrosProntos.clear();
    solicitados.clear();
    for (let i = 0; i < 4; i++) preencher(conjunto);
    agendar();
  }

  addEventListener("scroll", agendar, { passive: true });
  addEventListener("resize", redimensionar);
  telaPequena.addEventListener("change", carregarConjunto);
  redimensionar();
  carregarConjunto();
})();
