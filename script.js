import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore, collection, addDoc, onSnapshot, deleteDoc, doc, updateDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "stst-tasks.firebaseapp.com",
  projectId: "stst-tasks",
  storageBucket: "stst-tasks.firebasestorage.app",
  messagingSenderId: "988063492667",
  appId: "1:988063492667:web:a7d3ee4833b087d1d30a1e"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const taskInput = document.getElementById("taskInput");
const taskCategory = document.getElementById("taskCategory");
const recurringCheck = document.getElementById("recurringCheck");
const addBtn = document.getElementById("addBtn");
const themeToggle = document.getElementById("themeToggle");
const appContainer = document.getElementById("appContainer");
const clearCompletedBtn = document.getElementById("clearCompleted");
const toggleActivityBtn = document.getElementById("toggleActivityBtn");
const activitySidebar = document.getElementById("activitySidebar");
const closeActivityBtn = document.getElementById("closeActivityBtn");

const CATEGORIES = ["user1", "user2", "daily", "weekly"];

// Global state for UI
let tasksArray = [];
let activities = [];
let expandedTasks = new Set();
let lastCompletedSections = new Set();

// --------------------
// RANDOM BACKGROUNDS
// --------------------
const lightGradients = [
  "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
  "linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)",
  "linear-gradient(135deg, #fad0c4 0%, #ffd1ff 100%)",
  "linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)",
  "linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)"
];
const darkGradients = [
  "linear-gradient(135deg, #1f1c2c 0%, #928dab 100%)",
  "linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)",
  "linear-gradient(135deg, #141e30 0%, #243b55 100%)",
  "linear-gradient(135deg, #4b134f 0%, #c94b4b 100%)",
  "linear-gradient(135deg, #232526 0%, #414345 100%)"
];

function setRandomBackground(){
  const isDark = document.body.classList.contains("dark");
  const palettes = isDark ? darkGradients : lightGradients;
  const randomBg = palettes[Math.floor(Math.random() * palettes.length)];
  document.body.style.backgroundImage = randomBg;
}

// UI Bump animation
function triggerScreenBump(){
  appContainer.classList.remove('bump');
  void appContainer.offsetWidth;
  appContainer.classList.add('bump');
  setTimeout(()=> appContainer.classList.remove('bump'), 200);
}

// --------------------
// DARK MODE & INITIAL LOAD
// --------------------
if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
  themeToggle.textContent = "☀";
}
setRandomBackground();

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
  themeToggle.textContent = document.body.classList.contains("dark") ? "☀" : "🌙";
  setRandomBackground();
  triggerScreenBump();
});

// --------------------
// ACTIVITY SIDEBAR
// --------------------
toggleActivityBtn.addEventListener("click", () => {
  activitySidebar.classList.toggle("active");
});
closeActivityBtn.addEventListener("click", () => {
  activitySidebar.classList.remove("active");
});

// --------------------
// ACTIVITY LOG (Firestore)
// --------------------
const activityRef = collection(db, "activity");

function logActivity(action, taskText, category) {
  const shortText = (taskText || "").substring(0, 45) + (taskText.length > 45 ? "..." : "");
  addDoc(activityRef, {
    timestamp: Date.now(),
    action: action,
    taskText: shortText,
    category: category || "—"
  });
}

function renderActivityLog() {
  const ul = document.getElementById("activityList");
  if (!ul) return;
  ul.innerHTML = activities.map(act => `
    <li>
      <span class="time">${new Date(act.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
      <strong>${act.action}</strong> ${act.taskText}
      <span style="font-size:0.75rem; opacity:0.7;">(${act.category})</span>
    </li>
  `).join('') || `<li style="opacity:0.6; text-align:center; padding:30px 0;">No activity yet ✨</li>`;
}

onSnapshot(activityRef, (snapshot) => {
  activities = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 30);
  renderActivityLog();
});

// --------------------
// CONFETTI CELEBRATION
// --------------------
function celebrate() {
  const colors = ['#667eea', '#764ba2', '#22c55e', '#f59e0b', '#ef4444', '#a78bfa'];
  for (let i = 0; i < 180; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    c.style.width = (Math.random() * 9 + 7) + 'px';
    c.style.height = c.style.width;
    c.style.opacity = Math.random() * 0.8 + 0.6;
    c.style.animationDuration = (Math.random() * 3.2 + 3.8) + 's';
    c.style.animationDelay = '-' + (Math.random() * 2) + 's';
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 8000);
  }
}

// --------------------
// SECTION TITLE EDITING
// --------------------
const SECTION_TITLE_KEY = "stst_section_titles";

function updateSelectOption(cat, text) {
  const opt = document.getElementById(`opt-${cat}`);
  if (opt) opt.textContent = text;
}

