(() => {
  const abertura = document.querySelector(".cine");
  if (!abertura || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const telaPequena = matchMedia(abertura.querySelector("picture source").media);
  const hero = abertura.querySelector(".hero");
  const video = abertura.querySelector(".cine-video");
  const titulo = abertura.querySelector(".hero-titles");
  const frases = [...titulo.children];
  let animacao = null;
  let conjunto = 0;
  let progresso = 0;
  let instanteAnterior;
  let destravado = false;

  const limitar = valor => Math.min(1, Math.max(0, valor));

  function fade(inicio, fim) {
    const t = limitar((progresso - inicio) / (fim - inicio));
    return t * t * (3 - 2 * t);
  }

  function agendar() {
    if (animacao === null) animacao = requestAnimationFrame(atualizar);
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
  }

  function carregarVideo() {
    destravado = false;
    conjunto++;
    video.classList.remove("pronto");
    const formato = telaPequena.matches ? "mobile" : "desktop";
    video.poster = `assets/hero-scroll-${formato}-poster.jpg`;
    video.src = `assets/hero-scroll-${formato}.mp4`;
  }

  function destravarVideo() {
    if (destravado || video.error) return;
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

  video.addEventListener("error", () => video.classList.remove("pronto"));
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
  addEventListener("resize", agendar);
  telaPequena.addEventListener("change", carregarVideo);
  carregarVideo();
})();
