const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'today', label: "Today's" },
  { key: 'pending', label: 'Pending' },
  { key: 'completed', label: 'Completed' },
  { key: 'overdue', label: 'Overdue' },
]

const SORTS = [
  { key: 'created', label: 'Date Created' },
  { key: 'due', label: 'Due Date' },
  { key: 'priority', label: 'Priority' },
  { key: 'alpha', label: 'A → Z' },
]

const CATEGORIES = ['all', 'general', 'work', 'personal', 'health', 'shopping', 'learning']

export default function FilterBar({
  filter,
  onFilterChange,
  sort,
  onSortChange,
  search,
  onSearchChange,
  category,
  onCategoryChange,
  onClearCompleted,
  completedCount,
}) {
  return (
    <div className="filter-bar">
      <div className="filter-search">
        <span className="search-icon">🔍</span>
        <input
          className="input search-input"
          placeholder="Search tasks..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="filter-row">
        <div className="filter-group">
          <span className="filter-label">Status:</span>
          <div className="filter-pills">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                className={`pill ${filter === f.key ? 'pill-active' : ''}`}
                onClick={() => onFilterChange(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-label">Category:</span>
          <select
            className="input select-sm"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? 'All Categories' : c.charAt(0).toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <span className="filter-label">Sort:</span>
          <select
            className="input select-sm"
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
          >
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {completedCount > 0 && (
          <button className="btn btn-danger-ghost" onClick={onClearCompleted}>
            Clear Completed ({completedCount})
          </button>
        )}
      </div>
    </div>
  )
}