function loadSectionTitles(){
  const stored = JSON.parse(localStorage.getItem(SECTION_TITLE_KEY) || "{}");
  CATEGORIES.forEach(cat => {
    const el = document.querySelector(`.section-title[data-key="${cat}"]`);
    if (el) {
      const titleText = stored[cat] || el.textContent;
      el.textContent = titleText;
      updateSelectOption(cat, titleText);
    }
  });
}

function saveSectionTitle(cat, newText){
  const stored = JSON.parse(localStorage.getItem(SECTION_TITLE_KEY) || "{}");
  stored[cat] = newText;
  localStorage.setItem(SECTION_TITLE_KEY, JSON.stringify(stored));
  updateSelectOption(cat, newText);
}

document.querySelectorAll('.edit-section').forEach(btn => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.key;
    const span = document.querySelector(`.section-title[data-key="${key}"]`);
    if (!span) return;
    const current = span.textContent;
    const newText = prompt("Edit section title:", current);
    if (!newText || newText.trim() === "") return;
    span.textContent = newText.trim();
    saveSectionTitle(key, newText.trim());
    triggerScreenBump();
  });
});

// --------------------
// SUBTASK HELPERS
// --------------------
function renderSubtasksHTML(subtasks = [], taskId) {
  if (!subtasks.length) {
    return `<p class="no-subtasks">No subtasks yet ✨</p>`;
  }
  return subtasks.map(sub => `
    <div class="subtask-item">
      <input type="checkbox" ${sub.done ? 'checked' : ''} onchange="toggleSubtask('${taskId}', '${sub.id}', this.checked)">
      <span class="subtask-text ${sub.done ? 'done' : ''}">${sub.text}</span>
      <button onclick="deleteSubtask('${taskId}', '${sub.id}')" class="delete-btn" style="padding:4px 8px;font-size:0.8rem;">❌</button>
    </div>
  `).join('');
}

// --------------------
// ADD TASK
// --------------------
async function addTask(){
  const text = taskInput.value.trim();
  const category = taskCategory.value;
  if (!text) return;

  triggerScreenBump();

  await addDoc(collection(db, "tasks"), {
    text: text,
    category: category,
    done: false,
    timestamp: Date.now(),
    order: Date.now(),
    subtasks: [],
    isRecurring: recurringCheck.checked
  });

  logActivity("Task added", text, category);

  taskInput.value = "";
  recurringCheck.checked = false;
}

addBtn.addEventListener("click", addTask);
taskInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") addTask();
});

// --------------------
// CLEAR COMPLETED
// --------------------
clearCompletedBtn.addEventListener("click", async () => {
  if (!confirm("Delete ALL completed tasks? This action cannot be undone.")) return;

  triggerScreenBump();
  const doneTasks = tasksArray.filter(t => t.done);
  
  for (const task of doneTasks) {
    await deleteDoc(doc(db, "tasks", task.id));
  }
  if (doneTasks.length) {
    logActivity(`Cleared ${doneTasks.length} completed tasks`, "", "global");
  }
});

