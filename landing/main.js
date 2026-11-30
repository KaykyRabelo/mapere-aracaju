(() => {
  const raiz = document.documentElement;
  raiz.classList.add("js");

  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // Divide o texto em palavras sem perder os <em> e <span> coloridos
  function dividir(el) {
    const palavras = [];
    (function andar(no) {
      [...no.childNodes].forEach((filho) => {
        if (filho.nodeType === 1) return andar(filho);
        if (filho.nodeType !== 3) return;
        const pedacos = filho.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        pedacos.forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) return frag.append(" ");
          const s = document.createElement("span");
          s.className = "p";
          s.textContent = t;
          palavras.push(s);
          frag.append(s);
        });
        filho.replaceWith(frag);
      });
    })(el);
    return palavras;
  }

  // Abertura: palavras entram em sequência ao carregar
  let ordem = 0;
  document.querySelectorAll("[data-entrada]").forEach((el) => {
    dividir(el).forEach((p) => p.style.setProperty("--i", ordem++));
  });
  // setTimeout, e não rAF: o título aparece mesmo se a aba carregar em segundo plano
  void document.body.offsetHeight;
  setTimeout(() => raiz.classList.add("pronto"), 80);

  // Demais textos: palavras acendem conforme o scroll
  const textos = [...document.querySelectorAll("[data-palavras]")].map((el) => ({
    el,
    palavras: dividir(el),
    cena: el.closest("[data-cena]"),
  }));

  const surgem = new IntersectionObserver(
    (itens) => itens.forEach((i) => { if (i.isIntersecting) { i.target.classList.add("visivel"); surgem.unobserve(i.target); } }),
    { rootMargin: "0px 0px -12% 0px" }
  );
  document.querySelectorAll("[data-surge]").forEach((el) => surgem.observe(el));

  const aparelho = document.querySelector("[data-aparelho]");
  const cenaIdade = document.querySelector('[data-cena="idade"]');
  const cartao = document.querySelector("[data-cartao]");
  const tempo = document.querySelector("[data-tempo]");
  const nota = document.querySelector("[data-nota]");
  const marcador = document.querySelector("[data-marcador]");
  const cortina = document.querySelector("[data-cortina]");
  const gigante = document.querySelector("[data-gigante]");
  const centro = document.querySelector("[data-rodape-centro]");

  // Progresso 0..1 de uma cena presa na tela
  const progressoCena = (el) => {
    const r = el.getBoundingClientRect();
    return limitar(-r.top / Math.max(1, r.height - innerHeight));
  };

  function acender(item, p) {
    const n = item.palavras.length;
    const base = item.el.classList.contains("texto") ? 0.2 : 0.13;
    const frente = p * (n + 5);
    item.palavras.forEach((s, i) => {
      s.style.opacity = (base + (1 - base) * limitar((frente - i) / 5)).toFixed(3);
    });
  }

  // 2 min → 15 → 60 → 180, um terço do caminho para cada faixa
  function minutos(p) {
    if (p < 1 / 3) return 2 + p * 3 * 13;
    if (p < 2 / 3) return 16 + (p - 1 / 3) * 3 * 44;
    return 61 + (p - 2 / 3) * 3 * 119;
  }

  let faseAtual = "";
  function envelhecer(p) {
    const m = Math.round(minutos(p));
    tempo.textContent = m <= 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
    marcador.style.left = `${(p * 100).toFixed(2)}%`;
    const fase = m <= 15 ? "nova" : m <= 60 ? "media" : "velha";
    if (fase !== faseAtual) {
      faseAtual = fase;
      cartao.dataset.fase = fase;
      nota.textContent = { nova: "✓ Verificado", media: "Vale confirmar antes de sair", velha: "Pode estar desatualizado" }[fase];
    }
  }

  function quadro(valores) {
    const vh = innerHeight;
    textos.forEach((item) => {
      let p;
      if (item.cena) {
        // Dentro de cena presa, o texto segue o progresso da própria cena
        const pc = progressoCena(item.cena);
        const topo = item.cena.getBoundingClientRect().top;
        if (item.cena.dataset.cena === "manifesto") p = limitar(pc / 0.85 + (topo > 0 ? 0 : 0.04));
        else p = limitar((vh * 0.75 - topo) / (vh * 0.9));
      } else {
        const r = item.el.getBoundingClientRect();
        p = limitar((vh * 0.92 - r.top) / (vh * 0.4 + r.height * 0.4));
      }
      acender(item, p);
    });

    // Aparelho assenta enquanto sobe
    const ra = aparelho.getBoundingClientRect();
    const pa = limitar((vh - ra.top) / (vh * 0.8));
    aparelho.style.transform = `scale(${(0.9 + 0.1 * pa).toFixed(4)})`;

    envelhecer(limitar((progressoCena(cenaIdade) - 0.08) / 0.82));

    // Footer: nome gigante e conteúdo sobem com o scroll
    const rc = cortina.getBoundingClientRect();
    document.querySelector(".barra").classList.toggle("escura", rc.top < 56);
    const pf = limitar((vh - rc.top) / Math.min(vh, rc.height));
    gigante.style.transform = `translateX(-50%) translateY(${((1 - pf) * 10).toFixed(2)}vh) scale(${(0.82 + 0.18 * pf).toFixed(4)})`;
    gigante.style.opacity = pf.toFixed(3);
    const pt = limitar((pf - 0.35) / 0.55);
    centro.style.opacity = pt.toFixed(3);
    centro.style.transform = `translateY(${((1 - pt) * 48).toFixed(1)}px)`;
  }

  // Número de Aracaju conta uma vez
  const numero = document.querySelector("[data-contar]");
  if (!reduzido) {
    numero.textContent = "0";
    new IntersectionObserver((itens, obs) => {
      if (!itens[0].isIntersecting) return;
      obs.disconnect();
      const alvo = Number(numero.dataset.contar);
      const inicio = performance.now();
      (function contar(agora) {
        const t = limitar((agora - inicio) / 1300);
        numero.textContent = Math.round(alvo * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(contar);
      })(inicio);
    }, { threshold: 0.5 }).observe(numero);
  }

  if (reduzido) {
    envelhecer(0);
  } else {
    let pedido = false;
    const agendar = () => {
      if (pedido) return;
      pedido = true;
      requestAnimationFrame(() => { pedido = false; quadro(); });
    };
    addEventListener("scroll", agendar, { passive: true });
    addEventListener("resize", agendar);
    quadro();
  }

  // Pílulas magnéticas: mola sem quique, interrompível a qualquer momento
  if (!reduzido && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll("[data-magnetico]").forEach((el) => {
      let x = 0, y = 0, ax = 0, ay = 0, rodando = false;
      const passo = () => {
        x += (ax - x) * 0.16;
        y += (ay - y) * 0.16;
        el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
        rodando = Math.abs(ax - x) > 0.1 || Math.abs(ay - y) > 0.1;
        if (rodando) requestAnimationFrame(passo);
      };
      const mover = (nx, ny) => { ax = nx; ay = ny; if (!rodando) { rodando = true; requestAnimationFrame(passo); } };
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        mover((e.clientX - (r.left - x) - r.width / 2) * 0.28, (e.clientY - (r.top - y) - r.height / 2) * 0.35);
      });
      el.addEventListener("pointerleave", () => mover(0, 0));
    });
  }

  document.querySelector(".topo").addEventListener("click", () => scrollTo({ top: 0, behavior: reduzido ? "auto" : "smooth" }));
})();
