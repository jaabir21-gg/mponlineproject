// ---------------------------------------------------------
// Task Management - Frontend logic
// Talks to the Flask API endpoints under /api/tasks
// ---------------------------------------------------------

const modal = document.getElementById("taskModal");
const openModalBtn = document.getElementById("openModalBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");
const taskForm = document.getElementById("taskForm");
const taskTableBody = document.getElementById("taskTableBody");
const emptyState = document.getElementById("emptyState");
const messageBox = document.getElementById("messageBox");
const modalTitle = document.getElementById("modalTitle");
const saveTaskBtn = document.getElementById("saveTaskBtn");
const taskIdField = document.getElementById("task_id");

// ---------- Modal open/close ----------
openModalBtn.addEventListener("click", () => {
    openModalForAdd();
});

cancelModalBtn.addEventListener("click", () => {
    closeModal();
});

function openModalForAdd() {
    taskForm.reset();
    taskIdField.value = "";
    modalTitle.textContent = "Add New Task";
    saveTaskBtn.textContent = "Save Task";
    modal.style.display = "flex";
}

function openModalForEdit(task) {
    document.getElementById("employee_id").value = task.employee_id;
    document.getElementById("employee_name").value = task.employee_name;
    document.getElementById("task_title").value = task.task_title;
    document.getElementById("completed").value = task.completed;
    taskIdField.value = task.id;
    modalTitle.textContent = "Edit Task";
    saveTaskBtn.textContent = "Update Task";
    modal.style.display = "flex";
}

function closeModal() {
    modal.style.display = "none";
    taskForm.reset();
    taskIdField.value = "";
}

// ---------- Helper: show a temporary message ----------
function showMessage(text, type = "success") {
    messageBox.textContent = text;
    messageBox.className = `alert alert-${type}`;
    messageBox.style.display = "block";
    setTimeout(() => {
        messageBox.style.display = "none";
    }, 3000);
}

// Keep the last loaded tasks in memory so Edit can look up full task data by id
let currentTasks = [];

// ---------- Fetch and render all tasks ----------
async function loadTasks() {
    try {
        const res = await fetch("/api/tasks");
        const data = await res.json();

        if (!data.success) {
            showMessage(data.message || "Failed to load tasks.", "error");
            return;
        }

        currentTasks = data.tasks;
        renderTasks(data.tasks);
    } catch (err) {
        showMessage("Error connecting to server.", "error");
    }
}

function renderTasks(tasks) {
    taskTableBody.innerHTML = "";

    if (!tasks || tasks.length === 0) {
        emptyState.style.display = "block";
        return;
    }

    emptyState.style.display = "none";

    tasks.forEach(task => {
        const row = document.createElement("tr");

        const statusText = task.completed === "Yes" ? "Completed" : "Pending";
        const statusClass = task.completed === "Yes" ? "done" : "pending";

        row.innerHTML = `
    <td>${task.id}</td>
    <td>${escapeHtml(task.employee_id)}</td>
    <td>${escapeHtml(task.employee_name)}</td>
    <td>${escapeHtml(task.task_title)}</td>
    <td>
        <span class="status ${statusClass}">
            <span class="dot"></span>
            ${statusText}
        </span>
    </td>
    <td>${task.created_at ? new Date(task.created_at).toLocaleString() : ""}</td>
    <td>
        <button class="btn btn-edit" data-id="${task.id}">Edit</button>
        <button class="btn btn-danger" data-id="${task.id}">Delete</button>
    </td>
`;

        taskTableBody.appendChild(row);
    });

    // Attach edit handlers
    document.querySelectorAll(".btn-edit").forEach(btn => {
        btn.addEventListener("click", () => {
            const task = currentTasks.find(t => String(t.id) === btn.dataset.id);
            if (task) openModalForEdit(task);
        });
    });

    // Attach delete handlers
    document.querySelectorAll(".btn-danger").forEach(btn => {
        btn.addEventListener("click", () => deleteTask(btn.dataset.id));
    });
}

// Basic HTML escaping to avoid rendering issues with special characters
function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

// ---------- Add or update a task ----------
taskForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = {
        employee_id: document.getElementById("employee_id").value.trim(),
        employee_name: document.getElementById("employee_name").value.trim(),
        task_title: document.getElementById("task_title").value.trim(),
        completed: document.getElementById("completed").value
    };

    const editingId = taskIdField.value;
    const isEditing = Boolean(editingId);

    const url = isEditing ? `/api/tasks/${editingId}` : "/api/tasks";
    const method = isEditing ? "PUT" : "POST";

    try {
        const res = await fetch(url, {
            method: method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (data.success) {
            closeModal();
            showMessage(isEditing ? "Task updated successfully." : "Task added successfully.", "success");
            loadTasks();
        } else {
            showMessage(data.message || "Failed to save task.", "error");
        }
    } catch (err) {
        showMessage("Error connecting to server.", "error");
    }
});

// ---------- Delete task ----------
async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    try {
        const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
        const data = await res.json();

        if (data.success) {
            showMessage("Task deleted.", "success");
            loadTasks();
        } else {
            showMessage(data.message || "Failed to delete task.", "error");
        }
    } catch (err) {
        showMessage("Error connecting to server.", "error");
    }
}

// ---------- Initial load ----------
loadTasks();
