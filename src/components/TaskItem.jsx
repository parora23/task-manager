const PRIORITY_COLOR = {
  high: '#ef4444',
  medium: '#f59e0b',
  low: '#10b981',
}

const CATEGORY_EMOJI = {
  general: '📌',
  work: '💼',
  personal: '👤',
  health: '❤️',
  shopping: '🛒',
  learning: '📚',
}

function formatDate(dateStr, timeStr) {
  if (!dateStr) return null
  const date = new Date(`${dateStr}T${timeStr || '00:00'}`)
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: timeStr ? 'numeric' : undefined,
    minute: timeStr ? '2-digit' : undefined,
    hour12: true,
  })
}

function isOverdue(task) {
  if (!task.dueDate || task.completed) return false
  const now = new Date()
  const due = new Date(`${task.dueDate}T${task.dueTime || '23:59'}`)
  return due < now
}

function isDueToday(task) {
  if (!task.dueDate) return false
  return task.dueDate === new Date().toISOString().slice(0, 10)
}

export default function TaskItem({ task, onToggle, onEdit, onDelete }) {
  const overdue = isOverdue(task)
  const dueToday = isDueToday(task)

  return (
    <div
      className={`task-item
        ${task.completed ? 'task-completed' : ''}
        ${overdue ? 'task-overdue' : ''}
      `}
    >
      <div className="task-left">
        <button
          className={`check-btn ${task.completed ? 'check-btn-done' : ''}`}
          onClick={() => onToggle(task.id)}
          title={task.completed ? 'Mark as pending' : 'Mark as done'}
          aria-label="Toggle complete"
        >
          {task.completed ? '✓' : ''}
        </button>
      </div>

      <div className="task-body">
        <div className="task-title-row">
          <span className="task-category-icon" title={task.category}>
            {CATEGORY_EMOJI[task.category] || '📌'}
          </span>
          <span className={`task-title ${task.completed ? 'task-title-done' : ''}`}>
            {task.title}
          </span>
          <span
            className="priority-dot"
            style={{ background: PRIORITY_COLOR[task.priority] }}
            title={`${task.priority} priority`}
          />
          {task.reminderSet && !task.completed && (
            <span className="reminder-icon" title="Reminder set">🔔</span>
          )}
          {overdue && <span className="badge badge-overdue">Overdue</span>}
          {dueToday && !task.completed && !overdue && (
            <span className="badge badge-today">Today</span>
          )}
        </div>

        {task.description && (
          <p className={`task-desc ${task.completed ? 'task-desc-done' : ''}`}>
            {task.description}
          </p>
        )}

        <div className="task-meta">
          {task.dueDate && (
            <span className={`meta-item ${overdue ? 'meta-overdue' : ''}`}>
              📅 {formatDate(task.dueDate, task.dueTime)}
            </span>
          )}
          <span className="meta-item meta-cat">
            {task.category}
          </span>
          {task.completedAt && (
            <span className="meta-item meta-done">
              ✓ Done {new Date(task.completedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
            </span>
          )}
        </div>
      </div>

      <div className="task-actions">
        {!task.completed && (
          <button
            className="action-btn action-edit"
            onClick={() => onEdit(task)}
            title="Edit task"
          >
            ✏️
          </button>
        )}
        <button
          className="action-btn action-delete"
          onClick={() => onDelete(task.id)}
          title="Delete task"
        >
          🗑️
        </button>
      </div>
    </div>
  )
}
