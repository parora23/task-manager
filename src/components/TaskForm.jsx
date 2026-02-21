import { useState, useEffect } from 'react'

const CATEGORIES = ['general', 'work', 'personal', 'health', 'shopping', 'learning']
const PRIORITIES = ['low', 'medium', 'high']

const empty = {
  title: '',
  description: '',
  dueDate: '',
  dueTime: '',
  priority: 'medium',
  category: 'general',
  reminderSet: false,
}

export default function TaskForm({ onAdd, onUpdate, editingTask, onCancelEdit }) {
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')

  useEffect(() => {
    if (editingTask) {
      setForm({
        title: editingTask.title || '',
        description: editingTask.description || '',
        dueDate: editingTask.dueDate || '',
        dueTime: editingTask.dueTime || '',
        priority: editingTask.priority || 'medium',
        category: editingTask.category || 'general',
        reminderSet: editingTask.reminderSet || false,
      })
    } else {
      setForm(empty)
    }
    setError('')
  }, [editingTask])

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!form.title.trim()) {
      setError('Task title is required.')
      return
    }
    if (editingTask) {
      onUpdate(editingTask.id, form)
    } else {
      onAdd(form)
    }
    setForm(empty)
    setError('')
  }

  const todayStr = new Date().toISOString().slice(0, 10)

  return (
    <div className="form-card">
      <h2 className="form-heading">{editingTask ? '✏️ Edit Task' : '+ Add New Task'}</h2>
      <form onSubmit={handleSubmit} className="task-form">
        <div className="form-row">
          <div className="form-group form-group-grow">
            <label>Task Title *</label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="What needs to be done?"
              className="input"
              autoFocus
            />
            {error && <span className="form-error">{error}</span>}
          </div>
          <div className="form-group">
            <label>Priority</label>
            <select name="priority" value={form.priority} onChange={handleChange} className="input">
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Category</label>
            <select name="category" value={form.category} onChange={handleChange} className="input">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>Description (optional)</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Add details..."
            className="input textarea"
            rows={2}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Due Date</label>
            <input
              type="date"
              name="dueDate"
              value={form.dueDate}
              min={todayStr}
              onChange={handleChange}
              className="input"
            />
          </div>
          <div className="form-group">
            <label>Due Time</label>
            <input
              type="time"
              name="dueTime"
              value={form.dueTime}
              onChange={handleChange}
              className="input"
            />
          </div>
          <div className="form-group form-group-center">
            <label className="checkbox-label">
              <input
                type="checkbox"
                name="reminderSet"
                checked={form.reminderSet}
                onChange={handleChange}
              />
              <span>Set Reminder</span>
            </label>
          </div>
        </div>

        <div className="form-actions">
          {editingTask && (
            <button type="button" className="btn btn-ghost" onClick={onCancelEdit}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn-primary">
            {editingTask ? 'Update Task' : 'Add Task'}
          </button>
        </div>
      </form>
    </div>
  )
}
