import { useState, useMemo } from 'react'
import Header from './components/Header'
import TaskForm from './components/TaskForm'
import FilterBar from './components/FilterBar'
import TaskList from './components/TaskList'
import { useTasks } from './hooks/useTasks'
import { useReminders } from './hooks/useReminders'
import './App.css'

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 }

export default function App() {
  const { tasks, addTask, updateTask, deleteTask, toggleComplete, clearCompleted } = useTasks()
  const [editingTask, setEditingTask] = useState(null)
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('created')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  )

  const { requestPermission } = useReminders(tasks)

  async function handleRequestNotification() {
    const perm = await requestPermission()
    setNotifPermission(perm)
  }

  function handleEdit(task) {
    setEditingTask(task)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleUpdate(id, updates) {
    updateTask(id, updates)
    setEditingTask(null)
  }

  const todayStr = new Date().toISOString().slice(0, 10)
  const now = new Date()

  const filteredAndSorted = useMemo(() => {
    let result = [...tasks]

    // Search
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      )
    }

    // Category
    if (category !== 'all') {
      result = result.filter((t) => t.category === category)
    }

    // Status filter
    switch (filter) {
      case 'pending':
        result = result.filter((t) => !t.completed)
        break
      case 'completed':
        result = result.filter((t) => t.completed)
        break
      case 'today':
        result = result.filter((t) => t.dueDate === todayStr && !t.completed)
        break
      case 'overdue':
        result = result.filter((t) => {
          if (t.completed || !t.dueDate) return false
          const due = new Date(`${t.dueDate}T${t.dueTime || '23:59'}`)
          return due < now
        })
        break
      default:
        break
    }

    // Sort
    result.sort((a, b) => {
      switch (sort) {
        case 'due': {
          if (!a.dueDate && !b.dueDate) return 0
          if (!a.dueDate) return 1
          if (!b.dueDate) return -1
          const da = new Date(`${a.dueDate}T${a.dueTime || '00:00'}`)
          const db = new Date(`${b.dueDate}T${b.dueTime || '00:00'}`)
          return da - db
        }
        case 'priority':
          return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
        case 'alpha':
          return a.title.localeCompare(b.title)
        case 'created':
        default:
          return new Date(b.createdAt) - new Date(a.createdAt)
      }
    })

    return result
  }, [tasks, search, category, filter, sort, todayStr])

  const completedCount = tasks.filter((t) => t.completed).length

  return (
    <div className="app">
      <Header
        tasks={tasks}
        onRequestNotification={handleRequestNotification}
        notifPermission={notifPermission}
      />

      <main className="main">
        <TaskForm
          onAdd={addTask}
          onUpdate={handleUpdate}
          editingTask={editingTask}
          onCancelEdit={() => setEditingTask(null)}
        />

        <FilterBar
          filter={filter}
          onFilterChange={setFilter}
          sort={sort}
          onSortChange={setSort}
          search={search}
          onSearchChange={setSearch}
          category={category}
          onCategoryChange={setCategory}
          onClearCompleted={clearCompleted}
          completedCount={completedCount}
        />

        <div className="results-info">
          {filteredAndSorted.length} task{filteredAndSorted.length !== 1 ? 's' : ''}
          {search && ` matching "${search}"`}
        </div>

        <TaskList
          tasks={filteredAndSorted}
          onToggle={toggleComplete}
          onEdit={handleEdit}
          onDelete={deleteTask}
          filter={filter}
        />
      </main>
    </div>
  )
}
