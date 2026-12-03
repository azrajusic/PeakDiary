import { useState, useEffect, useRef } from 'react';
import WorkoutCard from './WorkoutCard';
import RewardModal from './RewardModal';
import AuthBox, { LoginScreen } from './AuthBox';
import { loadUserData, saveUserData } from './supabaseSync';
import './App.css';

const SESIJA_KEY = 'dnevnik_aktivni_korisnik_v1';
const danasISO = new Date().toISOString().split('T')[0];

const kreirajPocetnePodatke = () => ({
  treninzi: [],
  ciljevi: [],
});

const storageKeyZaKorisnika = (email) =>
  `moj_dnevnik_treninga_v3_${email.trim().toLowerCase()}`;

function App() {
  const [korisnik, setKorisnik] = useState(() => {
    return localStorage.getItem(SESIJA_KEY) || '';
  });
  const [emailUnos, setEmailUnos] = useState('');

  const [stanje, setStanje] = useState(() => {
    const sacuvanKorisnik = localStorage.getItem(SESIJA_KEY);
    if (!sacuvanKorisnik) return kreirajPocetnePodatke();
    const sacuvano = localStorage.getItem(storageKeyZaKorisnika(sacuvanKorisnik));
    return sacuvano
      ? JSON.parse(sacuvano)
      : kreirajPocetnePodatke();
  });

  const [izabraniDatum, setIzabraniDatum] = useState(danasISO);
  const [kategorija, setKategorija] = useState('Snaga');
  const [naziv, setNaziv] = useState('');

  const [vjezba, setVjezba] = useState('');
  const [ponavljanja, setPonavljanja] = useState('');
  const [kilaza, setKilaza] = useState('');

  const [sprava, setSprava] = useState('Orbitek');
  const [trajanje, setTrajanje] = useState('');

  const [detalji, setDetalji] = useState('');

  const [noviCiljNaziv, setNoviCiljNaziv] = useState('');
  const [noviCiljBroj, setNoviCiljBroj] = useState(10);
  const [noviCiljNagrada, setNoviCiljNagrada] = useState('');
  const [dnevniDodaci, setDnevniDodaci] = useState({});

  const [uredjivanjeCiljId, setUredjivanjeCiljId] = useState(null);
  const [uredjeniCilj, setUredjeniCilj] = useState({
    naziv: '',
    ciljaniBroj: 1,
    nagradaNaziv: '',
    trenutno: 0,
  });

  const [aktivnaNagrada, setAktivnaNagrada] = useState(null);

  // Sprječava da se pri promjeni korisnika odmah upiše staro stanje u bazu prije učitavanja
  const spremanZaCloudUpisRef = useRef(false);

  // 1. Učitavanje podataka iz Supabasea kada se prijavi / promijeni korisnik
  useEffect(() => {
    if (!korisnik) {
      spremanZaCloudUpisRef.current = false;
      return;
    }

    spremanZaCloudUpisRef.current = false;
    let aktivan = true;

    const sacuvanoLokalno = localStorage.getItem(storageKeyZaKorisnika(korisnik));
    const lokalnoStanje = sacuvanoLokalno
      ? JSON.parse(sacuvanoLokalno)
      : kreirajPocetnePodatke();
    setStanje(lokalnoStanje);

    (async () => {
      const cloudPodaci = await loadUserData(korisnik);
      if (!aktivan) return;

      if (cloudPodaci && typeof cloudPodaci === 'object') {
        const normalizovano = {
          treninzi: Array.isArray(cloudPodaci.treninzi)
            ? cloudPodaci.treninzi
            : [],
          ciljevi: Array.isArray(cloudPodaci.ciljevi)
            ? cloudPodaci.ciljevi.map((c) => ({
                ...c,
                trenutno: typeof c.trenutno === 'number' ? c.trenutno : 0,
              }))
            : [],
        };
        setStanje(normalizovano);
        localStorage.setItem(
          storageKeyZaKorisnika(korisnik),
          JSON.stringify(normalizovano)
        );
      } else if (
        lokalnoStanje.treninzi.length > 0 ||
        lokalnoStanje.ciljevi.length > 0
      ) {
        await saveUserData(korisnik, lokalnoStanje);
      }

      spremanZaCloudUpisRef.current = true;
    })();

    return () => {
      aktivan = false;
    };
  }, [korisnik]);

  // 2. Čuvanje u localStorage i Supabase pri promjeni korisnika ili stanja
  useEffect(() => {
    if (!korisnik) return;

    localStorage.setItem(SESIJA_KEY, korisnik);
    localStorage.setItem(
      storageKeyZaKorisnika(korisnik),
      JSON.stringify(stanje)
    );

    if (spremanZaCloudUpisRef.current) {
      saveUserData(korisnik, stanje);
    }
  }, [korisnik, stanje]);

  const handleLogin = (e) => {
    e.preventDefault();
    const cistEmail = emailUnos.trim().toLowerCase();
    if (!cistEmail) return;

    const postojeciPodaci = localStorage.getItem(storageKeyZaKorisnika(cistEmail));
    const ucitanoStanje = postojeciPodaci
      ? JSON.parse(postojeciPodaci)
      : kreirajPocetnePodatke();

    spremanZaCloudUpisRef.current = false;
    setKorisnik(cistEmail);
    setStanje(ucitanoStanje);
    setEmailUnos('');
  };

  const handleLogout = () => {
    spremanZaCloudUpisRef.current = false;
    localStorage.removeItem(SESIJA_KEY);
    setKorisnik('');
    setAktivnaNagrada(null);
    setUredjivanjeCiljId(null);
  };

  const ukupnoUradjeno = stanje.treninzi.filter((t) => t.uradjeno).length;

  const dodajTrening = (e) => {
    e.preventDefault();

    const glavniNaziv =
      naziv.trim() ||
      (kategorija === 'Snaga' ? vjezba.trim() : '') ||
      (kategorija === 'Kardio' ? `Kardio (${sprava})` : '');

    if (!glavniNaziv) return;

    const novi = {
      id: Date.now(),
      datum: izabraniDatum,
      naziv: glavniNaziv,
      kategorija,
      vjezba: vjezba.trim() || glavniNaziv,
      ponavljanja: ponavljanja.trim() || '3x10',
      kilaza: kilaza.trim(),
      sprava: sprava.trim(),
      trajanje: trajanje.trim() || '20 min',
      detalji: detalji.trim() || '30 min',
      uradjeno: false,
    };

    setStanje((prev) => ({
      ...prev,
      treninzi: [novi, ...prev.treninzi],
    }));

    setNaziv('');
    setVjezba('');
    setPonavljanja('');
    setKilaza('');
    setTrajanje('');
    setDetalji('');
  };

  const toggleUradjeno = (id) => {
    setStanje((prev) => ({
      ...prev,
      treninzi: prev.treninzi.map((t) =>
        t.id === id ? { ...t, uradjeno: !t.uradjeno } : t
      ),
    }));
  };

  const obrisiTrening = (id) => {
    setStanje((prev) => ({
      ...prev,
      treninzi: prev.treninzi.filter((t) => t.id !== id),
    }));
  };

  const dodajCilj = (e) => {
    e.preventDefault();
    if (!noviCiljNaziv.trim() || Number(noviCiljBroj) <= 0) return;

    const cistNaziv = noviCiljNaziv.trim();
    const naslovNagrade = noviCiljNagrada.trim() || `Nagrada: ${cistNaziv}`;

    const noviCilj = {
      id: Date.now(),
      naziv: cistNaziv,
      ciljaniBroj: Number(noviCiljBroj),
      trenutno: 0,
      nagrada: {
        ikona: '🏅',
        naslov: naslovNagrade,
        opis: 'Ostvarila si zadani cilj u svom dnevniku treninga!',
        prilogNaziv: `Nagrada_${cistNaziv.slice(0, 18).replace(/\s+/g, '_')}.badge`,
      },
      otkljucanoDatum: null,
    };

    setStanje((prev) => ({
      ...prev,
      ciljevi: [noviCilj, ...prev.ciljevi],
    }));

    setNoviCiljNaziv('');
    setNoviCiljBroj(10);
    setNoviCiljNagrada('');
  };

  const uvecaNapredakCilja = (ciljId, kolicina = 1) => {
    const dodaj = Number(kolicina);
    if (!dodaj || dodaj <= 0) return;

    let prikazanaNagrada = null;
    const datumSad = new Date().toLocaleDateString('bs-BA');

    setStanje((prev) => ({
      ...prev,
      ciljevi: prev.ciljevi.map((cilj) => {
        if (cilj.id !== ciljId) return cilj;

        const staroTrenutno = typeof cilj.trenutno === 'number' ? cilj.trenutno : 0;
        const novoTrenutno = Math.min(cilj.ciljaniBroj, staroTrenutno + dodaj);
        const tekOstvareno =
          novoTrenutno >= cilj.ciljaniBroj && !cilj.otkljucanoDatum;

        if (tekOstvareno && !prikazanaNagrada) {
          prikazanaNagrada = {
            ...cilj.nagrada,
            ciljNaziv: cilj.naziv,
            datumOtkljucavanja: datumSad,
          };
        }

        return {
          ...cilj,
          trenutno: novoTrenutno,
          otkljucanoDatum:
            novoTrenutno >= cilj.ciljaniBroj
              ? cilj.otkljucanoDatum || datumSad
              : null,
        };
      }),
    }));

    if (prikazanaNagrada) {
      setAktivnaNagrada(prikazanaNagrada);
    }

    setDnevniDodaci((prev) => ({ ...prev, [ciljId]: '' }));
  };

  const pokreniUredjivanjeCilja = (cilj) => {
    setUredjivanjeCiljId(cilj.id);
    setUredjeniCilj({
      naziv: cilj.naziv,
      ciljaniBroj: cilj.ciljaniBroj,
      nagradaNaziv: cilj.nagrada?.naslov || '',
      trenutno: typeof cilj.trenutno === 'number' ? cilj.trenutno : 0,
    });
  };

  const sacuvajUredjeniCilj = (ciljId) => {
    const cistNaziv = uredjeniCilj.naziv.trim();
    const novaMeta = Number(uredjeniCilj.ciljaniBroj);
    if (!cistNaziv || novaMeta <= 0) return;

    const novoTrenutno = Math.max(
      0,
      Math.min(novaMeta, Number(uredjeniCilj.trenutno) || 0)
    );
    const cistaNagrada =
      uredjeniCilj.nagradaNaziv.trim() || `Nagrada: ${cistNaziv}`;
    const datumSad = new Date().toLocaleDateString('bs-BA');
    let prikazanaNagrada = null;

    setStanje((prev) => ({
      ...prev,
      ciljevi: prev.ciljevi.map((cilj) => {
        if (cilj.id !== ciljId) return cilj;

        const ispunjenSada = novoTrenutno >= novaMeta;
        if (ispunjenSada && !cilj.otkljucanoDatum && !prikazanaNagrada) {
          prikazanaNagrada = {
            ...cilj.nagrada,
            naslov: cistaNagrada,
            ciljNaziv: cistNaziv,
            datumOtkljucavanja: datumSad,
          };
        }

        return {
          ...cilj,
          naziv: cistNaziv,
          ciljaniBroj: novaMeta,
          trenutno: novoTrenutno,
          otkljucanoDatum: ispunjenSada
            ? cilj.otkljucanoDatum || datumSad
            : null,
          nagrada: {
            ...cilj.nagrada,
            naslov: cistaNagrada,
            prilogNaziv: `Nagrada_${cistNaziv
              .slice(0, 18)
              .replace(/\s+/g, '_')}.badge`,
          },
        };
      }),
    }));

    if (prikazanaNagrada) {
      setAktivnaNagrada(prikazanaNagrada);
    }
    setUredjivanjeCiljId(null);
  };

  const otkaziUredjivanjeCilja = () => {
    setUredjivanjeCiljId(null);
  };

  const obrisiCilj = (ciljId) => {
    if (uredjivanjeCiljId === ciljId) {
      setUredjivanjeCiljId(null);
    }
    setStanje((prev) => ({
      ...prev,
      ciljevi: prev.ciljevi.filter((c) => c.id !== ciljId),
    }));
  };

  const generisiDaneKalendara = () => {
    const baza = new Date(izabraniDatum + 'T12:00:00');
    const dani = [];
    for (let offset = -3; offset <= 3; offset++) {
      const d = new Date(baza);
      d.setDate(baza.getDate() + offset);
      const iso = d.toISOString().split('T')[0];
      const danNedjelje = d
        .toLocaleDateString('bs-BA', { weekday: 'short' })
        .replace('.', '');
      const brojDan = d.toLocaleDateString('bs-BA', {
        day: '2-digit',
        month: '2-digit',
      });
      const brojUnosa = stanje.treninzi.filter((t) => t.datum === iso).length;
      dani.push({ iso, danNedjelje, brojDan, brojUnosa });
    }
    return dani;
  };

  const treninziZaDan = stanje.treninzi.filter((t) => t.datum === izabraniDatum);
  const uradjenoZaDan = treninziZaDan.filter((t) => t.uradjeno).length;

  return (
    <div className="app-container">
      {!korisnik ? (
        <LoginScreen
          emailUnos={emailUnos}
          setEmailUnos={setEmailUnos}
          onSubmit={handleLogin}
        />
      ) : (
        <>
          <AuthBox korisnik={korisnik} onLogout={handleLogout} />

          <header className="app-header">
            <div>
              <h1>Dnevnik treninga</h1>
              <p className="subtitle">
                Ukupno odrađeno: <strong>{ukupnoUradjeno}</strong> • Dan:{' '}
                <strong>
                  {uradjenoZaDan}/{treninziZaDan.length}
                </strong>
              </p>
            </div>
          </header>

          {/* KALENDAR SEKCIJA */}
          <section className="section-box">
            <div className="section-top">
              <h2>Kalendar</h2>
              <input
                type="date"
                className="date-picker"
                value={izabraniDatum}
                onChange={(e) =>
                  e.target.value && setIzabraniDatum(e.target.value)
                }
              />
            </div>

            <div className="calendar-grid">
              {generisiDaneKalendara().map((dan) => (
                <button
                  key={dan.iso}
                  type="button"
                  className={`day-pill ${
                    dan.iso === izabraniDatum ? 'selected' : ''
                  }`}
                  onClick={() => setIzabraniDatum(dan.iso)}
                >
                  <span className="day-wk">{dan.danNedjelje}</span>
                  <span className="day-num">{dan.brojDan}</span>
                  {dan.brojUnosa > 0 && (
                    <small className="dot-count">{dan.brojUnosa}</small>
                  )}
                </button>
              ))}
            </div>
          </section>

          {/* FORMA ZA UNOS TRENINGA PO DANU */}
          <section className="section-box">
            <h2>Unos za datum: {izabraniDatum}</h2>
            <form className="workout-form" onSubmit={dodajTrening}>
              <select
                value={kategorija}
                onChange={(e) => setKategorija(e.target.value)}
              >
                <option value="Snaga">Snaga</option>
                <option value="Kardio">Kardio</option>
                <option value="Core">Core</option>
                <option value="Šetnja">Šetnja</option>
              </select>

              <input
                type="text"
                placeholder="Naziv sesije (opcionalno, npr. Trening leđa)"
                value={naziv}
                onChange={(e) => setNaziv(e.target.value)}
              />

              {kategorija === 'Snaga' && (
                <div className="dynamic-grid">
                  <input
                    type="text"
                    placeholder="Vježba (npr. Čučanj)"
                    value={vjezba}
                    onChange={(e) => setVjezba(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Ponavljanja (npr. 4x12)"
                    value={ponavljanja}
                    onChange={(e) => setPonavljanja(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Kilaža (kg)"
                    value={kilaza}
                    onChange={(e) => setKilaza(e.target.value)}
                  />
                </div>
              )}

              {kategorija === 'Kardio' && (
                <div className="form-row">
                  <input
                    type="text"
                    placeholder="Sprava (npr. Orbitek, Traka)"
                    value={sprava}
                    onChange={(e) => setSprava(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Trajanje (npr. 25 min)"
                    value={trajanje}
                    onChange={(e) => setTrajanje(e.target.value)}
                  />
                </div>
              )}

              {(kategorija === 'Core' || kategorija === 'Šetnja') && (
                <input
                  type="text"
                  placeholder="Detalji (npr. 3x45s ili 4 km)"
                  value={detalji}
                  onChange={(e) => setDetalji(e.target.value)}
                />
              )}

              <button type="submit" className="btn-submit">
                + Sačuvaj za {izabraniDatum}
              </button>
            </form>
          </section>

          {/* LISTA TRENINGA ZA IZABRANI DAN */}
          <section className="section-box">
            <h2>Aktivnosti ({treninziZaDan.length})</h2>
            {treninziZaDan.length === 0 ? (
              <p className="empty-state">
                Nema unesenih aktivnosti za ovaj datum.
              </p>
            ) : (
              <div className="workout-list">
                {treninziZaDan.map((trening) => (
                  <WorkoutCard
                    key={trening.id}
                    trening={trening}
                    onToggle={toggleUradjeno}
                    onDelete={obrisiTrening}
                  />
                ))}
              </div>
            )}
          </section>

          {/* GOALS + NAGRADE (PRILOG) */}
          <section className="section-box">
            <h2>Ciljevi i nagrade</h2>

            <form className="goal-form" onSubmit={dodajCilj}>
              <input
                type="text"
                placeholder="Novi cilj (npr. Muški sklekovi)"
                value={noviCiljNaziv}
                onChange={(e) => setNoviCiljNaziv(e.target.value)}
              />
              <div className="form-row">
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  placeholder="Meta (npr. 10)"
                  value={noviCiljBroj}
                  onChange={(e) => setNoviCiljBroj(e.target.value)}
                  className="goal-number-input"
                />
                <input
                  type="text"
                  placeholder="Naziv nagrade (npr. VIP večera)"
                  value={noviCiljNagrada}
                  onChange={(e) => setNoviCiljNagrada(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-secondary">
                + Dodaj cilj
              </button>
            </form>

            {stanje.ciljevi.length === 0 ? (
              <p className="empty-state">
                Još nemaš postavljenih ciljeva. Dodaj prvi cilj i nagradu iznad!
              </p>
            ) : (
              <div className="goals-list">
                {stanje.ciljevi.map((cilj) => {
                  const tren = typeof cilj.trenutno === 'number' ? cilj.trenutno : 0;
                  const pct = Math.min(
                    100,
                    Math.round((tren / cilj.ciljaniBroj) * 100)
                  );
                  const ostvareno =
                    Boolean(cilj.otkljucanoDatum) || tren >= cilj.ciljaniBroj;

                  return (
                    <div
                      key={cilj.id}
                      className={`goal-card ${ostvareno ? 'unlocked' : ''}`}
                    >
                      <div className="goal-header">
                        <strong>{cilj.naziv}</strong>
                        <span>
                          {Math.min(tren, cilj.ciljaniBroj)} / {cilj.ciljaniBroj} (
                          {pct}%)
                        </span>
                      </div>

                      <div className="progress-bar small">
                        <div
                          className="progress-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {!ostvareno && (
                        <div className="goal-daily-controls">
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => uvecaNapredakCilja(cilj.id, 1)}
                          >
                            +1 danas
                          </button>

                          <input
                            type="number"
                            min="0.1"
                            step="any"
                            placeholder="Koliko danas?"
                            value={dnevniDodaci[cilj.id] || ''}
                            onChange={(e) =>
                              setDnevniDodaci((prev) => ({
                                ...prev,
                                [cilj.id]: e.target.value,
                              }))
                            }
                            className="goal-number-input"
                          />

                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() =>
                              uvecaNapredakCilja(cilj.id, dnevniDodaci[cilj.id])
                            }
                          >
                            Dodaj
                          </button>
                        </div>
                      )}

                      {ostvareno ? (
                        <button
                          type="button"
                          className="attachment-chip"
                          onClick={() =>
                            setAktivnaNagrada({
                              ...cilj.nagrada,
                              ciljNaziv: cilj.naziv,
                              datumOtkljucavanja:
                                cilj.otkljucanoDatum || 'Ostvareno',
                            })
                          }
                        >
                          📎 {cilj.nagrada.prilogNaziv} — Pogledaj nagradu
                        </button>
                      ) : (
                        <p className="goal-locked-hint">
                          🔒 Nagrada prilog se otključava dostizanjem cilja
                        </p>
                      )}

                      {uredjivanjeCiljId === cilj.id ? (
                        <div className="goal-edit-box">
                          <input
                            type="text"
                            placeholder="Naziv cilja"
                            value={uredjeniCilj.naziv}
                            onChange={(e) =>
                              setUredjeniCilj((prev) => ({
                                ...prev,
                                naziv: e.target.value,
                              }))
                            }
                          />
                          <div className="form-row">
                            <input
                              type="number"
                              min="0.1"
                              step="any"
                              placeholder="Meta"
                              value={uredjeniCilj.ciljaniBroj}
                              onChange={(e) =>
                                setUredjeniCilj((prev) => ({
                                  ...prev,
                                  ciljaniBroj: e.target.value,
                                }))
                              }
                              className="goal-number-input"
                            />
                            <input
                              type="number"
                              min="0"
                              step="any"
                              placeholder="Trenutno"
                              value={uredjeniCilj.trenutno}
                              onChange={(e) =>
                                setUredjeniCilj((prev) => ({
                                  ...prev,
                                  trenutno: e.target.value,
                                }))
                              }
                              className="goal-number-input"
                            />
                            <input
                              type="text"
                              placeholder="Naziv nagrade"
                              value={uredjeniCilj.nagradaNaziv}
                              onChange={(e) =>
                                setUredjeniCilj((prev) => ({
                                  ...prev,
                                  nagradaNaziv: e.target.value,
                                }))
                              }
                            />
                          </div>
                          <div className="goal-daily-controls">
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => sacuvajUredjeniCilj(cilj.id)}
                            >
                              Sačuvaj izmjene
                            </button>
                            <button
                              type="button"
                              onClick={otkaziUredjivanjeCilja}
                            >
                              Otkaži
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="goal-daily-controls">
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => pokreniUredjivanjeCilja(cilj)}
                          >
                            Uredi
                          </button>
                          <button
                            type="button"
                            onClick={() => obrisiCilj(cilj.id)}
                          >
                            Obriši cilj
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <RewardModal
            nagrada={aktivnaNagrada}
            onClose={() => setAktivnaNagrada(null)}
          />
        </>
      )}
    </div>
  );
}

export default App;