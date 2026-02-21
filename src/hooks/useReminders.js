import { useEffect, useRef, useCallback } from 'react'

export function useReminders(tasks) {
  const notifiedRef = useRef(new Set())
  const permissionRef = useRef(null)

  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) return 'unsupported'
    if (Notification.permission === 'granted') {
      permissionRef.current = 'granted'
      return 'granted'
    }
    if (Notification.permission !== 'denied') {
      const perm = await Notification.requestPermission()
      permissionRef.current = perm
      return perm
    }
    permissionRef.current = 'denied'
    return 'denied'
  }, [])

  const sendNotification = useCallback((task) => {
    if (Notification.permission !== 'granted') return
    const n = new Notification(`Reminder: ${task.title}`, {
      body: task.description || `Task due now!`,
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      tag: task.id,
    })
    n.onclick = () => {
      window.focus()
      n.close()
    }
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date()

      tasks.forEach((task) => {
        if (task.completed || !task.reminderSet || !task.dueDate || !task.dueTime) return
        if (notifiedRef.current.has(task.id)) return

        const dueDateTime = new Date(`${task.dueDate}T${task.dueTime}`)
        const diffMs = dueDateTime - now

        // Notify when within 1 minute of due time (and not yet past by more than 1 min)
        if (diffMs >= -60000 && diffMs <= 60000) {
          notifiedRef.current.add(task.id)
          sendNotification(task)
        }
      })
    }, 30000) // check every 30 seconds

    return () => clearInterval(interval)
  }, [tasks, sendNotification])

  return { requestPermission }
}
