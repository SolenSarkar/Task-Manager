(() => {
  const STORAGE_KEY = "task_dashboard_v1";

  const $ = (sel) => document.querySelector(sel);

  const els = {
    taskForm: $("#taskForm"),
    taskId: $("#taskId"),
    titleInput: $("#titleInput"),
    descInput: $("#descInput"),
    statusInput: $("#statusInput"),

    submitBtn: $("#submitBtn"),
    cancelEditBtn: $("#cancelEditBtn"),

    searchInput: $("#searchInput"),
    statusFilter: $("#statusFilter"),

    tbody: $("#taskTbody"),
    emptyState: $("#emptyState"),
    countsText: $("#countsText"),
    clearAllBtn: $("#clearAllBtn"),
  };

  const uid = () => "t_" + Math.random().toString(16).slice(2) + "_" + Date.now().toString(16);

  const loadTasks = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const saveTasks = (next) => localStorage.setItem(STORAGE_KEY, JSON.stringify(next));

  let tasks = loadTasks();

  const normalize = (s) => String(s ?? "").toLowerCase().trim();

  const badgeClassForStatus = (status) => {
    const s = normalize(status);
    if (s === "todo") return "todo";
    if (s === "doing") return "doing";
    return "done";
  };

  const statusLabel = (status) => {
    const s = normalize(status);
    if (s === "todo") return "To Do";
    if (s === "doing") return "In Progress";
    return "Done";
  };

  const matchesFilters = (task) => {
    const q = normalize(els.searchInput.value);
    const sf = normalize(els.statusFilter.value);

    const haystack = `${task.title} ${task.description}`;
    const textOk = !q || normalize(haystack).includes(q);
    const statusOk = sf === "all" || normalize(task.status) === sf;

    return textOk && statusOk;
  };

  let editingTaskId = null;

  const setEditingMode = (task) => {
    editingTaskId = task?.id ?? null;
    els.taskId.value = editingTaskId ?? "";

    els.titleInput.value = task?.title ?? "";
    els.descInput.value = task?.description ?? "";
    els.statusInput.value = task?.status ?? "todo";

    if (editingTaskId) {
      els.submitBtn.textContent = "Update Task";
      els.cancelEditBtn.hidden = false;
      els.titleInput.focus();
    } else {
      els.submitBtn.textContent = "Add Task";
      els.cancelEditBtn.hidden = true;
      els.taskForm.reset();
    }
  };

  const clearForm = () => setEditingMode(null);

  const escapeHtml = (s) => {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "<")
      .replaceAll(">", ">")
      .replaceAll('"', " ")
      .replaceAll("'", "&#039;");
  };

  const renderRow = (task) => {
    const badge = `
      <span class="badge ${badgeClassForStatus(task.status)}">
        <span class="dot"></span>
        ${statusLabel(task.status)}
      </span>`;

    return `
      <tr data-id="${task.id}">
        <td>${badge}</td>
        <td><div style="font-weight:700;">${escapeHtml(task.title)}</div></td>
        <td><div class="task-desc">${escapeHtml(task.description)}</div></td>

        <td>
          <div class="row-actions">
            ${task.status && normalize(task.status) !== "done" ? `<button class="icon-btn" type="button" data-action="finish" data-id="${task.id}" title="Mark as finished">Finish</button>` : ""}
            <button class="icon-btn" type="button" data-action="edit" data-id="${task.id}">Edit</button>
            <button class="icon-btn danger" type="button" data-action="delete" data-id="${task.id}">Delete</button>
          </div>
        </td>
      </tr>
    `;
  };

  const render = () => {
    const filtered = tasks.filter(matchesFilters);

    els.tbody.innerHTML = "";
    els.emptyState.hidden = filtered.length !== 0;

    els.countsText.textContent = tasks.length === 1 ? "1 task" : `${tasks.length} tasks`;

    for (const task of filtered) {
      els.tbody.insertAdjacentHTML("beforeend", renderRow(task));
    }
  };

  const upsertTaskFromForm = (ev) => {
    ev.preventDefault();

    const title = els.titleInput.value.trim();
    const description = els.descInput.value.trim();
    const status = els.statusInput.value;

    if (!title || !description || !status) return;

    if (editingTaskId) {
      const idx = tasks.findIndex((t) => t.id === editingTaskId);
      if (idx !== -1) {
        tasks[idx] = {
          ...tasks[idx],
          title,
          description,
          status,
          updatedAt: Date.now(),
        };
        saveTasks(tasks);
      }
      clearForm();
      render();
      return;
    }

    tasks.unshift({
      id: uid(),
      title,
      description,
      status,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    saveTasks(tasks);
    clearForm();
    render();
  };

  const deleteTask = (id) => {
    tasks = tasks.filter((t) => t.id !== id);
    if (editingTaskId === id) clearForm();
    saveTasks(tasks);
    render();
  };

  const startEdit = (id) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    setEditingMode(task);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Events
  els.taskForm.addEventListener("submit", upsertTaskFromForm);

  els.cancelEditBtn.addEventListener("click", () => {
    clearForm();
    render();
  });

  els.searchInput.addEventListener("input", render);
  els.statusFilter.addEventListener("change", render);

  els.tbody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const action = btn.getAttribute("data-action");
    const id = btn.getAttribute("data-id");

    if (action === "edit") startEdit(id);
    if (action === "finish") {
      const task = tasks.find((t) => t.id === id);
      if (!task) return;
      if (normalize(task.status) !== "done") {
        task.status = "done";
        task.updatedAt = Date.now();
        saveTasks(tasks);
        render();
      }
    }
    if (action === "delete") {
      const task = tasks.find((t) => t.id === id);
      const ok = confirm(`Delete task?\n\n${task?.title ?? ""}`);
      if (ok) deleteTask(id);
    }
  });

  els.clearAllBtn.addEventListener("click", () => {
    const ok = confirm("Delete ALL tasks? This cannot be undone.");
    if (!ok) return;
    tasks = [];
    editingTaskId = null;
    saveTasks(tasks);
    clearForm();
    render();
  });

  render();
})();

