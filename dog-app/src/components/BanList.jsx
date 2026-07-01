export default function BanList({ banList, onToggleBan }) {
  return (
    <aside className="ban-list-panel">
      <h3>Breed List</h3>
      {banList.length === 0 ? (
        <p className="ban-list-empty">Click a breed to add it here.</p>
      ) : (
        <ul className="ban-list-items">
          {banList.map((item) => (
            <li key={`${item.key}-${item.value}`}>
              <button type="button" className="ban-list-item" onClick={() => onToggleBan(item)}>
                <span>{item.value}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}
