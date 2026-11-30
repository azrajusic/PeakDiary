function RewardModal({ nagrada, onClose }) {
  if (!nagrada) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="reward-card" onClick={(e) => e.stopPropagation()}>
        <div className="reward-badge-top">OTKLJUČANA NAGRADA • PRILOG CILJU</div>
        <div className="reward-icon">{nagrada.ikona}</div>
        <h2>{nagrada.naslov}</h2>
        <p className="reward-goal-text">Ostvaren cilj: <strong>{nagrada.ciljNaziv}</strong></p>
        <p className="reward-desc">{nagrada.opis}</p>

        <div className="reward-attachment-box">
          <span>📎 Prilog:</span>
          <strong>{nagrada.prilogNaziv}</strong>
          <small>Otključano {nagrada.datumOtkljucavanja}</small>
        </div>

        <button type="button" className="btn-submit" onClick={onClose}>
          Super, nastavi dalje!
        </button>
      </div>
    </div>
  );
}

export default RewardModal;