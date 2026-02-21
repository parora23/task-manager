# Daily Task Manager — Full Documentation

A React web application for managing daily tasks with browser-based reminders, priority levels, categories, and live filtering. Built with **React 18** and **Vite**.

---

## Table of Contents

1. [Quick Start](#1-quick-start)
2. [Project Structure](#2-project-structure)
3. [Architecture Overview](#3-architecture-overview)
4. [Data Model — The Task Object](#4-data-model--the-task-object)
5. [Entry Points](#5-entry-points)
   - [index.html](#indexhtml)
   - [src/main.jsx](#srcmainjsx)
6. [Custom Hooks](#6-custom-hooks)
   - [useTasks.js](#usertasksjs)
   - [useReminders.js](#useremindersjs)
7. [Components](#7-components)
   - [App.jsx — Root Component](#appjsx--root-component)
   - [Header.jsx](#headerjsx)
   - [TaskForm.jsx](#taskformjsx)
   - [FilterBar.jsx](#filterbarkjsx)
   - [TaskList.jsx](#tasklistjsx)
   - [TaskItem.jsx](#taskitemjsx)
8. [Styling System](#8-styling-system)
   - [index.css — CSS Variables & Reset](#indexcss--css-variables--reset)
   - [App.css — Component Styles](#appcss--component-styles)
9. [Feature Walkthroughs](#9-feature-walkthroughs)
   - [Adding a Task](#adding-a-task)
   - [Editing a Task](#editing-a-task)
   - [Completing and Clearing Tasks](#completing-and-clearing-tasks)
   - [Reminders](#reminders)
   - [Filtering and Sorting](#filtering-and-sorting)
   - [Persistence](#persistence)
10. [Configuration Reference](#10-configuration-reference)
11. [Build & Deployment](#11-build--deployment)

---

## 1. Quick Start

Prerequisites: **Node.js 18+** and **npm**.

```bash
cd task-manager
npm install      # installs React, Vite, and plugins
npm run dev      # starts dev server at http://localhost:5173
```

Other available scripts:

| Script | What it does |
|---|---|
| `npm run dev` | Start Vite dev server with hot reload |
| `npm run build` | Compile and bundle for production into `dist/` |
| `npm run preview` | Serve the production build locally for testing |

---

## 2. Project Structure

```
task-manager/
│
├── index.html                  # HTML shell — single div#root mount point
├── vite.config.js              # Vite configuration (React plugin)
├── package.json                # Dependencies and npm scripts
│
├── public/
│   └── favicon.svg             # SVG checkmark icon used in browser tab + notifications
│
└── src/
    ├── main.jsx                # React app bootstrap — mounts <App /> into #root
    ├── index.css               # Global reset and CSS custom properties (design tokens)
    ├── App.jsx                 # Root component — owns all state and data flow
    ├── App.css                 # All component and layout styles
    │
    ├── hooks/
    │   ├── useTasks.js         # CRUD operations + localStorage persistence
    │   └── useReminders.js     # Browser Notifications API + polling interval
    │
    └── components/
        ├── Header.jsx          # App title, current date, stats bar, notification button
        ├── TaskForm.jsx        # Add / edit task form with validation
        ├── FilterBar.jsx       # Search input, status pills, category & sort dropdowns
        ├── TaskList.jsx        # Renders the list or an empty-state message
        └── TaskItem.jsx        # Individual task card with actions
```

---

## 3. Architecture Overview

The app follows a **unidirectional data flow** pattern — all task state lives in the root `App` component and flows down through props.

```
App.jsx  ← owns tasks[], filter, sort, search, category, editingTask
  │
  ├── useTasks()        ← reads/writes localStorage, exposes CRUD functions
  ├── useReminders()    ← polls tasks every 30 s, fires browser notifications
  │
  ├── <Header />        ← receives tasks[] to compute stats (read-only)
  ├── <TaskForm />      ← receives onAdd / onUpdate callbacks + editingTask
  ├── <FilterBar />     ← receives all filter state + setters as props
  └── <TaskList />      ← receives the already-filtered-and-sorted tasks[]
        └── <TaskItem /> (one per task) ← receives onToggle, onEdit, onDelete
```

**Key design decisions:**

- **No external state library.** React's `useState` and `useMemo` are sufficient for this scope. Adding Redux or Zustand would be over-engineering.
- **No backend.** All data is stored in `localStorage` under the key `daily-task-manager-tasks`. This means data persists across browser sessions on the same machine, with zero server setup.
- **Filtering and sorting happen in `App.jsx`** inside a `useMemo` block, so derived data is never stored — it is always recomputed from the source of truth.
- **Hooks encapsulate side effects.** `useTasks` owns the `localStorage` sync; `useReminders` owns the `setInterval` polling. Neither leaks into component bodies.

---

## 4. Data Model — The Task Object

Every task stored in `localStorage` and held in the `tasks` array has this shape:

```js
{
  id:          string,   // unique — base-36 timestamp + random suffix
  title:       string,   // required, whitespace-trimmed
  description: string,   // optional, defaults to ''
  dueDate:     string | null,  // ISO date "YYYY-MM-DD", or null if not set
  dueTime:     string | null,  // 24-hour time "HH:MM", or null if not set
  priority:    'low' | 'medium' | 'high',   // defaults to 'medium'
  category:    'general' | 'work' | 'personal' | 'health' | 'shopping' | 'learning',
  completed:   boolean,         // false when created
  completedAt: string | null,   // ISO datetime set when task is completed, else null
  createdAt:   string,          // ISO datetime of creation
  reminderSet: boolean,         // true if the user wants a browser notification
}
```

---

## 5. Entry Points

### `index.html`

The HTML shell. Contains only a single `<div id="root">` which React mounts into. The Vite dev server serves this file and injects a `<script type="module">` pointing to `src/main.jsx`.

```html
<div id="root"></div>
<script type="module" src="/src/main.jsx"></script>
```

### `src/main.jsx`

Bootstraps React. Uses `createRoot` (React 18's concurrent mode API) to render `<App />` inside `<StrictMode>`. `StrictMode` runs certain lifecycle checks twice in development to surface potential bugs early — it has no effect on the production build.

```jsx
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
```

---

## 6. Custom Hooks

### `useTasks.js`

**Location:** [src/hooks/useTasks.js](src/hooks/useTasks.js)

Manages all task state and provides CRUD operations. Uses `localStorage` for persistence.

#### State initialisation

```js
const [tasks, setTasks] = useState(() => {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored ? JSON.parse(stored) : []
})
```

The initialiser function (lazy init) runs only once. It reads any previously saved tasks from `localStorage`. If the data is malformed or absent, it defaults to an empty array.

#### Sync to localStorage

```js
useEffect(() => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
}, [tasks])
```

Every time `tasks` changes, the entire array is serialised and written to `localStorage`. This keeps the stored copy always in sync.

#### `generateId()`

```js
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2)
}
```

Produces a short, collision-resistant unique string by combining the current millisecond timestamp (base-36) with a random suffix. No external library needed.

#### Exported functions

| Function | Behaviour |
|---|---|
| `addTask(taskData)` | Builds a full task object with a new `id` and `createdAt`, prepends it to the array |
| `updateTask(id, updates)` | Shallow-merges `updates` onto the matching task |
| `deleteTask(id)` | Filters the task out of the array permanently |
| `toggleComplete(id)` | Flips `completed`; sets `completedAt` to now when completing, clears it when un-completing |
| `clearCompleted()` | Removes all tasks where `completed === true` |

All mutation functions are wrapped in `useCallback` so their references stay stable across renders, preventing unnecessary re-renders in child components that receive them as props.

---

### `useReminders.js`

**Location:** [src/hooks/useReminders.js](src/hooks/useReminders.js)

Handles browser notification permission and a polling loop that fires notifications at task due times.

#### `notifiedRef`

```js
const notifiedRef = useRef(new Set())
```

A `Set` held in a ref (not state). It tracks which task IDs have already triggered a notification this session, ensuring each task notifies at most once even as the polling interval keeps running.

#### `requestPermission()`

```js
const requestPermission = useCallback(async () => {
  if (!('Notification' in window)) return 'unsupported'
  if (Notification.permission === 'granted') { ... return 'granted' }
  if (Notification.permission !== 'denied') {
    const perm = await Notification.requestPermission()
    ...
  }
  return 'denied'
}, [])
```

Checks three cases in order:
1. Browser does not support the Notifications API → returns `'unsupported'`
2. Permission already granted → returns `'granted'` immediately
3. Permission not yet asked → calls the browser prompt and awaits the user's choice

#### The polling interval

```js
useEffect(() => {
  const interval = setInterval(() => {
    const now = new Date()
    tasks.forEach((task) => {
      if (task.completed || !task.reminderSet || !task.dueDate || !task.dueTime) return
      if (notifiedRef.current.has(task.id)) return

      const dueDateTime = new Date(`${task.dueDate}T${task.dueTime}`)
      const diffMs = dueDateTime - now

      if (diffMs >= -60000 && diffMs <= 60000) {   // within ±1 minute of due time
        notifiedRef.current.add(task.id)
        sendNotification(task)
      }
    })
  }, 30000) // every 30 seconds

  return () => clearInterval(interval)   // cleanup on unmount or tasks change
}, [tasks, sendNotification])
```

- Runs every **30 seconds**.
- Skips tasks that are completed, have no reminder set, or have no due time.
- Fires when the current time is within a **±1 minute window** around the due time. This means the notification can fire up to 30 seconds early (interval timing) and up to 60 seconds late.
- The `clearInterval` in the cleanup function prevents memory leaks and ensures the interval restarts with fresh `tasks` whenever the task list changes.

#### `sendNotification(task)`

Creates a native browser `Notification` with the task title as heading and its description as the body. Using `tag: task.id` ensures that if a second notification fires for the same task (theoretically shouldn't happen due to `notifiedRef`), the browser replaces the old one rather than stacking duplicates. Clicking the notification focuses the browser window.

---

## 7. Components

### `App.jsx` — Root Component

**Location:** [src/App.jsx](src/App.jsx)

The root component. Owns all UI state and orchestrates data flow.

#### State

| State variable | Type | Purpose |
|---|---|---|
| `editingTask` | `Task \| null` | The task currently being edited in the form, or `null` |
| `filter` | `string` | Active status filter: `'all'`, `'today'`, `'pending'`, `'completed'`, `'overdue'` |
| `sort` | `string` | Active sort mode: `'created'`, `'due'`, `'priority'`, `'alpha'` |
| `search` | `string` | Current search query string |
| `category` | `string` | Active category filter, or `'all'` |
| `notifPermission` | `string` | Mirrors `Notification.permission` for conditional rendering |

#### `filteredAndSorted` — the derived task list

```js
const filteredAndSorted = useMemo(() => {
  let result = [...tasks]
  // 1. Apply search query
  // 2. Apply category filter
  // 3. Apply status filter (all / today / pending / completed / overdue)
  // 4. Sort
  return result
}, [tasks, search, category, filter, sort, todayStr])
```

This `useMemo` block recomputes only when one of its six dependencies changes. The pipeline runs in order: search → category → status → sort. The result is passed directly to `<TaskList />`.

**Sorting logic:**
- `'due'` — ascending by due date/time; tasks with no due date sink to the bottom
- `'priority'` — high (0) → medium (1) → low (2), using `PRIORITY_ORDER` lookup
- `'alpha'` — `localeCompare` for locale-aware alphabetical order
- `'created'` (default) — newest first (`b.createdAt - a.createdAt`)

#### `handleEdit(task)`

Sets `editingTask` to the clicked task and scrolls the page back to the top so the form is visible.

#### `handleUpdate(id, updates)`

Calls `updateTask` from `useTasks` then clears `editingTask`, which switches the form back to "add" mode.

---

### `Header.jsx`

**Location:** [src/components/Header.jsx](src/components/Header.jsx)

A purely presentational component. Receives `tasks[]` and computes stats inline — no state of its own.

#### Stats computed on every render

| Stat | Computation |
|---|---|
| Total | `tasks.length` |
| Pending | `total - completed` |
| Completed | `tasks.filter(t => t.completed).length` |
| Due Today | tasks where `dueDate === today's ISO date string` AND not completed |

#### Notification button logic

Three mutually exclusive states are rendered based on `notifPermission`:

| Value | UI shown |
|---|---|
| `'default'` (not yet asked) | "Enable Reminders" button |
| `'granted'` | "Reminders On" badge |
| `'unsupported'` | "Notifications not supported" badge |
| `'denied'` | Nothing (button hidden — browser already blocked it) |

---

### `TaskForm.jsx`

**Location:** [src/components/TaskForm.jsx](src/components/TaskForm.jsx)

Handles both **creating** and **editing** tasks. It is a controlled form — all input values are stored in local `form` state.

#### Dual-mode switching via `useEffect`

```js
useEffect(() => {
  if (editingTask) {
    setForm({ ...editingTask fields... })
  } else {
    setForm(empty)
  }
  setError('')
}, [editingTask])
```

When `App.jsx` sets `editingTask` to a task object, this effect populates the form fields. When `editingTask` is cleared (set to `null`), the form resets to blank defaults. This makes the same form component serve both modes without any duplication.

#### `handleChange(e)`

A single generic change handler for all inputs:

```js
function handleChange(e) {
  const { name, value, type, checked } = e.target
  setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
}
```

It uses the input's `name` attribute as the state key, and differentiates checkboxes by checking `type === 'checkbox'`.

#### `handleSubmit(e)`

1. Prevents default form submission
2. Validates that `title` is not blank; shows an inline error if it is
3. Calls either `onUpdate(id, form)` or `onAdd(form)` depending on mode
4. Resets the form to blank

#### Date picker constraint

```jsx
<input type="date" name="dueDate" min={todayStr} ... />
```

The `min` attribute prevents users from selecting a past date in the date picker.

#### Form fields

| Field | Type | Required | Default |
|---|---|---|---|
| Title | text input | Yes | — |
| Priority | select | No | `'medium'` |
| Category | select | No | `'general'` |
| Description | textarea | No | `''` |
| Due Date | date picker | No | — |
| Due Time | time picker | No | — |
| Set Reminder | checkbox | No | `false` |

---

### `FilterBar.jsx`

**Location:** [src/components/FilterBar.jsx](src/components/FilterBar.jsx)

A fully controlled, stateless component. Every value comes in via props; every change goes back up via callback props.

#### Status pills

```js
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'today', label: "Today's" },
  { key: 'pending', label: 'Pending' },
  { key: 'completed', label: 'Completed' },
  { key: 'overdue', label: 'Overdue' },
]
```

Rendered as `<button>` elements. The active pill gets the `pill-active` CSS class based on `filter === f.key`.

#### Sort options

| Key | Behaviour |
|---|---|
| `'created'` | Newest first (default) |
| `'due'` | Soonest due date first |
| `'priority'` | High → Medium → Low |
| `'alpha'` | A to Z by title |

#### "Clear Completed" button

Only rendered when `completedCount > 0`. Displays the count inline so users know how many tasks will be removed.

---

### `TaskList.jsx`

**Location:** [src/components/TaskList.jsx](src/components/TaskList.jsx)

A thin wrapper that either renders an empty-state message or maps `tasks` to `<TaskItem>` components.

#### Empty states

Each filter has its own contextual empty-state message:

| Filter | Icon | Message |
|---|---|---|
| `all` | 📋 | No tasks yet. Add your first task above! |
| `today` | ☀️ | No tasks due today. |
| `pending` | ✅ | All caught up! No pending tasks. |
| `completed` | 🎉 | No completed tasks yet. |
| `overdue` | 🎯 | No overdue tasks. Great job! |

#### Key prop

```jsx
<TaskItem key={task.id} ... />
```

Using `task.id` (a stable unique string) as the React key ensures React correctly identifies each item across re-renders. It prevents incorrect DOM reuse when the list order changes after sorting.

---

### `TaskItem.jsx`

**Location:** [src/components/TaskItem.jsx](src/components/TaskItem.jsx)

Renders one task card. Contains three pure helper functions and two lookup maps.

#### Lookup maps

```js
const PRIORITY_COLOR = { high: '#ef4444', medium: '#f59e0b', low: '#10b981' }
const CATEGORY_EMOJI = { general: '📌', work: '💼', personal: '👤', ... }
```

These map data values to visual representations without any logic in JSX.

#### Helper functions

**`formatDate(dateStr, timeStr)`**
Produces a human-readable date string. If `timeStr` is present, it includes hours and minutes in 12-hour format. If not, it shows only the month and day.

**`isOverdue(task)`**
Returns `true` if the task is not completed and its due datetime is strictly before `now`. Falls back to `23:59` if only a date (no time) is set, treating the whole day as the deadline.

**`isDueToday(task)`**
Compares `task.dueDate` to today's ISO date string (`YYYY-MM-DD`).

#### Visual states

| Condition | Applied class / visual |
|---|---|
| `task.completed` | `task-completed` (reduced opacity) + `task-title-done` (strikethrough) |
| `isOverdue(task)` | `task-overdue` (red border tint) + `badge-overdue` pill + red date text |
| `isDueToday(task)` | `badge-today` pill (indigo) |
| `task.reminderSet` | 🔔 icon next to title |
| `task.priority` | Coloured dot via inline `style={{ background: PRIORITY_COLOR[...] }}` |

#### Actions visibility

Edit and delete buttons are hidden by default and revealed on hover via CSS:

```css
.task-actions { opacity: 0; }
.task-item:hover .task-actions { opacity: 1; }
```

On mobile (`max-width: 600px`) they are always visible since hover is unavailable.

**Edit** is hidden for completed tasks (no `!task.completed` guard needed to edit, but it is intentionally blocked — completed tasks should be deleted or unchecked first).

---

## 8. Styling System

The app uses **plain CSS** — no CSS-in-JS library, no Tailwind, no component library. All styles are in two files.

### `index.css` — CSS Variables & Reset

**Location:** [src/index.css](src/index.css)

Defines the design tokens used throughout `App.css` as CSS custom properties on `:root`:

```css
:root {
  --bg: #0f172a;            /* page background */
  --surface: #1e293b;       /* card / panel background */
  --surface2: #263244;      /* hover / secondary surface */
  --border: #334155;        /* border colour */
  --text: #f1f5f9;          /* primary text */
  --text-muted: #94a3b8;    /* secondary text */
  --text-dim: #64748b;      /* tertiary / disabled text */
  --primary: #6366f1;       /* indigo — brand colour */
  --primary-hover: #4f46e5;
  --primary-light: rgba(99, 102, 241, 0.15);
  --success: #10b981;       /* green — completed */
  --danger: #ef4444;        /* red — overdue / delete */
  --warning: #f59e0b;       /* amber — pending / medium priority */
  /* ... */
}
```

Changing any token here instantly updates every component that references it. This is how the dark theme is applied globally without any runtime JS.

### `App.css` — Component Styles

**Location:** [src/App.css](src/App.css)

Organised into sections (marked by `/* ─── Section ─── */` comments):

| Section | What it styles |
|---|---|
| Layout | `.app`, `.main` — flex column, max-width centering |
| Header | `.header`, `.header-top`, `.stats-row`, `.stat-card` |
| Buttons | `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-notif`, `.btn-danger-ghost` |
| Inputs | `.input`, `.textarea`, `.select-sm` |
| Task Form | `.form-card`, `.task-form`, `.form-row`, `.form-group` |
| Filter Bar | `.filter-bar`, `.filter-pills`, `.pill`, `.pill-active` |
| Task List | `.task-list` |
| Task Item | `.task-item`, `.check-btn`, `.task-body`, `.task-actions`, badges |
| Empty State | `.empty-state` |
| Responsive | `@media (max-width: 600px)` overrides |
| Scrollbar | Custom thin scrollbar via `::-webkit-scrollbar` |

#### Button system

All buttons share the base `.btn` class and extend it:

```
.btn              → base (flex, padding, radius, transition)
  .btn-primary    → indigo fill
  .btn-ghost      → transparent with border
  .btn-notif      → amber tint (for "Enable Reminders")
  .btn-danger-ghost → red outline (for "Clear Completed")
```

#### Responsive breakpoints

At `max-width: 600px`:
- Stats bar switches from 4 columns to 2 columns
- Form rows stack vertically
- Filter row stacks vertically
- Task action buttons are always visible (no hover needed)

---

## 9. Feature Walkthroughs

### Adding a Task

1. Type a title into the **Task Title** input (the only required field)
2. Optionally select a **Priority** (Low / Medium / High) and **Category**
3. Optionally add a **Description**
4. Optionally pick a **Due Date** and **Due Time**
5. Check **Set Reminder** if you want a browser notification at the due time
6. Click **Add Task**

The task is prepended to the top of the list and immediately saved to `localStorage`.

### Editing a Task

1. Hover over a pending task — the ✏️ button appears on the right
2. Click ✏️ — the page scrolls to the top and the form pre-fills with the task's data
3. Make changes and click **Update Task**
4. Click **Cancel** to discard changes and return to "add" mode

> Completed tasks cannot be edited. Un-complete them first by clicking the green checkmark.

### Completing and Clearing Tasks

- Click the **circle checkbox** on the left of any task to mark it done. The circle turns solid green with a checkmark, the title gets a strikethrough, and `completedAt` is recorded.
- Click the green checkmark again to un-complete a task and return it to pending.
- Use **Clear Completed (N)** in the filter bar to permanently delete all completed tasks at once.

### Reminders

1. Click **Enable Reminders** in the header. The browser shows a permission prompt.
2. Allow notifications.
3. When adding or editing a task, pick a **Due Date**, **Due Time**, and check **Set Reminder**.
4. When the due time is within ±1 minute, a native browser notification fires — even if you have switched to another tab.

> **Note:** Notifications only work while the browser tab is open. If you close the browser, no background notifications are sent — this is a browser limitation for web apps without a service worker.

### Filtering and Sorting

Filters and sorts can be combined freely. The pipeline always runs: **search → category → status filter → sort**.

| Filter | Shows |
|---|---|
| All | Every task |
| Today's | Pending tasks with `dueDate === today` |
| Pending | All uncompleted tasks |
| Completed | All completed tasks |
| Overdue | Uncompleted tasks whose due datetime has passed |

| Sort | Order |
|---|---|
| Date Created | Newest first |
| Due Date | Soonest first; no-date tasks last |
| Priority | High → Medium → Low |
| A → Z | Alphabetical by title |

### Persistence

All tasks are stored as JSON in `localStorage` under the key `daily-task-manager-tasks`. They survive:
- Page refreshes
- Browser restarts
- System reboots

They do **not** sync across devices or browsers. Clearing browser site data will erase all tasks.

---

## 10. Configuration Reference

### Adding a new category

Open [src/components/TaskForm.jsx](src/components/TaskForm.jsx), line 3:

```js
const CATEGORIES = ['general', 'work', 'personal', 'health', 'shopping', 'learning']
```

Add your new category string to the array. Then open [src/components/FilterBar.jsx](src/components/FilterBar.jsx), line 16, and add it to that array too. Finally, add an emoji mapping in [src/components/TaskItem.jsx](src/components/TaskItem.jsx), line 7:

```js
const CATEGORY_EMOJI = { ..., myCategory: '🎸' }
```

### Changing the reminder check interval

Open [src/hooks/useReminders.js](src/hooks/useReminders.js), line 53:

```js
}, 30000) // every 30 seconds
```

Change `30000` to any millisecond value. Lower values make reminders more precise but use slightly more CPU.

### Changing the notification window

On the same file, line 48:

```js
if (diffMs >= -60000 && diffMs <= 60000) {
```

This is the ±1 minute window. Adjust these values (in milliseconds) to change how early/late notifications fire.

### Changing the localStorage key

Open [src/hooks/useTasks.js](src/hooks/useTasks.js), line 3:

```js
const STORAGE_KEY = 'daily-task-manager-tasks'
```

Change the string to use a different storage slot. **Warning:** existing tasks stored under the old key will not be migrated automatically.

### Theming

All colours are CSS variables in [src/index.css](src/index.css). Change any `--variable` value to retheme the entire app instantly. To switch to a light theme, swap the background/surface/text values:

```css
:root {
  --bg: #f8fafc;
  --surface: #ffffff;
  --text: #0f172a;
  /* etc. */
}
```

---

## 11. Build & Deployment

### Production build

```bash
npm run build
```

Vite bundles and minifies the output into `dist/`. The `dist/` folder can be deployed as a static site to any host that serves HTML files.

### Deploying to common platforms

**Netlify / Vercel:**
```
Build command:   npm run build
Publish directory: dist
```

**GitHub Pages** (using `gh-pages` package):
```bash
npm install -D gh-pages
# Add to package.json scripts:
"deploy": "gh-pages -d dist"
npm run build && npm run deploy
```

**Serve locally:**
```bash
npm run preview   # serves the dist/ build on http://localhost:4173
```

---

*Documentation written for Daily Task Manager v1.0.0*
