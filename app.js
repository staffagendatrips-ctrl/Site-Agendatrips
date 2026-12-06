"use strict";

const whatsapp = "5511964134687";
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
if (contato) {
  const botao = contato.querySelector("button[type=submit]");
  const status = contato.querySelector("[role=status]");

  contato.addEventListener("submit", async event => {
    event.preventDefault();
    if (botao.disabled) return;
    if (location.protocol === "file:") {
      status.textContent = "O envio precisa da versão do site em um servidor PHP.";
      return;
    }

    botao.disabled = true;
    botao.textContent = "Enviando…";
    status.textContent = "";

    try {
      const resposta = await fetch(contato.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(contato)
      });
      const dados = await resposta.json();
      if (resposta.ok) contato.reset();
      status.textContent = dados.mensagem || "Não foi possível enviar agora. Tente novamente.";
    } catch {
      status.textContent = "Não foi possível enviar agora. Tente novamente.";
    } finally {
      botao.disabled = false;
      botao.textContent = "Enviar";
    }
  });
}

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
if (abertura) {
  const plano = abertura.querySelector(".hero-img");
  const mobilePlayback = matchMedia("(max-width: 760px)").matches;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reducedMotion) {
  const video = document.createElement("video");
  video.muted = true;
  video.defaultMuted = true;
  video.setAttribute("muted", "");
  video.playsInline = true;
  video.setAttribute("playsinline", "");
  video.autoplay = mobilePlayback;
  video.loop = mobilePlayback;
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
    if (video.paused) video.play().catch(() => { controle.hidden = false; });
    else video.pause();
  });
  video.addEventListener("play", () => {
    controle.textContent = "Pausar vídeo";
    if (mobilePlayback) {
      plano.classList.add("video-pronto");
      controle.hidden = false;
    }
  });
  video.addEventListener("pause", () => { controle.textContent = "Reproduzir vídeo"; });

  function sincronizarVideo() {
    if (mobilePlayback || (!anoitecer && acampamento) || !Number.isFinite(video.duration) || video.seeking) return;
    const distancia = Math.max(1, abertura.offsetHeight - abertura.firstElementChild.offsetHeight);
    const progresso = Math.min(1, Math.max(0, -abertura.getBoundingClientRect().top / distancia));
    const tempo = progresso * Math.max(0, video.duration - 0.05);
    if (Math.abs(video.currentTime - tempo) >= 0.035) video.currentTime = tempo;
  }

  video.addEventListener("loadeddata", () => {
    if (mobilePlayback) {
      video.play().catch(() => { controle.textContent = "Reproduzir vídeo"; controle.hidden = false; });
    } else {
      plano.classList.add("video-pronto");
      sincronizarVideo();
    }
  });
  video.addEventListener("seeked", sincronizarVideo);
  video.addEventListener("error", () => {
    plano.classList.remove("video-pronto");
    controle.hidden = true;
    if (anoitecer) {
      anoitecer = false;
      video.loop = mobilePlayback;
      video.src = "assets/acampamento.mp4";
      return;
    }
    if (acampamento) {
      acampamento = false;
      video.loop = mobilePlayback;
      video.src = "assets/trekking.mp4";
    }
  });
  addEventListener("scroll", sincronizarVideo, { passive: true });
  addEventListener("resize", sincronizarVideo);
  video.src = "assets/anoitecer.mp4";
  }
}
const cuponsCadastrados = new Map([["UBUNTU10", 10]]);
const formasDePagamento = new Set(["Pix", "Cartão"]);
const reserva = document.querySelector("#reserva-form");
if (reserva) {
  addEventListener("hashchange", () => location.reload());
  iniciarReserva(reserva);
}

