// ─────────────────────────────────────────
//  STATE
//  notes is a List (Array) of note objects:
//  [{ id, title, tasks: [{ id, text, done }] }]
// ─────────────────────────────────────────

let notes = JSON.parse(localStorage.getItem('todo_notes') || '[]');
let activeId = notes.length > 0 ? notes[0].id : null;

// ─────────────────────────────────────────
//  PERSISTENCE
// ─────────────────────────────────────────

function save() {
  localStorage.setItem('todo_notes', JSON.stringify(notes));
}

// ─────────────────────────────────────────
//  LIST HELPERS  (Array methods throughout)
// ─────────────────────────────────────────

/** Find a note by id using Array.find() */
function findNote(id) {
  return notes.find(note => note.id === id);
}

/** Find a task inside a note using Array.find() */
function findTask(note, taskId) {
  return note.tasks.find(task => task.id === taskId);
}

/** Count done tasks using Array.filter() */
function countDone(tasks) {
  return tasks.filter(task => task.done).length;
}

/** Build sidebar card HTML for each note using Array.map() + Array.join() */
function buildNoteCards() {
  return notes
    .map(note => {
      const done  = countDone(note.tasks);      // filter
      const total = note.tasks.length;
      const meta  = total === 0 ? 'No tasks' : `${done}/${total} done`;
      const activeClass = note.id === activeId ? 'active' : '';
      return `
        <div class="note-card ${activeClass}" data-id="${note.id}">
          <div class="note-card-title">${escHtml(note.title)}</div>
          <div class="note-card-meta">${meta}</div>
          <button class="note-card-delete" data-delete-note="${note.id}" title="Delete note">✕</button>
        </div>`;
    })
    .join('');
}

/** Build task item HTML for each task using Array.map() + Array.join() */
function buildTaskItems(tasks) {
  return tasks
    .map(task => {
      const doneClass    = task.done ? 'done' : '';
      const checkedClass = task.done ? 'checked' : '';
      return `
        <div class="task-item ${doneClass}" data-task-id="${task.id}">
          <div class="task-checkbox ${checkedClass}" data-toggle-task="${task.id}"></div>
          <div class="task-label" data-toggle-task="${task.id}">${escHtml(task.text)}</div>
          <button class="task-delete" data-delete-task="${task.id}" title="Delete task">🗑</button>
        </div>`;
    })
    .join('');
}

// ─────────────────────────────────────────
//  RENDER
// ─────────────────────────────────────────

function renderSidebar() {
  const list = document.getElementById('notesList');
  if (notes.length === 0) {
    list.innerHTML = '<div class="empty-sidebar">No notes yet.<br>Click <strong>+ New Note</strong> to begin.</div>';
    return;
  }
  list.innerHTML = buildNoteCards();   // uses map + join
}

