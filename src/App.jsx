import { useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'todo-reminder-items'

function App() {
  const [title, setTitle] = useState('')
  const [remindAt, setRemindAt] = useState('')
  const [items, setItems] = useState(() => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    try {
      return JSON.parse(raw)
    } catch {
      return []
    }
  })
  const [askedPermission, setAskedPermission] = useState(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now()
      setItems((current) =>
        current.map((item) => {
          if (item.done || item.reminded || !item.remindAt) return item
          const remindTime = new Date(item.remindAt).getTime()
          if (Number.isNaN(remindTime) || remindTime > now) return item

          const message = `待办提醒：${item.title}`
          if (Notification.permission === 'granted') {
            new Notification('待办事项到点提醒', { body: message })
          } else {
            alert(message)
          }

          return { ...item, reminded: true }
        }),
      )
    }, 15000)

    return () => clearInterval(timer)
  }, [])

  const pendingCount = useMemo(
    () => items.filter((item) => !item.done).length,
    [items],
  )

  const handleCreate = (event) => {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle) return

    const newItem = {
      id: crypto.randomUUID(),
      title: cleanTitle,
      done: false,
      remindAt: remindAt || null,
      reminded: false,
      createdAt: new Date().toISOString(),
    }

    setItems((current) => [newItem, ...current])
    setTitle('')
    setRemindAt('')
  }

  const askNotificationPermission = async () => {
    if (!('Notification' in window) || askedPermission) return
    setAskedPermission(true)
    await Notification.requestPermission()
  }

  const toggleDone = (id) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item,
      ),
    )
  }

  const deleteItem = (id) => {
    setItems((current) => current.filter((item) => item.id !== id))
  }

  return (
    <main className="app">
      <header className="app-header">
        <h1>待办事项提醒工具</h1>
        <p>未完成：{pendingCount} 项</p>
      </header>

      <form className="todo-form" onSubmit={handleCreate}>
        <label>
          待办内容
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="例如：下午 3 点前提交周报"
            maxLength={100}
          />
        </label>

        <label>
          提醒时间
          <input
            type="datetime-local"
            value={remindAt}
            onChange={(event) => setRemindAt(event.target.value)}
            onFocus={askNotificationPermission}
          />
        </label>

        <button type="submit">添加待办</button>
      </form>

      <ul className="todo-list">
        {items.length === 0 ? (
          <li className="empty">还没有待办，先添加第一项吧。</li>
        ) : (
          items.map((item) => (
            <li key={item.id} className={item.done ? 'done' : ''}>
              <div className="todo-main">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => toggleDone(item.id)}
                />
                <div>
                  <p>{item.title}</p>
                  <small>
                    {item.remindAt
                      ? `提醒时间：${new Date(item.remindAt).toLocaleString()}`
                      : '无提醒时间'}
                  </small>
                </div>
              </div>
              <button type="button" onClick={() => deleteItem(item.id)}>
                删除
              </button>
            </li>
          ))
        )}
      </ul>
    </main>
  )
}

export default App
