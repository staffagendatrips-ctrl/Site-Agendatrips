(() => {
  const section = document.querySelector(".bau-scroll");
  if (!section) return;
  const stage = section.querySelector(".bau-stage");
  const canvas = stage.querySelector("canvas");
  const ctx = canvas.getContext("2d", {alpha:false});
  if (!ctx) return;
  const lines = [...stage.querySelectorAll(".bau-copy span")];
  const mobile = matchMedia(stage.querySelector("source").media);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = x => Math.min(1, Math.max(0, x));
  let near = false, frame = 0, progress = null, last = 0;
  const frames = new Map();
  let painted = -1, wanted = -1, queue = [], pending = 0, generation = 0;

  function pump() {
    while (near && !reduced.matches && pending < 5 && queue.length) {
      const index = queue.shift();
      if (frames.has(index)) continue;
      const image = new Image();
      const batch = generation;
      pending++;
      frames.set(index, image);
      image.decoding = "async";
      image.onload = image.onerror = () => {
        if (generation !== batch) return;
        pending--;
        if (index !== wanted && index % 8 && Math.abs(index - wanted) > 10) frames.delete(index);
        if (painted !== wanted) schedule();
        pump();
      };
      const folder = mobile.matches ? "mobile" : "desktop";
      image.src = "assets/bau-perto-claro/" + folder + "/" + String(index + 1).padStart(4,"0") + ".jpg";
    }
  }

  function render(index) {
    if (index !== wanted) {
      wanted = index;
      // Retém uma sequência espaçada e os quadros próximos da posição atual.
      for (const [i,img] of frames) {
        if (img.complete && i % 8 && Math.abs(i-index) > 10) frames.delete(i);
      }
      queue = [index];
      for (let d=1; d<=10; d++) {
        if (index+d < 160) queue.push(index+d);
        if (index-d >= 0) queue.push(index-d);
      }
      for (let i=0; i<160; i+=8) queue.push(i);
      pump();
    }
    let closest = -1;
    for (const [i,img] of frames) {
      if (img.complete && img.naturalWidth && (closest < 0 || Math.abs(index-i) < Math.abs(index-closest))) closest = i;
    }
    if (closest < 0 || closest === painted) return;
    const img = frames.get(closest);
    if (canvas.width !== img.naturalWidth || canvas.height !== img.naturalHeight) {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
    }
    ctx.drawImage(img,0,0);
    painted = closest;
    canvas.classList.add("ready");
  }
  function schedule() {
    if (!frame && near && !reduced.matches) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    const height = stage.offsetHeight;
    const target = clamp(-section.getBoundingClientRect().top / Math.max(1, section.offsetHeight - height));
    const dt = Math.min(80, now - last);
    last = now;
    if (progress === null || Math.abs(target - progress) < .0005) progress = target;
    else progress += (target - progress) * (1 - Math.exp(-dt / 65));
    const p = progress;
    const a = clamp((p - .30) / .08), b = clamp((p - .62) / .08);
    lines.forEach((line, i) => line.style.opacity = [1-a, a-b, b][i]);
    render(Math.round(p * 159));
    if (progress !== target) schedule();
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame = pending = 0;
    generation++;
    frames.clear();
    queue = [];
    painted = wanted = -1;
    progress = null;
    section.classList.toggle("active", !reduced.matches);
    canvas.classList.remove("ready");
    lines.forEach(line => line.style.removeProperty("opacity"));
    schedule();
  }
  mobile.addEventListener("change", reset);
  reduced.addEventListener("change", reset);
  window.addEventListener("scroll", schedule, {passive:true});
  window.addEventListener("resize", schedule);
  reset();
  new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    if (near) { progress = null; schedule(); pump(); }
  }, {rootMargin:"90% 0px"}).observe(section);
})();