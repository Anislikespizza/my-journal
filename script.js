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
});

document.getElementById('back-btn').addEventListener('click', () => {
  renderHome();
  switchView('home');
});

function switchView(viewName) {
  homeView.classList.toggle('active', viewName === 'home');
  editorView.classList.toggle('active', viewName === 'editor');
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
function selectSticker(el) {
  document.querySelectorAll('.placed-sticker.selected').forEach((item) => {
    if (item !== el) item.classList.remove('selected');
  });
  if (el) el.classList.add('selected');
}

function attachStickerDeleteButton(el) {
  const existingBtn = el.querySelector('.sticker-delete-btn');
  if (existingBtn) existingBtn.remove();

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'sticker-delete-btn';
  delBtn.title = 'Remove sticker';
  delBtn.textContent = '✕';

  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    el.remove();
  });

  delBtn.addEventListener('mousedown', (e) => e.stopPropagation());
  delBtn.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });

  el.appendChild(delBtn);
}

function attachImageControls(el) {
  el.classList.add('image-sticker');

  const existingControls = el.querySelector('.sticker-controls');
  if (existingControls) existingControls.remove();

  const controls = document.createElement('div');
  controls.className = 'sticker-controls';

  const shrinkBtn = document.createElement('button');
  shrinkBtn.type = 'button';
  shrinkBtn.title = 'Smaller';
  shrinkBtn.textContent = '−';

  const growBtn = document.createElement('button');
  growBtn.type = 'button';
  growBtn.title = 'Larger';
  growBtn.textContent = '+';

  const rotateBtn = document.createElement('button');
  rotateBtn.type = 'button';
  rotateBtn.title = 'Rotate';
  rotateBtn.textContent = '↻';

  const updateTransform = () => {
    const currentWidth = parseFloat(el.dataset.width) || 150;
    const currentAngle = parseFloat(el.dataset.angle) || 0;
    el.style.width = `${currentWidth}px`;
    el.style.transform = `rotate(${currentAngle}deg)`;
  };

  shrinkBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const w = parseFloat(el.dataset.width) || 150;
    el.dataset.width = Math.max(60, w - 20);
    updateTransform();
  });

  growBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const w = parseFloat(el.dataset.width) || 150;
    const maxW = Math.max(120, paper.clientWidth - 20);
    el.dataset.width = Math.min(maxW, w + 20);
    updateTransform();
  });

  rotateBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const angle = parseFloat(el.dataset.angle) || 0;
    el.dataset.angle = (angle + 15) % 360;
    updateTransform();
  });

  controls.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
  controls.addEventListener('mousedown', (e) => e.stopPropagation());

  controls.append(shrinkBtn, growBtn, rotateBtn);
  el.appendChild(controls);
  updateTransform();
}

function addSticker(emoji) {
  const el = document.createElement('div');
  el.className = 'placed-sticker';
  el.textContent = emoji;
  el.style.left = '80px';
  el.style.top = '80px';
  makeDraggable(el);
  selectSticker(el);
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
  el.className = 'placed-sticker image-sticker';
  el.dataset.width = '150';
  el.dataset.angle = '0';

  const img = document.createElement('img');
  img.src = src;
  img.draggable = false;
  el.appendChild(img);

  el.style.left = '60px';
  el.style.top = '100px';

  attachImageControls(el);
  makeDraggable(el);
  selectSticker(el);
  paper.appendChild(el);
}

function makeDraggable(el) {
  attachStickerDeleteButton(el);

  let startX = 0;
  let startY = 0;
  let origLeft = 0;
  let origTop = 0;

  const startDrag = (clientX, clientY) => {
    selectSticker(el);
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
        e.preventDefault();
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
}

function clearStickers() {
  document.querySelectorAll('.placed-sticker').forEach((s) => s.remove());
}

// Deselect sticker controls when tapping empty paper or text
paper.addEventListener('mousedown', (e) => {
  if (!e.target.closest('.placed-sticker')) selectSticker(null);
});
paper.addEventListener('touchstart', (e) => {
  if (!e.target.closest('.placed-sticker')) selectSticker(null);
}, { passive: true });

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
    stickers: stickersHTML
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
    document.querySelectorAll('.placed-sticker').forEach((el) => {
      if (el.querySelector('img')) {
        attachImageControls(el);
      }
      makeDraggable(el);
    });
  }

  switchView('editor');
}

document.getElementById('delete-btn').addEventListener('click', () => {
  if (!currentJournalId) {
    switchView('home');
    return;
  }

  const target = journals.find((j) => j.id === currentJournalId);
  const label = target && target.title ? `"${target.title}"` : 'this journal page';
  const confirmed = confirm(`Are you sure you want to delete ${label}? This cannot be undone.`);
  if (!confirmed) return;

  journals = journals.filter((j) => j.id !== currentJournalId);
  localStorage.setItem('cozyJournals', JSON.stringify(journals));
  currentJournalId = null;

  renderHome();
  switchView('home');
});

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