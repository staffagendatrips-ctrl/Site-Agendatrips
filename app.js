"use strict";

const whatsapp = "5511964134687";
const email = "agendatrips@gmail.com";
const mensagemPadrao = "Olá! Conheci a Agendatrips pelo site e gostaria de saber mais sobre as próximas aventuras e como reservar minha vaga.";

if (/^[1-9][0-9]{10,14}$/.test(whatsapp)) {
  document.querySelectorAll("[data-contact]").forEach(link => {
    const { destino, data } = link.dataset;
    const mensagem = destino
      ? "Olá! Gostaria de saber mais sobre a excursão para " + destino + (data ? " na data " + data : "") + " e como reservar minha vaga."
      : mensagemPadrao;
    link.href = "https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(mensagem);
    if (link.classList.contains("float")) {
      link.hidden = false;
      link.setAttribute("aria-label", "Fale com a Agendatrips no WhatsApp");
    }
  });
}

const contato = document.querySelector("#contato-form");
contato?.addEventListener("submit", event => {
  event.preventDefault();
  const campos = new FormData(contato);
  const corpo = ["Nome: " + campos.get("nome"), "E-mail: " + campos.get("email"), "", campos.get("mensagem")].join("\r\n");
  location.href = "mailto:" + email + "?subject=" + encodeURIComponent("Contato pelo site Agendatrips") + "&body=" + encodeURIComponent(corpo);
});

const filtros = document.querySelector("#filtros");
if (filtros) {
  const roteiros = [...document.querySelectorAll(".card")];
  const status = document.querySelector("#resultados");

  function atualizar() {
    const selecionados = [...new FormData(filtros)].filter(([, valor]) => valor);
    let total = 0;
    roteiros.forEach(roteiro => {
      const aparece = !roteiro.hasAttribute("data-viagem-passiva") && selecionados.every(([chave, valor]) => roteiro.dataset[chave] === valor);
      roteiro.hidden = !aparece;
      total += Number(aparece);
    });
    status.textContent = total === 0 ? "Nenhum roteiro encontrado para os filtros selecionados." : total === 1 ? "1 roteiro encontrado" : total + " roteiros encontrados";
  }

  filtros.addEventListener("change", atualizar);
  filtros.addEventListener("reset", () => requestAnimationFrame(atualizar));
  atualizar();
}

const abertura = document.querySelector(".cine");
if (abertura && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let framePendente = false;

  function atualizarAbertura() {
    const distancia = Math.max(1, abertura.offsetHeight - abertura.firstElementChild.offsetHeight);
    const progresso = Math.min(1, Math.max(0, -abertura.getBoundingClientRect().top / distancia));
    abertura.style.setProperty("--zoom", 1.02 + progresso * 0.24);
    framePendente = false;
  }

  addEventListener("scroll", () => {
    if (!framePendente) {
      framePendente = true;
      requestAnimationFrame(atualizarAbertura);
    }
  }, { passive: true });
  addEventListener("resize", atualizarAbertura);
  atualizarAbertura();
}