function iniciarReserva(reserva) {
  const roteiro = reserva.elements.namedItem("roteiro");
  const parametrosReserva = new URLSearchParams(location.hash.slice(1));
  const selecionado = parametrosReserva.get("roteiro");
  const opcao = [...roteiro.options].find(item => selecionado && item.value === selecionado);
  if (!opcao || opcao.disabled || opcao.dataset.vagas === "0") {
    if (selecionado) {
      const aviso = document.querySelector("#reserva-sem-roteiro");
      aviso.querySelector("h2").textContent = opcao?.dataset.vagas === "0" && !opcao.disabled ? "Viagem esgotada" : "Viagem indisponível";
      aviso.querySelector("p").textContent = "Selecione outra viagem no catálogo para continuar.";
    }
    return;
  }
  roteiro.replaceChildren(opcao);
  roteiro.value = opcao.value;
  document.querySelector("#reserva-sem-roteiro").hidden = true;
  document.querySelector("#reserva-conteudo").hidden = false;
  const passageiros = reserva.elements.namedItem("passageiros");
  const preferencia = reserva.elements.namedItem("pagamento");
  const opcaoAnterior = parametrosReserva.get("forma");
  if (formasDePagamento.has(opcaoAnterior)) preferencia.value = opcaoAnterior;
  const seletorQuantidade = document.querySelector("#reserva-quantidade-select");
  const quantidadeManual = document.querySelector("#reserva-quantidade-manual");
  const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const limite = Number(opcao.dataset.vagas) || Infinity;
  const exibidas = Math.min(limite, 10);
  for (let quantidade = 2; quantidade <= exibidas; quantidade++) {
    seletorQuantidade.add(new Option(quantidade + " pessoas", String(quantidade)));
  }
  if (limite > exibidas) seletorQuantidade.add(new Option("Outra quantidade", "outra"));
  const precoUnitario = opcao.dataset.precoCentavos;
  document.querySelector("#reserva-preco-unitario").textContent = precoUnitario
    ? moeda.format(Number(precoUnitario) / 100) + " por pessoa"
    : "Valor por pessoa sob consulta";

  seletorQuantidade.addEventListener("change", () => {
    const manual = seletorQuantidade.value === "outra";
    quantidadeManual.hidden = !manual;
    if (manual) passageiros.focus();
    else passageiros.value = seletorQuantidade.value;
    atualizarResumo();
  });


  const cupom = reserva.elements.namedItem("cupom");
  const cupomStatus = document.querySelector("#cupom-status");
  const resumoCupom = document.querySelector("#resumo-cupom");
  const codigoResumo = document.querySelector("#reserva-cupom-codigo");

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
    const totalFormatado = precoCentavos && passageiros.validity.valid ? moeda.format(total / 100) : "";
    document.querySelector("#reserva-total").textContent = totalFormatado || "Sob consulta";
    document.querySelector("#reserva-total-botao").textContent = totalFormatado || "Valor sob consulta";
    document.querySelector("#reserva-passageiros").textContent = passageiros.validity.valid ? passageiros.value : "—";

  }

  reserva.addEventListener("input", atualizarResumo);
  reserva.addEventListener("change", atualizarResumo);
  reserva.addEventListener("submit", evento => {
    evento.preventDefault();
    if (!reserva.reportValidity() || roteiro.selectedOptions[0]?.disabled) return;
    const dados = new URLSearchParams({ roteiro: roteiro.value, passageiros: passageiros.value });
    if (codigoCupom) dados.set("cupom", codigoCupom);
    if (formasDePagamento.has(preferencia.value)) dados.set("forma", preferencia.value);
    location.href = "pagamento.html#" + dados.toString();
  });
  const quantidadeAnterior = Number(parametrosReserva.get("passageiros"));
  if (Number.isSafeInteger(quantidadeAnterior) && quantidadeAnterior >= 1 && quantidadeAnterior <= limite) {
    passageiros.value = String(quantidadeAnterior);
    seletorQuantidade.value = quantidadeAnterior <= exibidas ? String(quantidadeAnterior) : "outra";
    quantidadeManual.hidden = seletorQuantidade.value !== "outra";
  }
  const cupomAnterior = parametrosReserva.get("cupom");
  if (cupomAnterior) {
    cupom.value = cupomAnterior;
    document.querySelector("#incluir-cupom").click();
  }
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
function dadosPagamento(opcao, quantidade, cupom) {
  if (!opcao || opcao.disabled || !Number.isSafeInteger(quantidade) || quantidade < 1) return null;
  const { data, vagas, precoCentavos } = opcao.dataset;
  if (vagas !== undefined && quantidade > Number(vagas)) return null;
  const desconto = cuponsCadastrados.get(cupom) || 0;
  const total = precoCentavos === undefined ? null : Math.round(Number(precoCentavos) * quantidade * (100 - desconto) / 100);
  return { destino: opcao.textContent, data, quantidade, desconto, total, cupom };
}

const formularioPagamento = document.querySelector("#pagamento-form");
if (formularioPagamento) {
  abrirPagamento(formularioPagamento);
  addEventListener("hashchange", () => location.reload());
}

