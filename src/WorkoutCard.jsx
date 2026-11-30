function WorkoutCard({ trening, onToggle, onDelete }) {
  const opisAktivnosti =
    trening.kategorija === 'Kardio'
      ? `Sprava: ${trening.sprava || 'Nije navedeno'} • ${trening.trajanje || '20 min'}`
      : trening.kategorija === 'Snaga'
      ? `${trening.vjezba || trening.naziv} • ${trening.ponavljanja || '3x10'} • ${
          trening.kilaza ? `${trening.kilaza} kg` : 'bez dodatne kilaže'
        }`
      : trening.detalji || 'Aktivnost';

  return (
    <div className={`workout-card ${trening.uradjeno ? 'done' : ''}`}>
      <div className="workout-info" onClick={() => onToggle(trening.id)}>
        <div className="workout-header">
          <span className="badge">{trening.kategorija}</span>
          <span className="date">{trening.datum}</span>
        </div>
        <h3 className="workout-title">{trening.naziv}</h3>
        <p className="workout-details">{opisAktivnosti}</p>
      </div>

      <div className="workout-actions">
        <button
          type="button"
          className={`btn-check ${trening.uradjeno ? 'active' : ''}`}
          onClick={() => onToggle(trening.id)}
          title={trening.uradjeno ? 'Vrati u aktivne' : 'Označi kao odrađeno'}
        >
          {trening.uradjeno ? '✓' : '○'}
        </button>
        <button
          type="button"
          className="btn-delete"
          onClick={() => onDelete(trening.id)}
          title="Obriši"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

export default WorkoutCard;