// --------------------
// REALTIME LISTENER + ALL FEATURES
// --------------------
onSnapshot(collection(db, "tasks"), (snapshot) => {
  const lists = {};
  const counts = { global: { total: 0, done: 0 } };
  CATEGORIES.forEach(cat => {
    lists[cat] = "";
    counts[cat] = { total: 0, done: 0 };
  });

  tasksArray = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    .sort((a,b) => (a.order || a.timestamp) - (b.order || b.timestamp));

  tasksArray.forEach((task) => {
    const cat = task.category && CATEGORIES.includes(task.category) ? task.category : "user1";
    if (!counts[cat]) counts[cat] = { total: 0, done: 0 };

    counts[cat].total++;
    counts.global.total++;
    if (task.done) {
      counts[cat].done++;
      counts.global.done++;
    }

    const safeText = (task.text || "").replace(/'/g, "\\'");

    lists[cat] += `
      <li id="task-${task.id}" data-id="${task.id}" data-order="${task.order || task.timestamp}" draggable="true">
        <div class="task-main">
          <div class="task-info">
            <span class="drag-handle">≡</span>
            <span class="task-text ${task.done ? "done" : ""}" onclick="toggleSubtasks('${task.id}')">${task.text}</span>
            ${task.isRecurring ? `<span class="recurring-badge">🔄</span>` : ''}
          </div>
          <div class="actions">
            <button class="action-btn complete-btn" onclick="toggleTask('${task.id}', ${task.done})" title="Mark as ${task.done ? 'undone' : 'done'}">✔</button>
            <button class="action-btn edit-btn" onclick="editTask('${task.id}', '${safeText}')" title="Edit task">✏️</button>
            <button class="action-btn" onclick="toggleRecurring('${task.id}')" title="${task.isRecurring ? 'Disable recurring' : 'Enable recurring'}" style="color:${task.isRecurring?'#f59e0b':'#64748b'}">${task.isRecurring ? '🔄' : '↻'}</button>
            <button class="action-btn delete-btn" onclick="deleteTask('${task.id}')" title="Delete task">❌</button>
          </div>
        </div>
        <div class="subtasks-wrapper">
          <div class="subtasks-toggle" onclick="toggleSubtasks('${task.id}')">
            ▶ Subtasks (${(task.subtasks && task.subtasks.length) || 0})
          </div>
          <div class="subtasks" id="subtasks-${task.id}" style="display:none;">
            ${renderSubtasksHTML(task.subtasks || [], task.id)}
            <div class="add-subtask" style="display:flex;gap:8px;margin-top:10px;">
              <input type="text" id="subinput-${task.id}" placeholder="New subtask..." style="flex:1;padding:8px 12px;border-radius:8px;border:1px solid #e2e8f0;font-size:0.9rem;" onkeypress="if(event.key==='Enter') addSubtask('${task.id}')">
              <button onclick="addSubtask('${task.id}')" style="padding:8px 14px;">＋</button>
            </div>
          </div>
        </div>
      </li>
    `;
  });

  // Render lists
  CATEGORIES.forEach(cat => {
    const listEl = document.getElementById(`list-${cat}`);
    if (listEl) {
      listEl.innerHTML = lists[cat] || `<li class="empty-state">No tasks yet ✨</li>`;
    }
  });

  // global stats
  document.getElementById("totalCount").textContent = counts.global.total;
  document.getElementById("doneCount").textContent = counts.global.done;
  document.getElementById("remainingCount").textContent = counts.global.total - counts.global.done;

  // per-section stats + progress + MILESTONES
  CATEGORIES.forEach(cat => {
    const statEl = document.getElementById(`stats-${cat}`);
    const progEl = document.getElementById(`progress-${cat}`);
    if (statEl && progEl) {
      const cTotal = counts[cat].total || 0;
      const cDone = counts[cat].done || 0;
      const percentage = cTotal === 0 ? 0 : (cDone / cTotal) * 100;
      statEl.textContent = `${cDone} / ${cTotal} Completed`;
      progEl.style.width = `${percentage}%`;

      // Milestone celebration
      if (cTotal > 0 && cDone === cTotal) {
        if (!lastCompletedSections.has(cat)) {
          lastCompletedSections.add(cat);
          celebrate();
          logActivity(`🎉 All ${cat} tasks completed!`, "", cat);
        }
      } else {
        lastCompletedSections.delete(cat);
      }
    }
  });

  // Global milestone
  if (counts.global.total > 0 && counts.global.done === counts.global.total) {
    celebrate();
  }

  // Restore expanded subtasks
  expandedTasks.forEach(id => {
    const el = document.getElementById(`subtasks-${id}`);
    if (el) el.style.display = 'block';
  });

  attachDragAndDrop();
});

// --------------------
// SUBTASK FUNCTIONS
// --------------------
window.toggleSubtasks = (id) => {
  const container = document.getElementById(`subtasks-${id}`);
  if (!container) return;
  const currentlyVisible = container.style.display !== 'none';
  container.style.display = currentlyVisible ? 'none' : 'block';
  if (currentlyVisible) expandedTasks.delete(id);
  else expandedTasks.add(id);
};

window.addSubtask = async (taskId) => {
  const input = document.getElementById(`subinput-${taskId}`);
  const text = input ? input.value.trim() : "";
  if (!text) return;

  const task = tasksArray.find(t => t.id === taskId);
  if (!task) return;

  const newSubtasks = [...(task.subtasks || []), {
    id: "sub_" + Date.now().toString(36),
    text: text,
    done: false
  }];

  await updateDoc(doc(db, "tasks", taskId), { subtasks: newSubtasks });
  logActivity("Subtask added", task.text, task.category);
  input.value = "";
};

window.toggleSubtask = async (taskId, subId, checked) => {
  const task = tasksArray.find(t => t.id === taskId);
  if (!task || !task.subtasks) return;

  const newSubtasks = task.subtasks.map(sub => 
    sub.id === subId ? { ...sub, done: checked } : sub
  );

  await updateDoc(doc(db, "tasks", taskId), { subtasks: newSubtasks });
  logActivity("Subtask updated", task.text, task.category);
};

window.deleteSubtask = async (taskId, subId) => {
  if (!confirm("Delete this subtask?")) return;
  const task = tasksArray.find(t => t.id === taskId);
  if (!task || !task.subtasks) return;

  const newSubtasks = task.subtasks.filter(sub => sub.id !== subId);
  await updateDoc(doc(db, "tasks", taskId), { subtasks: newSubtasks });
  logActivity("Subtask deleted", task.text, task.category);
};

// --------------------
// ACTIONS
// --------------------
window.toggleTask = async (id, currentStatus) => {
  const task = tasksArray.find(t => t.id === id);
  if (!task) return;

  triggerScreenBump();
  await updateDoc(doc(db, "tasks", id), { done: !currentStatus });

  if (!currentStatus) { // just completed
    logActivity("Task completed", task.text, task.category);

    // RECURRING AUTO-CREATE
    if (task.isRecurring) {
      await addDoc(collection(db, "tasks"), {
        text: task.text,
        category: task.category,
        done: false,
        timestamp: Date.now(),
        order: Date.now(),
        subtasks: [],
        isRecurring: true
      });
      logActivity("Recurring task auto-created", task.text, task.category);
      celebrate(); // extra celebration for recurring
    }
  }
};

window.deleteTask = async (id) => {
  const task = tasksArray.find(t => t.id === id);
  if (!task) return;
  if (!confirm("Delete this task permanently?")) return;
  
  triggerScreenBump();
  const taskElement = document.getElementById(`task-${id}`);
  if (taskElement) taskElement.classList.add('removing');

  setTimeout(async () => {
    await deleteDoc(doc(db, "tasks", id));
    logActivity("Task deleted", task.text, task.category);
  }, 300);
};

window.editTask = async (id, oldText) => {
  const task = tasksArray.find(t => t.id === id);
  if (!task) return;

  const newText = prompt("Edit your task:", oldText);
  if (!newText || newText.trim() === "") return;

  triggerScreenBump();
  const taskElement = document.getElementById(`task-${id}`);
  if (taskElement) taskElement.classList.add('editing');

  await updateDoc(doc(db, "tasks", id), { text: newText.trim() });
  logActivity("Task edited", newText.trim(), task.category);

  setTimeout(() => { if (taskElement) taskElement.classList.remove('editing'); }, 300);
};

window.toggleRecurring = async (id) => {
  const task = tasksArray.find(t => t.id === id);
  if (!task) return;

  const newVal = !task.isRecurring;
  await updateDoc(doc(db, "tasks", id), { isRecurring: newVal });
  logActivity(newVal ? "Recurring enabled" : "Recurring disabled", task.text, task.category);
  triggerScreenBump();
};

// --------------------
// DRAG & DROP
// --------------------
function attachDragAndDrop(){
  const lists = document.querySelectorAll('.droppable-list');
  const items = document.querySelectorAll('li[draggable="true"]');

  items.forEach(item => {
    item.addEventListener('dragstart', () => item.classList.add('dragging'));
    item.addEventListener('dragend', () => item.classList.remove('dragging'));
  });

  lists.forEach(list => {
    list.addEventListener('dragover', e => {
      e.preventDefault();
      const afterElement = getDragAfterElement(list, e.clientY);
      const draggable = document.querySelector('.dragging');
      if (draggable) {
        if (afterElement == null) list.appendChild(draggable);
        else list.insertBefore(draggable, afterElement);
      }
    });

    list.addEventListener('drop', async e => {
      e.preventDefault();
      const draggable = document.querySelector('.dragging');
      if (!draggable) return;

      triggerScreenBump();

      const newCategory = list.parentElement.dataset.category;
      const taskId = draggable.dataset.id;
      const oldTask = tasksArray.find(t => t.id === taskId);

      const prev = draggable.previousElementSibling;
      const next = draggable.nextElementSibling;

      let newOrder;
      if (!prev && !next) newOrder = Date.now();
      else if (!prev) newOrder = parseFloat(next.dataset.order) - 1000;
      else if (!next) newOrder = parseFloat(prev.dataset.order) + 1000;
      else newOrder = (parseFloat(prev.dataset.order) + parseFloat(next.dataset.order)) / 2;

      await updateDoc(doc(db, "tasks", taskId), { category: newCategory, order: newOrder });

      if (oldTask) {
        logActivity(`Task moved to ${newCategory}`, oldTask.text, newCategory);
      }

      if (newCategory === "daily" || newCategory === "weekly") {
        const sec = document.querySelector(`.task-section[data-category="${newCategory}"]`);
        if (sec) {
          sec.classList.add('shake');
          setTimeout(()=> sec.classList.remove('shake'), 700);
        }
      }
    });
  });
}

function getDragAfterElement(container, y) {
  const draggableElements = [...container.querySelectorAll('li:not(.dragging)')];
  return draggableElements.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) {
      return { offset: offset, element: child };
    } else {
      return closest;
    }
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// --------------------
// Load titles
// --------------------
loadSectionTitles();