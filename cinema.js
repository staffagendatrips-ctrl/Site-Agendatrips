(() => {
  const abertura = document.querySelector(".cine");
  const canvas = abertura?.querySelector(".cine-canvas");
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)");
  if (!canvas || reduzir.matches) return;

  const contexto = canvas.getContext("2d", { alpha: false });

  const { total, desktop, mobile } = window.SITE.frames;
  const telaPequena = matchMedia(abertura.querySelector("picture source").media);
  const hero = abertura.querySelector(".hero");
  const video = abertura.querySelector(".cine-video");
  const titulo = abertura.querySelector(".hero-titles");
  const frases = [...titulo.children];
  const quadrosProntos = new Map();
  const solicitados = new Set();
  const ordem = [...new Set([1, total, ...[8, 4, 2, 1].flatMap(passo =>
    Array.from({ length: Math.ceil(total / passo) }, (_, i) => i * passo + 1)
  )])];
  let animacao = null;
  let desenhado = 0;
  let fila = 0;
  let conjunto = 0;
  let progresso = 0;
  let instanteAnterior;
  let usandoQuadros = false;
  let destravado = false;

  const limitar = valor => Math.min(1, Math.max(0, valor));

  function fade(inicio, fim) {
    const t = limitar((progresso - inicio) / (fim - inicio));
    return t * t * (3 - 2 * t);
  }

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

  function atualizar(instante) {
    animacao = null;
    const area = abertura.getBoundingClientRect();
    const curso = Math.max(1, area.bottom + scrollY - hero.offsetHeight);
    const destino = limitar(scrollY / curso);
    const intervalo = instanteAnterior === undefined ? 16 : instante - instanteAnterior;
    progresso += (destino - progresso) * (1 - Math.exp(-intervalo / 75));
    if (Math.abs(destino - progresso) < 0.0001) {
      progresso = destino;
      instanteAnterior = undefined;
    } else {
      instanteAnterior = instante;
      agendar();
    }

    const anoitecer = fade(0.30, 0.38);
    const noite = fade(0.62, 0.70);
    frases[0].style.opacity = 1 - anoitecer;
    frases[1].style.opacity = anoitecer - noite;
    frases[2].style.opacity = noite;

    if (!video.seeking && video.readyState >= 1 && Number.isFinite(video.duration)) {
      const tempo = progresso * Math.max(0, video.duration - 0.001);
      if (Math.abs(video.currentTime - tempo) > 0.0005) video.currentTime = tempo;
    }
    if (usandoQuadros) desenharQuadro();
  }

  function desenharQuadro() {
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
    if (!contexto || usandoQuadros) return;
    usandoQuadros = true;
    video.classList.remove("pronto");
    conjunto++;
    fila = 0;
    desenhado = 0;
    quadrosProntos.clear();
    solicitados.clear();
    for (let i = 0; i < 4; i++) preencher(conjunto);
    agendar();
  }

  function carregarVideo() {
    usandoQuadros = false;
    destravado = false;
    conjunto++;
    canvas.classList.remove("pronto");
    video.classList.remove("pronto");
    const formato = telaPequena.matches ? "mobile" : "desktop";
    video.poster = `assets/hero-scroll-${formato}-poster.jpg`;
    video.src = `assets/hero-scroll-${formato}.mp4`;
  }

  function destravarVideo() {
    if (destravado || usandoQuadros) return;
    destravado = true;
    const atual = conjunto;
    video.play().then(() => {
      if (atual !== conjunto) return;
      video.pause();
      agendar();
    }).catch(() => {
      if (atual === conjunto) destravado = false;
    });
  }

  video.addEventListener("error", carregarConjunto);
  video.addEventListener("loadedmetadata", agendar);
  video.addEventListener("seeked", agendar);
  video.addEventListener("loadeddata", () => {
    video.classList.add("pronto");
    agendar();
  });
  addEventListener("touchstart", destravarVideo, { passive: true });
  addEventListener("touchend", destravarVideo, { passive: true });
  addEventListener("click", destravarVideo);
  addEventListener("scroll", agendar, { passive: true });
  addEventListener("resize", redimensionar);
  telaPequena.addEventListener("change", carregarVideo);
  redimensionar();
  carregarVideo();
})();
