export default function Header({ tasks, onRequestNotification, notifPermission }) {
  const total = tasks.length
  const completed = tasks.filter((t) => t.completed).length
  const pending = total - completed

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const todayStr = new Date().toISOString().slice(0, 10)
  const dueTodayPending = tasks.filter(
    (t) => !t.completed && t.dueDate === todayStr
  ).length

  return (
    <header className="header">
      <div className="header-top">
        <div className="header-brand">
          <span className="header-icon">✓</span>
          <div>
            <h1 className="header-title">Daily Task Manager</h1>
            <p className="header-date">{today}</p>
          </div>
        </div>
        <div className="header-actions">
          {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
            <button className="btn btn-notif" onClick={onRequestNotification} title="Enable reminders">
              🔔 Enable Reminders
            </button>
          )}
          {notifPermission === 'granted' && (
            <span className="notif-badge">🔔 Reminders On</span>
          )}
          {notifPermission === 'unsupported' && (
            <span className="notif-badge notif-off">Notifications not supported</span>
          )}
        </div>
      </div>
      <div className="stats-row">
        <div className="stat-card stat-total">
          <span className="stat-number">{total}</span>
          <span className="stat-label">Total</span>
        </div>
        <div className="stat-card stat-pending">
          <span className="stat-number">{pending}</span>
          <span className="stat-label">Pending</span>
        </div>
        <div className="stat-card stat-completed">
          <span className="stat-number">{completed}</span>
          <span className="stat-label">Completed</span>
        </div>
        <div className="stat-card stat-today">
          <span className="stat-number">{dueTodayPending}</span>
          <span className="stat-label">Due Today</span>
        </div>
      </div>
    </header>
  )
}