function renderMain() {
  const main = document.getElementById('main');
  const note = findNote(activeId);     // uses find

  if (!note) {
    main.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📋</div>
        <div class="empty-state-title">No note selected</div>
        <div class="empty-state-sub">Create a new note or select one from the sidebar to get started.</div>
      </div>`;
    return;
  }

  const done  = countDone(note.tasks);  // filter
  const total = note.tasks.length;
  const pct   = total === 0 ? 0 : Math.round((done / total) * 100);

  const tasksHTML = note.tasks.length === 0
    ? `<div style="color:var(--text-muted);font-size:13px;padding:12px 0;">No tasks yet — add one above!</div>`
    : buildTaskItems(note.tasks);        // map + join

  main.innerHTML = `
    <div class="main-header">
      <input class="note-title-input" id="noteTitleInput"
        value="${escHtml(note.title)}" placeholder="Note title…" maxlength="60" />
    </div>

    <div class="add-task-row">
      <input class="task-input" id="taskInput" placeholder="Add a new task…" />
      <button class="add-btn" id="addTaskBtn">＋ Add</button>
    </div>

    <div class="tasks-list" id="tasksList">${tasksHTML}</div>

    <div class="progress-section">
      <div class="progress-label">${done} of ${total} task${total !== 1 ? 's' : ''} completed</div>
      <div class="progress-bar-wrap">
        <div class="progress-bar-fill" style="width:${pct}%"></div>
      </div>
    </div>`;

  // Wire up main panel events after render
  document.getElementById('noteTitleInput').addEventListener('input', e => updateTitle(e.target.value));
  document.getElementById('addTaskBtn').addEventListener('click', addTask);
  document.getElementById('taskInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') addTask();
  });
}

function render() {
  renderSidebar();
  renderMain();
}

// ─────────────────────────────────────────
//  NOTE ACTIONS
// ─────────────────────────────────────────

function selectNote(id) {
  activeId = id;
  render();
}

function createNote(title) {
  const note = {
    id: Date.now().toString(),
    title: title || 'Untitled Note',
    tasks: []                         // starts as empty list
  };
  notes.unshift(note);               // add to front of list
  activeId = note.id;
  save();
  render();
}

function deleteNote(id) {
  notes = notes.filter(note => note.id !== id);   // filter out deleted note
  if (activeId === id) {
    activeId = notes.length > 0 ? notes[0].id : null;
  }
  save();
  render();
}

function updateTitle(val) {
  const note = findNote(activeId);   // find
  if (note) { note.title = val; save(); renderSidebar(); }
}

// ─────────────────────────────────────────
//  TASK ACTIONS
// ─────────────────────────────────────────

function addTask() {
  const input = document.getElementById('taskInput');
  const text  = input.value.trim();
  if (!text) return;

  const note = findNote(activeId);   // find
  if (!note) return;

  const task = { id: Date.now().toString(), text, done: false };
  note.tasks.push(task);             // push onto task list
  save();
  input.value = '';
  render();
}

function toggleTask(taskId) {
  const note = findNote(activeId);   // find
  if (!note) return;

  const task = findTask(note, taskId);  // find inside list
  if (task) { task.done = !task.done; save(); render(); }
}

function deleteTask(taskId) {
  const note = findNote(activeId);   // find
  if (!note) return;

  note.tasks = note.tasks.filter(task => task.id !== taskId);  // filter out deleted task
  save();
  render();
}

// ─────────────────────────────────────────
//  MODAL
// ─────────────────────────────────────────

function openModal() {
  document.getElementById('modalOverlay').classList.add('visible');
  setTimeout(() => document.getElementById('newNoteInput').focus(), 100);
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('visible');
  document.getElementById('newNoteInput').value = '';
}

function confirmCreateNote() {
  const val = document.getElementById('newNoteInput').value.trim();
  createNote(val);
  closeModal();
}

// ─────────────────────────────────────────
//  EVENT DELEGATION
//  One listener per container handles all
//  dynamic child clicks via dataset attrs
// ─────────────────────────────────────────

// Sidebar: select note or delete note
document.getElementById('notesList').addEventListener('click', e => {
  // Delete note button
  const deleteBtn = e.target.closest('[data-delete-note]');
  if (deleteBtn) {
    e.stopPropagation();
    deleteNote(deleteBtn.dataset.deleteNote);
    return;
  }
  // Select note card
  const card = e.target.closest('[data-id]');
  if (card) selectNote(card.dataset.id);
});

// Main panel: toggle task or delete task (delegated to document since main re-renders)
document.getElementById('main').addEventListener('click', e => {
  const toggleEl = e.target.closest('[data-toggle-task]');
  if (toggleEl) { toggleTask(toggleEl.dataset.toggleTask); return; }

  const deleteEl = e.target.closest('[data-delete-task]');
  if (deleteEl) { deleteTask(deleteEl.dataset.deleteTask); return; }
});

// Nav: open modal
document.getElementById('newNoteBtn').addEventListener('click', openModal);

// Modal buttons
document.getElementById('modalConfirmBtn').addEventListener('click', confirmCreateNote);
document.getElementById('modalCancelBtn').addEventListener('click', closeModal);

// Close modal on overlay click
document.getElementById('modalOverlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});

// Modal keyboard shortcuts
document.getElementById('newNoteInput').addEventListener('keydown', e => {
  if (e.key === 'Enter')  confirmCreateNote();
  if (e.key === 'Escape') closeModal();
});

// ─────────────────────────────────────────
//  UTILITY
// ─────────────────────────────────────────

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────

render();