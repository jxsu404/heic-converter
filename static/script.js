const dropZone   = document.getElementById("dropZone");
const fileInput  = document.getElementById("fileInput");
const browseLink = document.getElementById("browseLink");
const fileList   = document.getElementById("fileList");
const convertBtn = document.getElementById("convertBtn");
const btnText    = document.getElementById("btnText");
const statusEl   = document.getElementById("status");

let selectedFiles = [];
let targetFmt = "png";

// ── Format buttons ──────────────────────────────────────────────────────────
document.querySelectorAll(".fmt-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".fmt-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    targetFmt = btn.dataset.fmt;
  });
});

// ── File input ───────────────────────────────────────────────────────────────
browseLink.addEventListener("click", (e) => {
  e.stopPropagation();
  fileInput.click();
});

dropZone.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", () => {
  addFiles(Array.from(fileInput.files));
  fileInput.value = "";
});

// ── Drag & drop ──────────────────────────────────────────────────────────────
dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("over");
});

["dragleave", "dragend"].forEach((ev) =>
  dropZone.addEventListener(ev, () => dropZone.classList.remove("over"))
);

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("over");
  addFiles(Array.from(e.dataTransfer.files));
});

// ── File management ──────────────────────────────────────────────────────────
const SUPPORTED = ["heic","heif","png","jpg","jpeg","webp","bmp","tiff","tif"];

function addFiles(files) {
  files.forEach((f) => {
    const ext = f.name.split(".").pop().toLowerCase();
    if (!SUPPORTED.includes(ext)) return;
    const dupe = selectedFiles.some((s) => s.name === f.name && s.size === f.size);
    if (!dupe) selectedFiles.push(f);
  });
  render();
}

function render() {
  if (!selectedFiles.length) {
    fileList.classList.add("hidden");
    convertBtn.disabled = true;
    btnText.textContent = "Select files to start";
    return;
  }

  fileList.classList.remove("hidden");
  convertBtn.disabled = false;
  const n = selectedFiles.length;
  btnText.textContent = n === 1 ? "Convert image" : `Convert ${n} images`;

  fileList.innerHTML = selectedFiles
    .map(
      (f, i) => `
    <div class="file-item">
      <span class="file-icon">${fileIcon()}</span>
      <span class="file-name" title="${esc(f.name)}">${esc(f.name)}</span>
      <span class="file-size">${fmtSize(f.size)}</span>
      <button class="file-remove" data-idx="${i}" title="Remove">&times;</button>
    </div>`
    )
    .join("");

  fileList.querySelectorAll(".file-remove").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      selectedFiles.splice(+btn.dataset.idx, 1);
      render();
    });
  });
}

function fileIcon() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
    <polyline points="21 15 16 10 5 21"/>
  </svg>`;
}

function fmtSize(b) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// ── Conversion ───────────────────────────────────────────────────────────────
convertBtn.addEventListener("click", async () => {
  if (!selectedFiles.length) return;

  setStatus("loading", "Converting...");
  convertBtn.disabled = true;
  convertBtn.classList.add("loading");

  const form = new FormData();
  selectedFiles.forEach((f) => form.append("files", f));
  form.append("target", targetFmt);

  try {
    const res = await fetch("/convert", { method: "POST", body: form });

    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: "Server error" }));
      setStatus("error", `Error: ${error}`);
      return;
    }

    const blob = await res.blob();
    const n = selectedFiles.length;

    let filename;
    if (n === 1) {
      const stem = selectedFiles[0].name.replace(/\.[^.]+$/, "");
      filename = `${stem}.${targetFmt}`;
    } else {
      filename = "converted.zip";
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    setStatus(
      "success",
      n === 1
        ? `Done — ${filename} downloaded`
        : `Done — ${n} images converted, downloading ZIP`
    );
  } catch (err) {
    setStatus("error", `Connection error: ${err.message}`);
  } finally {
    convertBtn.disabled = false;
    convertBtn.classList.remove("loading");
    render();
  }
});

function setStatus(type, msg) {
  statusEl.className = `status ${type}`;
  statusEl.textContent = msg;
}
