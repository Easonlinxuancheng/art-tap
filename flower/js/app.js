/* Art Tap · Flower studio. Browser-local state; no dependencies or network calls. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const canvas = $("art-canvas");
  const studio = $("studio");
  const painter = window.FlowerRenderer;
  if (!canvas || !studio || !painter) return;

  const KEY = "arttap.flower.draft.v1";
  const LIMIT = 24;
  const TYPES = {
    camellia: "山茶", magnolia: "玉兰", chrysanthemum: "秋菊", plum: "梅枝",
    hydrangea: "绣球", eucalyptus: "尤加利", fern: "蕨叶", willow: "柳枝"
  };
  const VASES = ["celadon", "ivory", "ink", "basket"];
  const BACKGROUNDS = ["paper", "sage", "dusk"];
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  let sequence = 0;
  const makeStem = (type, x, y, scale = 1, rotation = 0) => ({
    id: `stem-${Date.now().toString(36)}-${++sequence}`,
    type, x, y, scale, rotation, flip: false,
    seed: Math.floor(Math.random() * 99999999) + 1
  });
  function template(name) {
    const recipes = {
      breeze: [
        ["willow", 583, 225, .85, 20], ["eucalyptus", 315, 345, 1, -28],
        ["fern", 681, 460, .85, 32], ["plum", 258, 240, .85, -25],
        ["magnolia", 427, 350, 1.1, -15], ["camellia", 564, 475, 1.03, 17],
        ["camellia", 339, 520, .8, -16]
      ],
      sunny: [
        ["willow", 610, 240, .82, 32], ["fern", 270, 450, 1, -35],
        ["eucalyptus", 535, 355, 1, 10], ["chrysanthemum", 400, 310, 1.08, -10],
        ["chrysanthemum", 580, 465, .9, 25], ["magnolia", 340, 505, .8, -20],
        ["chrysanthemum", 458, 555, .7, -4]
      ],
      moon: [
        ["willow", 635, 225, .82, 27], ["eucalyptus", 300, 345, .95, -25],
        ["fern", 650, 525, .82, 30], ["magnolia", 440, 300, 1.03, -10],
        ["hydrangea", 530, 470, 1.07, 15], ["magnolia", 320, 505, .78, -22]
      ]
    };
    return (recipes[name] || recipes.breeze).map((args) => makeStem(...args));
  }
  const initialState = () => ({
    version: 1, step: 0, vase: "celadon", background: "paper",
    stems: template("breeze"), title: "清风有信"
  });
  let state = initialState();
  let selectedId = null;
  let titleRevision = 0;
  let undoStack = [];
  let redoStack = [];
  let saveTimer = 0;
  let toastTimer = 0;
  let renderFrame = 0;
  let pendingDraft = null;
  let draftBase = null;
  let dirty = false;
  let draftConflict = false;
  let storageFailed = false;
  let drag = null;
  let sliderSnapshot = null;
  let exporting = false;

  const selected = () => state.stems.find((stem) => stem.id === selectedId);
  const on = (id, event, callback) => $(id)?.addEventListener(event, callback);
  function toast(message) {
    const node = $("toast");
    if (!node) return;
    clearTimeout(toastTimer);
    node.textContent = message;
    node.hidden = false;
    node.classList.add("is-visible");
    toastTimer = window.setTimeout(() => {
      node.classList.remove("is-visible");
      node.hidden = true;
    }, 3400);
  }
  function storageError() {
    storageFailed = true;
    if ($("save-status")) $("save-status").textContent = "本次创作未暂存";
    if ($("storage-note")) {
      $("storage-note").hidden = false;
      $("storage-note").textContent = "浏览器暂时无法保存草稿，请先下载作品图片，避免刷新后丢失。";
    }
  }
  function pauseAutosave() {
    if (draftConflict) return;
    draftConflict = true;
    clearTimeout(saveTimer);
    $("save-status").textContent = "其他标签页已更新草稿，自动保存已暂停";
    $("storage-note").textContent = "本页作品仍可导出。请先保存图片，再刷新页面接续最新草稿。";
    $("storage-note").hidden = false;
    toast("草稿已在其他标签页更新。本页已暂停自动保存。");
  }
  function persist() {
    if (pendingDraft || !dirty || draftConflict) return;
    clearTimeout(saveTimer);
    try {
      // A storage event can still be queued when the page is being hidden.
      if (localStorage.getItem(KEY) !== draftBase) return pauseAutosave();
      const saved = JSON.stringify({ version: 1, state, savedAt: Date.now() });
      localStorage.setItem(KEY, saved);
      draftBase = saved;
      dirty = false;
      storageFailed = false;
      if ($("save-status")) $("save-status").textContent = "草稿已保存于此浏览器";
      if ($("storage-note")) $("storage-note").hidden = true;
    } catch { storageError(); }
  }
  function scheduleSave() {
    if (pendingDraft || draftConflict) return;
    dirty = true;
    clearTimeout(saveTimer);
    if ($("save-status") && !storageFailed) $("save-status").textContent = "正在保存草稿…";
    saveTimer = window.setTimeout(async () => {
      // Serialize concurrent autosaves; pagehide still needs a synchronous flush.
      try {
        if (navigator.locks) return await navigator.locks.request(KEY, persist);
      } catch { /* Storage may be available even if Web Locks are blocked. */ }
      persist();
    }, 450);
  }
  function snapshot() { return { state: clone(state), selectedId, titleRevision }; }
  function pushUndo(value = snapshot()) {
    undoStack.push(value);
    if (undoStack.length > 40) undoStack.shift();
    redoStack = [];
  }
  function change(callback, message) {
    if (pendingDraft) return;
    pushUndo();
    callback();
    sync();
    scheduleSave();
    if (message) toast(message);
  }
  function history(direction) {
    const source = direction === "undo" ? undoStack : redoStack;
    const destination = direction === "undo" ? redoStack : undoStack;
    if (!source.length) return;
    destination.push(snapshot());
    const previous = source.pop();
    const { step, title } = state;
    state = previous.state;
    state.step = step;
    // Template titles are reversible until the artist edits the title by hand.
    if (previous.titleRevision !== titleRevision) state.title = title;
    if (state.step === 2 && !state.stems.length) state.step = 1;
    selectedId = previous.selectedId;
    if (!selected()) selectedId = null;
    sliderSnapshot = null;
    sync();
    scheduleSave();
    toast(direction === "undo" ? "已撤销上一步" : "已重做" );
  }
  function render() {
    if (renderFrame) return;
    renderFrame = requestAnimationFrame(() => {
      renderFrame = 0;
      painter.render(canvas, state, {
        selectedId: state.step === 1 ? selectedId : null,
        guides: state.step === 1, time: 0, export: false
      });
    });
  }
  function resize() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(bounds.width * ratio);
    const height = Math.round(bounds.height * ratio);
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    render();
  }
  function sync() {
    studio.dataset.step = String(state.step);
    document.querySelectorAll("[data-visible-step]").forEach((node) => {
      node.hidden = !node.dataset.visibleStep.split(",").map(Number).includes(state.step);
    });
    document.querySelectorAll("[data-step-go]").forEach((button) => {
      const active = Number(button.dataset.stepGo) === state.step;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-vase]").forEach((button) => {
      const active = button.dataset.vase === state.vase;
      button.setAttribute("aria-pressed", String(active));
      button.classList.toggle("is-selected", active);
    });
    document.querySelectorAll("[data-background]").forEach((button) => {
      const active = button.dataset.background === state.background;
      button.setAttribute("aria-pressed", String(active));
      button.classList.toggle("is-selected", active);
    });
    document.querySelectorAll("[data-material]").forEach((button) => {
      button.disabled = state.stems.length >= LIMIT;
    });
    const stem = selected();
    if ($("stem-controls")) $("stem-controls").disabled = !stem;
    if ($("selection-name")) $("selection-name").textContent = stem ? TYPES[stem.type] : "让花枝找到自己的位置";
    if ($("selection-hint")) $("selection-hint").textContent = stem
      ? "拖动花朵调整位置，或用方向键细调。"
      : "点击一枝花，调整大小、角度与前后关系。";
    if ($("stem-scale")) $("stem-scale").value = String(Math.round((stem?.scale || 1) * 100));
    if ($("stem-rotation")) $("stem-rotation").value = String(Math.round(stem?.rotation || 0));
    if ($("scale-value")) $("scale-value").textContent = `${Math.round((stem?.scale || 1) * 100)}%`;
    if ($("rotation-value")) $("rotation-value").textContent = `${Math.round(stem?.rotation || 0)}°`;
    if ($("stem-count")) $("stem-count").textContent = `${state.stems.length} / ${LIMIT}`;
    if ($("stems-empty")) $("stems-empty").hidden = !!state.stems.length;
    if ($("undo")) $("undo").disabled = !undoStack.length;
    if ($("redo")) $("redo").disabled = !redoStack.length;
    if ($("clear-arrangement")) $("clear-arrangement").disabled = !state.stems.length;
    if ($("finish-arranging")) $("finish-arranging").disabled = !state.stems.length;
    if ($("duplicate-stem")) $("duplicate-stem").disabled = !stem || state.stems.length >= LIMIT;
    if ($("delete-stem")) $("delete-stem").disabled = !stem;
    if ($("flip-stem")) $("flip-stem").disabled = !stem;
    if ($("front-stem")) $("front-stem").disabled = !stem || state.stems.at(-1)?.id === stem.id;
    if ($("back-stem")) $("back-stem").disabled = !stem || state.stems[0]?.id === stem.id;
    for (const id of ["save-image", "share-work"]) if ($(id)) $(id).disabled = exporting || !state.stems.length;
    if ($("work-title") && document.activeElement !== $("work-title")) $("work-title").value = state.title;
    if ($("work-caption")) $("work-caption").textContent = `${state.stems.length} 枝草木，一份属于你的当下。`;
    const list = $("stem-list");
    if (list) {
      const placeholder = new Option(state.stems.length ? "选择一枝花材" : "还没有花枝", "");
      list.replaceChildren(placeholder, ...state.stems.map((item, index) => new Option(`${index + 1}. ${TYPES[item.type]}`, item.id)));
      list.value = selectedId || "";
      list.disabled = !state.stems.length;
    }
    canvas.style.cursor = state.step === 1 ? "grab" : "default";
    canvas.setAttribute("aria-label", `花艺画布，${state.stems.length} 枝花材${stem ? `，已选择${TYPES[stem.type]}` : ""}。插作时可拖动花枝；选中后用方向键移动。`);
    render();
    requestAnimationFrame(resize);
  }
  function setStep(step) {
    if (pendingDraft || ![0, 1, 2].includes(step)) return;
    if (step === 2 && !state.stems.length) { toast("先为花器添一枝草木吧。"); return; }
    state.step = step;
    selectedId = null;
    sync();
    scheduleSave();
    if (step === 2) toast("题个名字，留住这一刻。");
  }
  function addMaterial(type) {
    if (!TYPES[type] || state.stems.length >= LIMIT) return;
    change(() => {
      const n = state.stems.length;
      const positions = [[440, 350], [580, 435], [310, 465], [530, 265], [350, 290], [465, 535]];
      const [x, y] = positions[n % positions.length];
      const stem = makeStem(type, x + (n % 3) * 13, y + (n % 2) * 9, .9, (n % 5 - 2) * 9);
      state.stems.push(stem);
      selectedId = stem.id;
      state.step = 1;
    }, `添入一枝${TYPES[type]}，可拖动调整位置。`);
  }

  document.querySelectorAll("[data-step-go]").forEach((button) => button.addEventListener("click", () => setStep(Number(button.dataset.stepGo))));
  document.querySelectorAll("[data-vase]").forEach((button) => button.addEventListener("click", () => {
    const vase = button.dataset.vase;
    if (VASES.includes(vase) && vase !== state.vase) change(() => { state.vase = vase; });
  }));
  document.querySelectorAll("[data-background]").forEach((button) => button.addEventListener("click", () => {
    const background = button.dataset.background;
    if (BACKGROUNDS.includes(background) && background !== state.background) change(() => { state.background = background; });
  }));
  document.querySelectorAll("[data-material]").forEach((button) => button.addEventListener("click", () => addMaterial(button.dataset.material)));
  on("start-arranging", "click", () => setStep(1));
  on("start-empty", "click", () => {
    change(() => { state.stems = []; state.step = 1; selectedId = null; }, "留一点白，从喜欢的一枝开始。");
  });
  on("finish-arranging", "click", () => setStep(2));
  on("back-arranging", "click", () => setStep(1));
  on("undo", "click", () => history("undo"));
  on("redo", "click", () => history("redo"));
  on("stem-list", "change", (event) => { selectedId = event.target.value || null; sync(); });
  on("delete-stem", "click", deleteSelected);
  function deleteSelected() {
    if (!selected()) return;
    change(() => { state.stems = state.stems.filter((stem) => stem.id !== selectedId); selectedId = null; }, "已取出花枝，可撤销恢复。");
  }
  on("duplicate-stem", "click", () => {
    const stem = selected();
    if (!stem || state.stems.length >= LIMIT) return;
    change(() => {
      const copy = { ...clone(stem), ...makeStem(stem.type, clamp(stem.x + 55, 110, 790), clamp(stem.y + 30, 130, 650), stem.scale, stem.rotation), flip: stem.flip };
      state.stems.push(copy);
      selectedId = copy.id;
    }, "已添入相同花材。");
  });
  on("flip-stem", "click", () => { if (selected()) change(() => { selected().flip = !selected().flip; }); });
  for (const [id, front] of [["front-stem", true], ["back-stem", false]]) {
    on(id, "click", () => {
      if (!selected()) return;
      change(() => {
        const index = state.stems.findIndex((item) => item.id === selectedId);
        const target = clamp(index + (front ? 1 : -1), 0, state.stems.length - 1);
        [state.stems[index], state.stems[target]] = [state.stems[target], state.stems[index]];
      });
    });
  }
  for (const [id, property, divisor] of [["stem-scale", "scale", 100], ["stem-rotation", "rotation", 1]]) {
    on(id, "input", (event) => {
      const stem = selected();
      if (!stem) return;
      if (!sliderSnapshot) { sliderSnapshot = snapshot(); pushUndo(sliderSnapshot); }
      stem[property] = Number(event.target.value) / divisor;
      if ($("scale-value")) $("scale-value").textContent = `${Math.round(stem.scale * 100)}%`;
      if ($("rotation-value")) $("rotation-value").textContent = `${Math.round(stem.rotation)}°`;
      render();
      scheduleSave();
    });
    on(id, "change", () => { sliderSnapshot = null; sync(); });
    on(id, "blur", () => { sliderSnapshot = null; });
  }
  on("apply-template", "click", () => {
    const name = $("template-select")?.value || "breeze";
    change(() => {
      state.stems = template(name);
      state.title = { breeze: "清风有信", sunny: "满室秋光", moon: "月下听花" }[name] || "清风有信";
      selectedId = null;
    }, "已铺好灵感构图，继续加入你的想法吧。可撤销恢复原作。");
  });
  function showDialog(id) {
    const dialog = $(id);
    if (dialog && typeof dialog.showModal === "function" && !dialog.open) dialog.showModal();
  }
  on("clear-arrangement", "click", () => showDialog("clear-dialog"));
  on("cancel-clear", "click", () => $("clear-dialog")?.close());
  on("confirm-clear", "click", () => {
    $("clear-dialog")?.close();
    change(() => { state.stems = []; selectedId = null; }, "画面已清空，可撤销恢复。");
  });
  on("open-help", "click", () => showDialog("help-dialog"));
  on("close-help", "click", () => $("help-dialog")?.close());
  on("work-title", "input", (event) => {
    state.title = Array.from(event.target.value).slice(0, 24).join("");
    titleRevision++;
    scheduleSave();
  });

  function point(event) {
    const box = canvas.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width * painter.W, y: (event.clientY - box.top) / box.height * painter.H };
  }
  canvas.addEventListener("pointerdown", (event) => {
    if (state.step !== 1 || pendingDraft || event.button !== 0 || drag) return;
    const p = point(event);
    selectedId = painter.hitTest(state, p.x, p.y);
    const stem = selected();
    if (stem) {
      event.preventDefault();
      canvas.focus({ preventScroll: true });
      drag = { pointerId: event.pointerId, id: stem.id, startX: p.x, startY: p.y, originX: stem.x, originY: stem.y, snapshot: snapshot(), moved: false };
      canvas.setPointerCapture(event.pointerId);
    }
    sync();
    if (stem) canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    event.preventDefault();
    const p = point(event);
    const stem = state.stems.find((item) => item.id === drag.id);
    if (!stem) return;
    const x = clamp(drag.originX + p.x - drag.startX, 110, 790);
    const y = clamp(drag.originY + p.y - drag.startY, 130, 650);
    if (!drag.moved && (Math.abs(x - stem.x) > 1 || Math.abs(y - stem.y) > 1)) {
      pushUndo(drag.snapshot);
      drag.moved = true;
    }
    if (drag.moved) { stem.x = x; stem.y = y; dirty = true; render(); }
  });
  function endDrag(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const moved = drag.moved;
    drag = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    sync();
    if (moved) scheduleSave();
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("lostpointercapture", endDrag);
  canvas.addEventListener("keydown", (event) => {
    if (state.step !== 1 || !selected()) return;
    const amount = event.shiftKey ? 10 : 3;
    const vectors = { ArrowLeft: [-amount, 0], ArrowRight: [amount, 0], ArrowUp: [0, -amount], ArrowDown: [0, amount] };
    if (vectors[event.key]) {
      event.preventDefault();
      const [dx, dy] = vectors[event.key];
      change(() => { const stem = selected(); stem.x = clamp(stem.x + dx, 110, 790); stem.y = clamp(stem.y + dy, 130, 650); });
    } else if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); deleteSelected(); }
    else if (event.key === "Escape") { selectedId = null; sync(); }
  });
  document.addEventListener("keydown", (event) => {
    if (pendingDraft || event.isComposing || document.querySelector("dialog[open]")) return;
    if (event.target.closest("input:not([type='range']), textarea, select, [contenteditable='true']")) return;
    const command = event.ctrlKey || event.metaKey;
    if (!command) return;
    const key = event.key.toLowerCase();
    if (key === "z") { event.preventDefault(); history(event.shiftKey ? "redo" : "undo"); }
    else if (key === "y") { event.preventDefault(); history("redo"); }
  });

  function validateDraft(raw) {
    if (!raw || raw.version !== 1 || !Number.isFinite(raw.savedAt)) return null;
    const data = raw.state;
    if (!data || data.version !== 1 || ![0, 1, 2].includes(data.step) || !VASES.includes(data.vase) || !BACKGROUNDS.includes(data.background)) return null;
    if (typeof data.title !== "string" || Array.from(data.title).length > 24 || !Array.isArray(data.stems) || data.stems.length > LIMIT) return null;
    const ids = new Set();
    const validNumber = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
    const stems = [];
    for (const stem of data.stems) {
      if (!stem || typeof stem.id !== "string" || !/^[a-zA-Z0-9-]{1,80}$/.test(stem.id) || ids.has(stem.id) || typeof stem.type !== "string" || !Object.hasOwn(TYPES, stem.type)) return null;
      if (!validNumber(stem.x, 110, 790) || !validNumber(stem.y, 130, 650) || !validNumber(stem.scale, .55, 1.5) || !validNumber(stem.rotation, -75, 75) || !validNumber(stem.seed, 1, 1e9) || typeof stem.flip !== "boolean") return null;
      ids.add(stem.id);
      stems.push({ id: stem.id, type: stem.type, x: stem.x, y: stem.y, scale: stem.scale, rotation: stem.rotation, flip: stem.flip, seed: stem.seed });
    }
    return { version: 1, step: data.step === 2 && !stems.length ? 1 : data.step, vase: data.vase, background: data.background, title: data.title, stems };
  }
  function readDraft() {
    try {
      draftBase = localStorage.getItem(KEY);
      if (!draftBase) return null;
      const raw = JSON.parse(draftBase);
      const valid = validateDraft(raw);
      if (valid) {
        if ($("draft-date")) $("draft-date").textContent = `上次创作：${new Date(raw.savedAt).toLocaleString("zh-CN", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })} · ${valid.stems.length} 枝花材`;
        return valid;
      } else toast("旧草稿无法读取，已为你准备新的花艺画面。");
    } catch {
      storageError();
      return pendingDraft;
    }
    return null;
  }
  pendingDraft = readDraft();
  on("restore-draft", "click", () => {
    // Read again in case another tab saved while the dialog was open.
    const latest = readDraft();
    if (latest) state = latest;
    pendingDraft = null;
    selectedId = null;
    undoStack = []; redoStack = [];
    $("draft-dialog")?.close();
    sync();
    if (latest) toast("已接续上次的创作。");
  });
  on("new-draft", "click", () => {
    pendingDraft = null;
    state = initialState();
    dirty = true;
    undoStack = []; redoStack = [];
    $("draft-dialog")?.close();
    sync(); persist();
  });
  on("draft-dialog", "cancel", (event) => { event.preventDefault(); $("restore-draft")?.click(); });

  async function imageBlob() {
    const output = document.createElement("canvas");
    output.width = 1800; output.height = 2200;
    const art = document.createElement("canvas");
    art.width = 1800; art.height = 2000;
    painter.render(art, state, { selectedId: null, guides: false, time: 0, export: true });
    const ctx = output.getContext("2d");
    ctx.drawImage(art, 0, 0);
    ctx.fillStyle = "#f6f4ee";
    ctx.fillRect(0, 2000, 1800, 200);
    ctx.fillStyle = "#303c33";
    ctx.textBaseline = "middle";
    ctx.font = '52px "Songti SC", "STSong", "SimSun", serif';
    ctx.fillText(state.title.trim() || "一室花开", 100, 2076, 1550);
    ctx.fillStyle = "#667263";
    ctx.font = '24px "Microsoft YaHei", sans-serif';
    ctx.fillText("Art Tap · 花艺小室", 100, 2145);
    ctx.textAlign = "right";
    ctx.fillText(new Date().toLocaleDateString("zh-CN"), 1700, 2145);
    return new Promise((resolve, reject) => output.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG generation failed")), "image/png"));
  }
  const filename = () => `ArtTap-${(state.title.trim() || "一室花开").replace(/[<>:"/\\|?*\u0000-\u001f]/g, "").slice(0, 40) || "花艺作品"}.png`;
  let exportUrl = null;
  on("close-export", "click", () => $("export-dialog")?.close());
  function download(blob) {
    const url = URL.createObjectURL(blob);
    if (exportUrl) { const previous = exportUrl; window.setTimeout(() => URL.revokeObjectURL(previous), 60000); }
    exportUrl = url;
    if ($("export-image") && $("export-download")) {
      $("export-image").src = url;
      $("export-download").href = url;
      $("export-download").download = filename();
      showDialog("export-dialog");
    }
    const link = document.createElement("a");
    link.href = url; link.download = filename();
    document.body.append(link); link.click(); link.remove();
  }
  async function exportWork(share) {
    if (exporting || !state.stems.length) return;
    exporting = true;
    for (const id of ["save-image", "share-work"]) if ($(id)) $(id).disabled = true;
    persist();
    try {
      const blob = await imageBlob();
      const file = new File([blob], filename(), { type: "image/png" });
      if (share && navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: state.title.trim() || "一室花开", text: "我在 Art Tap 花艺小室，留住了一枝春。" });
          toast("作品已分享。");
        } catch (error) {
          if (error.name === "AbortError") throw error;
          download(blob);
          toast("浏览器未能打开分享，已为你下载作品图片。");
        }
      } else {
        download(blob);
        toast(share ? "此浏览器不支持直接分享，已下载作品图片。" : "作品图片已生成，请查看浏览器下载。");
      }
    } catch (error) {
      if (error.name === "AbortError") toast("已取消分享，作品仍在这里。");
      else toast(storageFailed || draftConflict ? "暂时未能保存图片，请保持此页面打开并重试。" : "暂时未能保存图片，请重试；草稿仍保留在此浏览器。" );
    } finally {
      exporting = false;
      for (const id of ["save-image", "share-work"]) if ($(id)) $(id).disabled = false;
    }
  }
  on("save-image", "click", () => exportWork(false));
  on("share-work", "click", () => exportWork(true));
  window.addEventListener("storage", (event) => {
    if (pendingDraft || (event.key !== KEY && event.key !== null)) return;
    try {
      if (event.storageArea === localStorage && localStorage.getItem(KEY) !== draftBase) pauseAutosave();
    } catch { storageError(); }
  });
  window.addEventListener("pagehide", persist);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) persist();
    else if (draftConflict) toast($("save-status").textContent);
  });
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);

  document.querySelectorAll("[data-material] canvas").forEach((thumb) => {
    thumb.width = 160; thumb.height = 160;
    painter.drawThumbnail(thumb, thumb.closest("[data-material]").dataset.material);
  });
  document.querySelectorAll("[data-vase] canvas").forEach((thumb) => {
    thumb.width = 160; thumb.height = 150;
    painter.drawVaseThumbnail(thumb, thumb.closest("[data-vase]").dataset.vase);
  });
  sync();
  if (pendingDraft) showDialog("draft-dialog");
})();