document.querySelectorAll('img[src*="/commons/thumb/"]').forEach(img => {
  function recuperarImagem() {
    const miniatura = img.getAttribute("src");
    if (miniatura.includes("/commons/thumb/")) {
      img.src = miniatura.replace("/commons/thumb/", "/commons/").replace(/\/[^/]+$/, "");
    } else {
      img.style.visibility = "hidden";
    }
  }
  img.addEventListener("error", recuperarImagem);
  if (img.complete && !img.naturalWidth) recuperarImagem();
});
if (abertura && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const plano = abertura.querySelector(".hero-img");
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.setAttribute("aria-hidden", "true");
  plano.append(video);

  let acampamento = true;
  let anoitecer = true;
  const controle = document.createElement("button");
  controle.className = "video-control";
  controle.type = "button";
  controle.hidden = true;
  controle.textContent = "Pausar vídeo";
  abertura.querySelector(".hero-btm").prepend(controle);
  controle.addEventListener("click", () => {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  });
  video.addEventListener("play", () => { controle.textContent = "Pausar vídeo"; });
  video.addEventListener("pause", () => { controle.textContent = "Reproduzir vídeo"; });

  function sincronizarVideo() {
    if ((!anoitecer && acampamento) || !Number.isFinite(video.duration) || video.seeking) return;
    const distancia = Math.max(1, abertura.offsetHeight - abertura.firstElementChild.offsetHeight);
    const progresso = Math.min(1, Math.max(0, -abertura.getBoundingClientRect().top / distancia));
    const tempo = progresso * Math.max(0, video.duration - 0.05);
    if (Math.abs(video.currentTime - tempo) >= 0.035) video.currentTime = tempo;
  }

  video.addEventListener("loadeddata", () => {
    plano.classList.add("video-pronto");
    if (!anoitecer && acampamento) {
      controle.hidden = false;
      video.play().catch(() => { controle.textContent = "Reproduzir vídeo"; });
    }
    sincronizarVideo();
  });
  video.addEventListener("seeked", sincronizarVideo);
  video.addEventListener("error", () => {
    plano.classList.remove("video-pronto");
    controle.hidden = true;
    if (anoitecer) {
      anoitecer = false;
      video.loop = true;
      video.src = "assets/acampamento.mp4";
      return;
    }
    if (acampamento) {
      acampamento = false;
      video.loop = false;
      video.src = "assets/trekking.mp4";
    }
  });
  addEventListener("scroll", sincronizarVideo, { passive: true });
  addEventListener("resize", sincronizarVideo);
  video.src = "assets/anoitecer.mp4";
}
const reserva = document.querySelector("#reserva-form");
if (reserva) {
  const roteiro = reserva.elements.namedItem("roteiro");
  const passageiros = reserva.elements.namedItem("passageiros");
  const pagamento = reserva.elements.namedItem("pagamento");
  const formas = new Map([["pix", "Pix"], ["cartao", "Cartão"]]);
  const cupom = reserva.elements.namedItem("cupom");
  const cupomStatus = document.querySelector("#cupom-status");
  const resumoCupom = document.querySelector("#resumo-cupom");
  const codigoResumo = document.querySelector("#reserva-cupom-codigo");
  const cuponsCadastrados = new Map([["UBUNTU10", 10]]);
  let codigoCupom = "";

  cupom.addEventListener("input", () => {
    codigoCupom = "";
    resumoCupom.hidden = true;
    atualizarResumo();
    cupomStatus.textContent = "O desconto é calculado sobre o valor confirmado pela equipe.";
  });

  document.querySelector("#incluir-cupom").addEventListener("click", () => {
    const codigo = cupom.value.trim();
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(codigo)) {
      cupomStatus.textContent = "Informe um código com letras, números, hífen ou sublinhado.";
      cupom.focus();
      return;
    }
    const desconto = cuponsCadastrados.get(codigo.toUpperCase());
    codigoCupom = desconto ? codigo.toUpperCase() : codigo;
    codigoResumo.textContent = desconto ? codigoCupom + " · " + desconto + "% de desconto" : codigoCupom;
    resumoCupom.hidden = false;
    atualizarResumo();
    cupomStatus.textContent = desconto
      ? "Cupom aplicado. O desconto de " + desconto + "% vale para todos os roteiros."
      : "Cupom incluído na solicitação. Validação pendente.";
  });

  const selecionado = new URLSearchParams(location.hash.slice(1)).get("roteiro");
  const opcaoSelecionada = [...roteiro.options].find(opcao => opcao.value === selecionado);
  if (opcaoSelecionada?.disabled) {
    document.querySelector("#reserva-aviso").textContent = "O roteiro escolhido está indisponível. Selecione outra viagem para continuar.";
  } else if (opcaoSelecionada) roteiro.value = selecionado;

  function atualizarResumo() {
    const opcao = roteiro.selectedOptions[0];
    const { data, precoCentavos, vagas } = opcao.dataset;
    if (vagas) passageiros.max = vagas;
    else passageiros.removeAttribute("max");
    document.querySelector("#reserva-roteiro").textContent = opcao.textContent;
    document.querySelector("#reserva-data").textContent = data || "A confirmar";
    document.querySelector("#reserva-vagas").textContent = vagas || "Sob consulta";
    const desconto = cuponsCadastrados.get(codigoCupom) ?? 0;
    const total = Math.round(Number(precoCentavos) * Number(passageiros.value) * (100 - desconto) / 100);
    document.querySelector("#reserva-total").textContent = precoCentavos && passageiros.validity.valid
      ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(total / 100)
      : "Sob consulta";
    document.querySelector("#reserva-passageiros").textContent = passageiros.validity.valid ? passageiros.value : "—";
    document.querySelector("#reserva-pagamento").textContent = formas.get(pagamento.value) ?? "A combinar";
  }

  reserva.addEventListener("input", atualizarResumo);
  reserva.addEventListener("change", atualizarResumo);
  reserva.addEventListener("submit", evento => {
    evento.preventDefault();
    if (!reserva.reportValidity() || roteiro.selectedOptions[0]?.disabled) return;
    const destino = roteiro.selectedOptions[0].textContent;
    const quantidade = Number(passageiros.value);
    const grupo = quantidade === 1 ? "1 passageiro" : quantidade + " passageiros";
    const forma = formas.get(pagamento.value);
    const data = roteiro.selectedOptions[0].dataset.data;
    const pedido = "Olá! Gostaria de solicitar uma reserva para " + destino + (data ? " em " + data : "") + ", para " + grupo + ".";
    const pagamentoPedido = forma
      ? " Minha preferência é pagar por " + forma + ". Podem confirmar a data, as vagas e o valor e enviar o link de pagamento?"
      : " Podem confirmar a data, as vagas, o valor e as formas de pagamento?";
    const desconto = cuponsCadastrados.get(codigoCupom);
    const cupomPedido = desconto
      ? " Cupom " + codigoCupom + " (" + desconto + "% de desconto)."
      : codigoCupom ? " Cupom para validação: " + codigoCupom + "." : "";
    const mensagem = pedido + pagamentoPedido + cupomPedido;
    location.href = "https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(mensagem);
  });
  atualizarResumo();
}

