(() => {
  const abertura = document.querySelector(".cine");
  if (!abertura || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const hero = abertura.querySelector(".hero");
  const video = abertura.querySelector(".cine-video");
  const frases = [...hero.querySelector(".hero-titles").children];
  const telaPequena = matchMedia(hero.querySelector("picture source").media);
  let animacao = null;
  let progresso = 0;
  let instanteAnterior;
  let espera;
  let fonte = 0;
  let destravando = false;
  let destravado = false;
  let quadroSolicitado = false;

  const limitar = valor => Math.min(1, Math.max(0, valor));

  function fade(inicio, fim) {
    const t = limitar((progresso - inicio) / (fim - inicio));
    return t * t * (3 - 2 * t);
  }

  function agendar() {
    if (animacao === null) animacao = requestAnimationFrame(atualizar);
  }

  function mostrarPoster() {
    clearTimeout(espera);
    espera = undefined;
    video.classList.remove("pronto");
  }

  function atualizar(instante) {
    animacao = null;
    const area = abertura.getBoundingClientRect();
    const fimFixo = area.bottom + scrollY - hero.offsetHeight;
    // No celular, deixe o último quadro assentar antes de liberar o sticky.
    const margemFinal = telaPequena.matches ? hero.offsetHeight * 0.14 : 0;
    const curso = Math.max(1, fimFixo - margemFinal);
    const alvo = limitar(scrollY / curso);
    const intervalo = instanteAnterior === undefined ? 16 : instante - instanteAnterior;
    progresso += (alvo - progresso) * (1 - Math.exp(-intervalo / 75));
    if (Math.abs(alvo - progresso) < 0.0001) {
      progresso = alvo;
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

    if (video.error || video.seeking || video.readyState < 1 ||
        !Number.isFinite(video.duration)) return;

    const tempo = progresso * Math.max(0, video.duration - 0.05);
    if (Math.abs(video.currentTime - tempo) > 0.001) {
      clearTimeout(espera);
      espera = setTimeout(mostrarPoster, 1200);
      quadroSolicitado = true;
      video.currentTime = tempo;
    }
  }

  function carregarVideo() {
    fonte++;
    quadroSolicitado = false;
    destravando = false;
    destravado = false;
    mostrarPoster();
    const formato = telaPequena.matches ? "mobile" : "desktop";
    video.muted = true;
    video.poster = `assets/hero-scroll-${formato}-poster-v2.jpg`;
    video.src = `assets/hero-scroll-${formato}-v2.mp4`;
    agendar();
  }

  function destravarVideo() {
    if (destravando || destravado || video.error) return;
    const atual = fonte;
    destravando = true;
    video.play().then(() => {
      if (fonte !== atual) return;
      video.pause();
      destravado = true;
    }).catch(() => {
      // Um próximo toque pode ser aceito se o navegador bloqueou a rolagem.
    }).finally(() => {
      if (fonte !== atual) return;
      destravando = false;
      agendar();
    });
  }

  video.addEventListener("error", mostrarPoster);
  video.addEventListener("loadedmetadata", agendar);
  function mostrarQuadro() {
    if (quadroSolicitado && !video.seeking && video.readyState >= 2 && !video.error) {
      clearTimeout(espera);
      espera = undefined;
      video.classList.add("pronto");
    }
    agendar();
  }

  video.addEventListener("loadeddata", mostrarQuadro);
  video.addEventListener("seeked", mostrarQuadro);

  addEventListener("touchend", destravarVideo, { passive: true });
  addEventListener("click", destravarVideo);
  addEventListener("scroll", () => {
    if (telaPequena.matches) destravarVideo();
    agendar();
  }, { passive: true, once: true });
  addEventListener("scroll", agendar, { passive: true });
  addEventListener("resize", agendar);
  telaPequena.addEventListener("change", carregarVideo);
  carregarVideo();
})();