async function abrirPagamento(formulario) {
  const estado = document.querySelector("#pagamento-estado");
  const parametros = new URLSearchParams(location.hash.slice(1));
  const slug = parametros.get("roteiro") || "";
  const pessoas = Number(parametros.get("passageiros"));
  const codigo = parametros.get("cupom") || "";
  const cupom = /^[A-Za-z0-9_-]{1,32}$/.test(codigo) ? codigo.toUpperCase() : "";
  if (!slug || !Number.isSafeInteger(pessoas) || pessoas < 1) {
    estado.textContent = "Escolha um roteiro e a quantidade de passageiros para continuar.";
    return;
  }
  try {
    const resposta = await fetch("finalizar-compra.html", { cache: "no-store" });
    if (!resposta.ok) throw new Error();
    const html = new DOMParser().parseFromString(await resposta.text(), "text/html");
    const opcao = [...html.querySelectorAll('select[name="roteiro"] option')].find(item => item.value === slug);
    const pedido = dadosPagamento(opcao, pessoas, cupom);
    if (!pedido) {
      estado.textContent = "Esta reserva está indisponível para a quantidade selecionada. Volte aos roteiros para escolher outra saída.";
      return;
    }
    const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
    const total = pedido.total === null ? "Sob consulta" : moeda.format(pedido.total / 100);
    const grupos = pessoas === 1 ? "1 passageiro" : pessoas + " passageiros";
    document.querySelector("#pagamento-destino").textContent = pedido.destino;
    document.querySelector("#pagamento-data").textContent = pedido.data || "A confirmar";
    document.querySelector("#pagamento-passageiros").textContent = grupos;
    document.querySelector("#pagamento-total").textContent = total;
    if (cupom) {
      document.querySelector("#pagamento-cupom").textContent = cupom + (pedido.desconto ? " · " + pedido.desconto + "%" : " · A validar");
      document.querySelector("#pagamento-cupom-linha").hidden = false;
    }
    const voltar = document.querySelector("#pagamento-voltar");
    voltar.textContent = "← Voltar à reserva";
    function selecionarForma(forma) {
      document.querySelector("#pagamento-forma").textContent = forma || "A escolher";
      if (forma) parametros.set("forma", forma);
      else parametros.delete("forma");
      voltar.href = "finalizar-compra.html#" + parametros.toString();
    }

    const preferida = parametros.get("forma");
    if (formasDePagamento.has(preferida)) {
      const radio = [...formulario.querySelectorAll('input[name="forma"]')].find(item => item.value === preferida);
      if (radio) radio.checked = true;
    }
    selecionarForma(formasDePagamento.has(preferida) ? preferida : "");
    formulario.addEventListener("change", evento => {
      if (evento.target.name === "forma" && formasDePagamento.has(evento.target.value)) selecionarForma(evento.target.value);
    });
    formulario.addEventListener("submit", evento => {
      evento.preventDefault();
      if (!formulario.reportValidity()) return;
      const dados = new FormData(formulario);
      const forma = dados.get("forma");
      const nome = dados.get("comprador-nome").trim();
      const emailComprador = dados.get("comprador-email").trim();
      const telefone = dados.get("comprador-telefone").trim();
      if (!nome) {
        formulario.elements.namedItem("comprador-nome").focus();
        return;
      }
      if (!formasDePagamento.has(forma)) return;
      const texto = "Olá! Gostaria de solicitar uma reserva para " + pedido.destino + (pedido.data ? " em " + pedido.data : "") + ", para " + grupos + ", com pagamento por " + forma + "."
        + (pedido.total === null ? "" : " Total exibido: " + total + ".")
        + (cupom ? " Cupom: " + cupom + (pedido.desconto ? " (" + pedido.desconto + "% de desconto)." : " para validação.") : "")
        + " Podem confirmar a disponibilidade e enviar o link de pagamento?"
        + "\n\nNome: " + nome
        + "\nE-mail: " + emailComprador
        + (telefone ? "\nTelefone: " + telefone : "");
      location.href = "https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(texto);
    });
    estado.hidden = true;
    document.querySelector("#pagamento-conteudo").hidden = false;
  } catch {
    estado.textContent = "Não foi possível carregar esta reserva. Volte aos roteiros e tente novamente.";
  }
}
