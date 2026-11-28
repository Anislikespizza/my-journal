let journals = [];
try {
  journals = JSON.parse(localStorage.getItem('cozyJournals')) || [];
} catch (err) {
  console.warn('Resetting corrupted cozyJournals storage:', err);
  journals = [];
}

let currentJournalId = null;

// DOM Elements
const homeView = document.getElementById('home-view');
const editorView = document.getElementById('editor-view');
const journalList = document.getElementById('journal-list');
const paper = document.getElementById('journal-paper');
const editorContent = document.getElementById('editor-content');
const entryTitle = document.getElementById('entry-title');

// --- NAVIGATION ---
function renderHome() {
  journalList.innerHTML = '';
  journals.forEach((j) => {
    const card = document.createElement('div');
    card.className = 'journal-card';

    const titleEl = document.createElement('h3');
    titleEl.textContent = j.title || 'Untitled Page';

    const dateEl = document.createElement('small');
    dateEl.textContent = j.date || '';

    card.appendChild(titleEl);
    card.appendChild(dateEl);
    card.addEventListener('click', () => openJournal(j.id));
    journalList.appendChild(card);
  });
}

document.getElementById('new-journal-btn').addEventListener('click', () => {
  currentJournalId = Date.now();
  entryTitle.value = '';
  editorContent.innerHTML = '';
  clearStickers();
  switchView('editor');
  clearCanvas();
});

document.getElementById('back-btn').addEventListener('click', () => {
  renderHome();
  switchView('home');
});

function switchView(viewName) {
  homeView.classList.toggle('active', viewName === 'home');
  editorView.classList.toggle('active', viewName === 'editor');
  if (viewName === 'editor') {
    resizeCanvas();
  }
}

// --- TEXT FORMATTING ---
function formatText(command) {
  editorContent.focus();
  document.execCommand(command, false, null);
}

function highlightText() {
  editorContent.focus();
  document.execCommand('hiliteColor', false, '#f7e9b7');
}

function changeFont(fontName) {
  editorContent.focus();
  document.execCommand('fontName', false, fontName);
}

function changeSize(size) {
  editorContent.focus();
  document.execCommand('fontSize', false, size);
}

// --- STICKERS & IMAGE PASTING ---
function addSticker(emoji) {
  const el = document.createElement('div');
  el.className = 'placed-sticker';
  el.textContent = emoji;
  el.style.left = '150px';
  el.style.top = '150px';
  makeDraggable(el);
  paper.appendChild(el);
}

document.getElementById('image-upload').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => createImageSticker(event.target.result);
  reader.readAsDataURL(file);
  e.target.value = '';
});

window.addEventListener('paste', (e) => {
  if (!editorView.classList.contains('active')) return;
  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;

  for (const item of items) {
    if (item.type && item.type.startsWith('image/')) {
      const blob = item.getAsFile();
      if (!blob) continue;
      const reader = new FileReader();
      reader.onload = (event) => createImageSticker(event.target.result);
      reader.readAsDataURL(blob);
    }
  }
});

function createImageSticker(src) {
  const el = document.createElement('div');
  el.className = 'placed-sticker';
  const img = document.createElement('img');
  img.src = src;
  img.draggable = false;
  el.appendChild(img);
  el.style.left = '180px';
  el.style.top = '180px';
  makeDraggable(el);
  paper.appendChild(el);
}

