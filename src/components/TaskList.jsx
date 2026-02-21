import TaskItem from './TaskItem'

export default function TaskList({ tasks, onToggle, onEdit, onDelete, filter }) {
  if (tasks.length === 0) {
    const emptyMessages = {
      all: { icon: '📋', text: 'No tasks yet. Add your first task above!' },
      today: { icon: '☀️', text: 'No tasks due today.' },
      pending: { icon: '✅', text: 'All caught up! No pending tasks.' },
      completed: { icon: '🎉', text: 'No completed tasks yet.' },
      overdue: { icon: '🎯', text: 'No overdue tasks. Great job!' },
    }
    const msg = emptyMessages[filter] || emptyMessages.all
    return (
      <div className="empty-state">
        <span className="empty-icon">{msg.icon}</span>
        <p>{msg.text}</p>
      </div>
    )
  }

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          onToggle={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}