const carrossel = document.querySelector("#trilha-carrossel");
if (carrossel) {
  const anterior = document.querySelector("[data-carousel-prev]");
  const proximo = document.querySelector("[data-carousel-next]");

  function atualizarSetas() {
    const limite = Math.max(0, carrossel.scrollWidth - carrossel.clientWidth);
    anterior.disabled = carrossel.scrollLeft <= 1;
    proximo.disabled = carrossel.scrollLeft >= limite - 1;
    anterior.parentElement.hidden = limite <= 1;
  }

  function moverCarrossel(direcao) {
    const [primeiro, segundo] = [...carrossel.children].filter(card => !card.hidden);
    if (!segundo) return;
    const passo = segundo.getBoundingClientRect().left - primeiro.getBoundingClientRect().left;
    const suave = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    carrossel.scrollBy({ left: passo * direcao, behavior: suave ? "smooth" : "instant" });
  }

  anterior.addEventListener("click", () => moverCarrossel(-1));
  proximo.addEventListener("click", () => moverCarrossel(1));
  carrossel.addEventListener("scroll", atualizarSetas, { passive: true });
  addEventListener("resize", atualizarSetas);
  atualizarSetas();
}
const visualizador = document.querySelector("#foto-ampliada");
if (visualizador) {
  const fotoAmpliada = visualizador.querySelector("img");
  const original = visualizador.querySelector("#foto-original");
  const anterior = visualizador.querySelector(".foto-anterior");
  const proxima = visualizador.querySelector(".foto-proxima");
  const fechar = visualizador.querySelector(".foto-ampliada-acoes button");
  const miniaturas = [...document.querySelectorAll("#experiencias .gallery figure:not([hidden]) img[src]")];
  let indiceAtual = 0;

  function urlOriginal(src) {
    return src.includes("/commons/thumb/") ? src.replace("/commons/thumb/", "/commons/").replace(/\/[^/]+$/, "") : src;
  }

  function mostrarFoto(indice) {
    const miniatura = miniaturas[indice];
    if (!miniatura) return;
    indiceAtual = indice;
    original.href = urlOriginal(miniatura.src);
    fotoAmpliada.src = miniatura.currentSrc || miniatura.src;
    fotoAmpliada.alt = miniatura.alt;
    anterior.disabled = indice === 0;
    proxima.disabled = indice === miniaturas.length - 1;
    if (document.activeElement === anterior && anterior.disabled) proxima.focus();
    if (document.activeElement === proxima && proxima.disabled) anterior.focus();
  }

  miniaturas.forEach((miniatura, indice) => {
    const link = document.createElement("a");
    link.href = urlOriginal(miniatura.src);
    link.target = "_blank";
    link.rel = "noopener";
    link.setAttribute("aria-label", "Ampliar foto: " + miniatura.alt);
    miniatura.before(link);
    link.append(miniatura);
    link.addEventListener("click", evento => {
      if (evento.ctrlKey || evento.metaKey || evento.shiftKey || typeof visualizador.showModal !== "function") return;
      evento.preventDefault();
      mostrarFoto(indice);
      visualizador.showModal();
    });
  });

  anterior.addEventListener("click", () => mostrarFoto(indiceAtual - 1));
  proxima.addEventListener("click", () => mostrarFoto(indiceAtual + 1));
  visualizador.addEventListener("keydown", evento => {
    if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return;
    evento.preventDefault();
    mostrarFoto(indiceAtual + (evento.key === "ArrowLeft" ? -1 : 1));
  });
  fechar.addEventListener("click", () => visualizador.close());
  visualizador.addEventListener("click", evento => {
    if (evento.target === visualizador) visualizador.close();
  });
}