function makeDraggable(el) {
  let startX = 0;
  let startY = 0;
  let origLeft = 0;
  let origTop = 0;

  const startDrag = (clientX, clientY) => {
    startX = clientX;
    startY = clientY;
    origLeft = parseFloat(el.style.left) || el.offsetLeft || 0;
    origTop = parseFloat(el.style.top) || el.offsetTop || 0;

    const moveDrag = (moveX, moveY) => {
      const maxX = Math.max(0, paper.clientWidth - el.offsetWidth);
      const maxY = Math.max(0, paper.clientHeight - el.offsetHeight);
      const nextLeft = Math.min(Math.max(0, origLeft + (moveX - startX)), maxX);
      const nextTop = Math.min(Math.max(0, origTop + (moveY - startY)), maxY);
      el.style.left = `${nextLeft}px`;
      el.style.top = `${nextTop}px`;
    };

    const onMouseMove = (e) => moveDrag(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      if (e.touches.length > 0) {
        moveDrag(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const stopDrag = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', stopDrag);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', stopDrag);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', stopDrag);
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', stopDrag);
  };

  el.addEventListener('mousedown', (e) => {
    e.preventDefault();
    startDrag(e.clientX, e.clientY);
  });

  el.addEventListener('touchstart', (e) => {
    if (e.touches.length > 0) {
      e.preventDefault();
      startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: false });

  el.addEventListener('dblclick', () => el.remove());
}

function clearStickers() {
  document.querySelectorAll('.placed-sticker').forEach((s) => s.remove());
}

// --- DOODLING CANVAS ---
const canvas = document.getElementById('doodle-canvas');
const ctx = canvas.getContext('2d');
const toggleDrawBtn = document.getElementById('toggle-draw-btn');
let isDrawingMode = false;
let isDrawing = false;

function resizeCanvas() {
  const snapshot = canvas.width && canvas.height ? canvas.toDataURL() : null;
  canvas.width = paper.clientWidth;
  canvas.height = paper.clientHeight;
  if (snapshot && snapshot !== 'data:,') {
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.src = snapshot;
  }
}

toggleDrawBtn.addEventListener('click', () => {
  isDrawingMode = !isDrawingMode;
  canvas.classList.toggle('drawing-active', isDrawingMode);
  toggleDrawBtn.textContent = isDrawingMode ? '✏️ Doodle: ON' : '✏️ Doodle: OFF';
  toggleDrawBtn.classList.toggle('active-tool', isDrawingMode);
});

function getCanvasPoint(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * canvas.width,
    y: ((clientY - rect.top) / rect.height) * canvas.height
  };
}

canvas.addEventListener('mousedown', (e) => {
  if (!isDrawingMode) return;
  isDrawing = true;
  const pt = getCanvasPoint(e.clientX, e.clientY);
  ctx.beginPath();
  ctx.moveTo(pt.x, pt.y);
});

canvas.addEventListener('mousemove', (e) => {
  if (!isDrawingMode || !isDrawing) return;
  const pt = getCanvasPoint(e.clientX, e.clientY);
  ctx.strokeStyle = document.getElementById('pen-color').value;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineTo(pt.x, pt.y);
  ctx.stroke();
});

window.addEventListener('mouseup', () => {
  isDrawing = false;
});

function clearCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

document.getElementById('clear-doodle-btn').addEventListener('click', clearCanvas);

// --- SAVING & LOADING ---
document.getElementById('save-btn').addEventListener('click', () => {
  const stickersHTML = Array.from(document.querySelectorAll('.placed-sticker'))
    .map((s) => s.outerHTML)
    .join('');

  const entryData = {
    id: currentJournalId || Date.now(),
    title: entryTitle.value.trim() || 'Untitled Entry',
    date: new Date().toLocaleDateString(),
    content: editorContent.innerHTML,
    stickers: stickersHTML,
    doodle: canvas.toDataURL()
  };

  currentJournalId = entryData.id;
  const existingIndex = journals.findIndex((j) => j.id === currentJournalId);
  if (existingIndex > -1) {
    journals[existingIndex] = entryData;
  } else {
    journals.push(entryData);
  }

  localStorage.setItem('cozyJournals', JSON.stringify(journals));
  alert('Page saved to your scrapbook! ✨');
});

function openJournal(id) {
  const j = journals.find((item) => item.id === id);
  if (!j) return;

  currentJournalId = j.id;
  entryTitle.value = j.title || '';
  editorContent.innerHTML = j.content || '';

  clearStickers();
  if (j.stickers) {
    paper.insertAdjacentHTML('beforeend', j.stickers);
    document.querySelectorAll('.placed-sticker').forEach(makeDraggable);
  }

  switchView('editor');
  clearCanvas();

  if (j.doodle && j.doodle !== 'data:,') {
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.src = j.doodle;
  }
}

// Initialize Home
renderHome();
// --- EXPORT & IMPORT SAFETY NET ---
document.getElementById('export-btn').addEventListener('click', () => {
  const backupPayload = {
    app: 'cozyJournals',
    exportedAt: new Date().toISOString(),
    entries: journals
  };

  const blob = new Blob([JSON.stringify(backupPayload, null, 2)], {
    type: 'application/json'
  });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `cozy-journal-backup-${today}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.getElementById('import-file').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const parsed = JSON.parse(event.target.result);
      const importedEntries = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.entries)
          ? parsed.entries
          : null;

      if (!importedEntries) {
        alert('That file does not contain valid journal entries.');
        return;
      }

      // Merge by id so newer imports update matching entries without wiping existing ones
      const mergedMap = new Map(journals.map((item) => [item.id, item]));
      importedEntries.forEach((entry) => {
        if (entry && entry.id) {
          mergedMap.set(entry.id, entry);
        }
      });

      journals = Array.from(mergedMap.values());
      localStorage.setItem('cozyJournals', JSON.stringify(journals));
      renderHome();
      alert('Journal backup restored! ✨');
    } catch (err) {
      alert('Could not read the backup file.');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});
function deleteJournal(id) {
  const target = journals.find((item) => item.id === id);
  const label = target && target.title ? `"${target.title}"` : 'this journal page';

  if (!confirm(`Delete ${label}? This cannot be undone.`)) return;

  journals = journals.filter((item) => item.id !== id);
  localStorage.setItem('cozyJournals', JSON.stringify(journals));

  if (currentJournalId === id) {
    currentJournalId = null;
    switchView('home');
  }
  renderHome();
}

function renderHome() {
  journalList.innerHTML = '';
  journals.forEach((j) => {
    const card = document.createElement('div');
    card.className = 'journal-card';

    const info = document.createElement('div');
    const titleEl = document.createElement('h3');
    titleEl.textContent = j.title || 'Untitled Page';

    const dateEl = document.createElement('small');
    dateEl.textContent = j.date || '';

    info.appendChild(titleEl);
    info.appendChild(dateEl);

    const delBtn = document.createElement('button');
    delBtn.className = 'card-delete-btn';
    delBtn.title = 'Delete journal';
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // Prevents opening the journal when clicking ✕
      deleteJournal(j.id);
    });

    card.appendChild(info);
    card.appendChild(delBtn);
    card.addEventListener('click', () => openJournal(j.id));
    journalList.appendChild(card);
  });
}

document.getElementById('delete-btn').addEventListener('click', () => {
  if (!currentJournalId) return;
  const exists = journals.some((item) => item.id === currentJournalId);
  if (!exists) {
    // Unsaved new page: just discard and go home
    if (confirm('Discard this unsaved page?')) {
      currentJournalId = null;
      renderHome();
      switchView('home');
    }
    return;
  }
  deleteJournal(currentJournalId);
});
function getPointerPosition(e) {
  if (e.touches && e.touches.length > 0) {
    return { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }
  return { x: e.clientX, y: e.clientY };
}
