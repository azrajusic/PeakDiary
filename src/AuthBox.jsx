function AuthBox({ korisnik, onLogin, onLogout }) {
  if (korisnik) {
    return (
      <div className="auth-bar">
        <div className="auth-user-info">
          <span className="auth-dot">●</span>
          <span className="auth-email" title={korisnik}>
            {korisnik}
          </span>
        </div>
        <button type="button" className="btn-logout" onClick={onLogout}>
          Odjavi se
        </button>
      </div>
    );
  }

  return null;
}

export function LoginScreen({ emailUnos, setEmailUnos, onSubmit }) {
  return (
    <div className="login-card">
      <div className="auth-badge">PRIJAVA • PAMTI SE NA UREĐAJU</div>
      <h2>Prijavi se e-mailom</h2>
      <p className="login-subtitle">
        Unesi svoj e-mail jednom — aplikacija će ga zapamtiti i čuvati tvoje treninge,
        kalendar i ciljeve i nakon zatvaranja stranice.
      </p>

      <form onSubmit={onSubmit} className="login-form">
        <input
          type="email"
          required
          placeholder="npr. ime@domen.com"
          value={emailUnos}
          onChange={(e) => setEmailUnos(e.target.value)}
        />
        <button type="submit" className="btn-submit">
          Sačuvaj prijavu i uđi
        </button>
      </form>
    </div>
  );
}

export default AuthBox;