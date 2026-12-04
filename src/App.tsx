import { useCapteur } from "./useCapteur";
import { useLed } from "./useLed";

export default function App() {
  const { mesure, erreur: erreurMesure } = useCapteur();
  const { allumee, basculer, erreur: erreurLed } = useLed();

  const erreur = erreurMesure || erreurLed;
  if (erreur) return <p>Erreur : {erreur}</p>;

  return (
    <main style={{ fontFamily: "sans-serif", maxWidth: 360, margin: "40px auto" }}>
      <h1>Dashboard IoT</h1>

      <section>
        <h2>Potentiomètre</h2>
        {mesure ? (
          <>
            <p>Tension : <strong>{mesure.tension.toFixed(2)} V</strong></p>
            <p>Valeur : <strong>{mesure.pourcent} %</strong></p>
            <progress value={mesure.pourcent} max={100} style={{ width: "100%" }} />
            <p>Dernière mise à jour : {new Date(mesure.ts).toLocaleTimeString("fr-FR")}</p>
          </>
        ) : (
          <p>En attente des données…</p>
        )}
      </section>

      <section>
        <h2>LED</h2>
        <button
          onClick={basculer}
          disabled={allumee === null}
          style={{
            padding: "10px 20px",
            fontSize: 16,
            cursor: "pointer",
            background: allumee ? "#22c55e" : "#e5e7eb",
            color: allumee ? "white" : "black",
            border: "none",
            borderRadius: 8,
          }}
        >
          {allumee === null ? "Chargement…" : allumee ? "Éteindre" : "Allumer"}
        </button>
        <p>État : <strong>{allumee ? "allumée" : "éteinte"}</strong></p>
      </section>
    </main>
  );
}