/**
 * StudyGenius AI — Study Planner Page
 * Today's tasks, weekly schedule grid (Mon-Sun), add/edit/delete task modal,
 * completion checkboxes, per-day and weekly progress indicators, localStorage persistence.
 */

import { state, getActivePlannerTasks, savePlannerTasks, escapeHtml } from '../state.js';
import { openModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { upsertPlannerTaskCloud, deletePlannerTaskCloud } from '../db.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const JS_DAY_TO_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getPriorityBadge(priority) {
  if (priority === 'High') return 'badge-danger';
  if (priority === 'Medium') return 'badge-warning';
  return 'badge-neutral';
}

function openTaskModal(existingTask, onSave) {
  const isEdit = Boolean(existingTask);
  const task = existingTask || {
    title: '',
    subject: 'Computer Science',
    day: JS_DAY_TO_SHORT[new Date().getDay()],
    time: '18:00',
    priority: 'Medium'
  };

  openModal({
    title: isEdit ? 'Edit Study Task' : 'Add Study Task',
    bodyHtml: `
      <form id="planner-task-form" style="display: grid; gap: var(--space-3);">
        <div class="form-group">
          <label for="task-title" class="form-label">Task Title</label>
          <input type="text" id="task-title" class="input" required value="${escapeHtml(task.title)}" placeholder="e.g., Revise Neural Network Flashcards" />
          <div class="form-error" id="task-title-err" hidden>Please enter a task title.</div>
        </div>

        <div class="grid grid-2" style="gap: var(--space-3);">
          <div class="form-group">
            <label for="task-subject" class="form-label">Subject</label>
            <input type="text" id="task-subject" class="input" value="${escapeHtml(task.subject)}" placeholder="e.g., Biology" />
          </div>
          <div class="form-group">
            <label for="task-priority" class="form-label">Priority</label>
            <select id="task-priority" class="select">
              ${['High', 'Medium', 'Low']
                .map((p) => `<option value="${p}" ${task.priority === p ? 'selected' : ''}>${p}</option>`)
                .join('')}
            </select>
          </div>
        </div>

        <div class="grid grid-2" style="gap: var(--space-3);">
          <div class="form-group">
            <label for="task-day" class="form-label">Day of Week</label>
            <select id="task-day" class="select">
              ${DAYS.map((d) => `<option value="${d}" ${task.day === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label for="task-time" class="form-label">Time</label>
            <input type="time" id="task-time" class="input" value="${escapeHtml(task.time)}" />
          </div>
        </div>
      </form>
    `,
    confirmText: isEdit ? 'Save Changes' : 'Add Task',
    onConfirm: (dialog) => {
      const titleInput = dialog.querySelector('#task-title');
      const errEl = dialog.querySelector('#task-title-err');
      const title = titleInput.value.trim();
      if (!title) {
        errEl.hidden = false;
        titleInput.focus();
        return false;
      }

      onSave({
        ...task,
        id: task.id || 'task-' + Date.now(),
        title,
        subject: dialog.querySelector('#task-subject').value.trim() || 'General',
        priority: dialog.querySelector('#task-priority').value,
        day: dialog.querySelector('#task-day').value,
        time: dialog.querySelector('#task-time').value || '09:00',
        completed: Boolean(task.completed)
      });
      return true;
    }
  });
}

export function renderPlannerPage() {
  const todayShort = JS_DAY_TO_SHORT[new Date().getDay()];
  const tasks = getActivePlannerTasks();
  const todaysTasks = tasks.filter((t) => t.day === todayShort);
  const completedCount = tasks.filter((t) => t.completed).length;
  const weeklyPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Study Planner</h1>
        <p class="page-subtitle">Organize daily revision blocks and track weekly progress (${
          state.user ? 'synced to your account' : 'saved locally in this browser'
        }).</p>
      </div>
      <button type="button" class="btn btn-primary" id="planner-add-btn">
        <i data-lucide="plus" class="icon-sm" aria-hidden="true"></i>
        <span>Add Study Task</span>
      </button>
    </div>

    <!-- Summary & Today's Tasks -->
    <div class="grid grid-2" style="margin-bottom: var(--space-5);">
      <section class="card card-padding">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-3);">
          <h2 style="font-size: var(--text-lg);">Weekly Progress</h2>
          <span class="badge badge-primary">${completedCount} / ${tasks.length} Done</span>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: var(--text-xs); margin-bottom: 6px;">
          <span class="text-secondary">Overall Completion</span>
          <strong>${weeklyPct}%</strong>
        </div>
        <div class="progress-track" style="margin-bottom: var(--space-4);">
          <div class="progress-fill" style="width: ${weeklyPct}%;"></div>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          ${DAYS.map((d) => {
            const dayTasks = tasks.filter((t) => t.day === d);
            const dayDone = dayTasks.filter((t) => t.completed).length;
            return `<span class="badge ${d === todayShort ? 'badge-primary' : 'badge-neutral'}">${d}: ${dayDone}/${dayTasks.length}</span>`;
          }).join('')}
        </div>
      </section>

      <section class="card card-padding">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-3);">
          <h2 style="font-size: var(--text-lg);">Today (${todayShort})</h2>
          <span class="badge badge-purple">${todaysTasks.length} scheduled</span>
        </div>
        ${
          todaysTasks.length === 0
            ? `<p class="text-secondary" style="font-size: var(--text-sm);">No study blocks scheduled for ${todayShort}. Click "Add Study Task" to plan today.</p>`
            : `<div style="display: grid; gap: 8px;">
                ${todaysTasks
                  .map(
                    (t) => `
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: var(--radius-sm); background: var(--color-surface-subtle); border: 1px solid var(--color-border);">
                      <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; min-width: 0;">
                        <input type="checkbox" data-toggle-task="${t.id}" ${t.completed ? 'checked' : ''} />
                        <span class="truncate" style="font-size: var(--text-sm); font-weight: 500; ${t.completed ? 'text-decoration: line-through; opacity: 0.65;' : ''}">
                          ${escapeHtml(t.title)}
                        </span>
                      </label>
                      <span class="badge ${getPriorityBadge(t.priority)}">${escapeHtml(t.time)}</span>
                    </div>
                  `
                  )
                  .join('')}
              </div>`
        }
      </section>
    </div>

    <!-- Weekly Schedule Grid -->
    <section aria-label="Weekly schedule grid">
      <h2 style="font-size: var(--text-lg); margin-bottom: var(--space-3);">Weekly Schedule</h2>
      <div class="weekly-grid">
        ${DAYS.map((day) => {
          const dayTasks = tasks
            .filter((t) => t.day === day)
            .sort((a, b) => a.time.localeCompare(b.time));
          const done = dayTasks.filter((t) => t.completed).length;
          const dayPct = dayTasks.length > 0 ? Math.round((done / dayTasks.length) * 100) : 0;

          return `
            <div class="day-column ${day === todayShort ? 'is-today' : ''}">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 4px;">
                <strong style="font-size: var(--text-sm);">${day} ${day === todayShort ? '(Today)' : ''}</strong>
                <span class="text-muted" style="font-size: 11px;">${done}/${dayTasks.length}</span>
              </div>
              <div class="progress-track" style="height: 5px; margin-bottom: 4px;">
                <div class="progress-fill" style="width: ${dayPct}%;"></div>
              </div>

              ${
                dayTasks.length === 0
                  ? `<div class="text-muted" style="font-size: var(--text-xs); text-align: center; margin: auto 0; padding: 16px 4px;">Free day</div>`
                  : dayTasks
                      .map(
                        (t) => `
                        <article class="planner-task-card ${t.completed ? 'is-done' : ''}">
                          <div style="display: flex; align-items: flex-start; gap: 8px;">
                            <input
                              type="checkbox"
                              aria-label="Mark ${escapeHtml(t.title)} complete"
                              data-toggle-task="${t.id}"
                              ${t.completed ? 'checked' : ''}
                              style="margin-top: 3px;"
                            />
                            <div style="min-width: 0; flex: 1;">
                              <div class="task-title-text" style="font-size: var(--text-xs); font-weight: 600; line-height: 1.4;">${escapeHtml(t.title)}</div>
                              <div class="text-muted" style="font-size: 11px; margin-top: 2px;">${escapeHtml(t.subject)} • ${escapeHtml(t.time)}</div>
                            </div>
                          </div>
                          <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 2px;">
                            <span class="badge ${getPriorityBadge(t.priority)}" style="font-size: 10px; padding: 1px 7px;">${escapeHtml(t.priority)}</span>
                            <div style="display: flex; gap: 2px;">
                              <button type="button" class="btn btn-ghost btn-icon-sm" data-edit-task="${t.id}" aria-label="Edit task ${escapeHtml(t.title)}">
                                <i data-lucide="pencil" class="icon-sm" aria-hidden="true"></i>
                              </button>
                              <button type="button" class="btn btn-ghost btn-icon-sm" data-delete-task="${t.id}" aria-label="Delete task ${escapeHtml(t.title)}">
                                <i data-lucide="trash-2" class="icon-sm" style="color: var(--color-danger);" aria-hidden="true"></i>
                              </button>
                            </div>
                          </div>
                        </article>
                      `
                      )
                      .join('')
              }
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

export function bindPlannerEvents(container, rerender) {
  const addBtn = container.querySelector('#planner-add-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      openTaskModal(null, async (newTask) => {
        if (state.user) {
          try {
            const saved = await upsertPlannerTaskCloud(newTask);
            state.cloudPlannerTasks = [...state.cloudPlannerTasks, saved];
            showToast({ title: 'Study task synced', type: 'success', duration: 2200 });
            rerender();
          } catch (err) {
            showToast({ title: 'Could not save task', message: err?.message || 'Try again.', type: 'error' });
          }
        } else {
          savePlannerTasks([...state.plannerTasks, newTask]);
          showToast({ title: 'Study task added', type: 'success', duration: 2200 });
          rerender();
        }
      });
    });
  }

  container.querySelectorAll('[data-toggle-task]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const id = cb.getAttribute('data-toggle-task');
      if (state.user) {
        const existing = state.cloudPlannerTasks.find((t) => t.id === id);
        if (!existing) return;
        try {
          const saved = await upsertPlannerTaskCloud({ ...existing, completed: cb.checked });
          state.cloudPlannerTasks = state.cloudPlannerTasks.map((t) => (t.id === id ? saved : t));
          showToast({ title: 'Synced', type: 'success', duration: 1500 });
          rerender();
        } catch (err) {
          cb.checked = !cb.checked;
          showToast({ title: 'Could not sync task', message: err?.message || 'Try again.', type: 'error' });
        }
      } else {
        const updated = state.plannerTasks.map((t) =>
          t.id === id ? { ...t, completed: cb.checked } : t
        );
        savePlannerTasks(updated);
        rerender();
      }
    });
  });

  container.querySelectorAll('[data-edit-task]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-edit-task');
      const found = getActivePlannerTasks().find((t) => t.id === id);
      if (!found) return;
      openTaskModal(found, async (edited) => {
        if (state.user) {
          try {
            const saved = await upsertPlannerTaskCloud(edited);
            state.cloudPlannerTasks = state.cloudPlannerTasks.map((t) => (t.id === id ? saved : t));
            showToast({ title: 'Task synced', type: 'success', duration: 2000 });
            rerender();
          } catch (err) {
            showToast({ title: 'Could not update task', message: err?.message || 'Try again.', type: 'error' });
          }
        } else {
          const updated = state.plannerTasks.map((t) => (t.id === id ? edited : t));
          savePlannerTasks(updated);
          showToast({ title: 'Task updated', type: 'success', duration: 2000 });
          rerender();
        }
      });
    });
  });

  container.querySelectorAll('[data-delete-task]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-delete-task');
      const found = getActivePlannerTasks().find((t) => t.id === id);
      if (!found) return;
      openModal({
        title: 'Delete study task?',
        bodyHtml: `<p class="text-secondary">Are you sure you want to delete <strong>${escapeHtml(found.title)}</strong>?</p>`,
        confirmText: 'Delete',
        confirmVariant: 'btn-danger',
        onConfirm: async () => {
          if (state.user) {
            try {
              await deletePlannerTaskCloud(id);
              state.cloudPlannerTasks = state.cloudPlannerTasks.filter((t) => t.id !== id);
              showToast({ title: 'Task deleted', type: 'info', duration: 2000 });
              rerender();
            } catch (err) {
              showToast({ title: 'Could not delete task', message: err?.message || 'Try again.', type: 'error' });
            }
          } else {
            savePlannerTasks(state.plannerTasks.filter((t) => t.id !== id));
            showToast({ title: 'Task deleted', type: 'info', duration: 2000 });
            rerender();
          }
        }
      });
    });
  });
}

