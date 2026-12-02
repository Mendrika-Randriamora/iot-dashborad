import { useCapteur } from "./useCapteur";

export default function App() {
  const { mesure, erreur } = useCapteur();

  if (erreur) return <p>Erreur : {erreur}</p>;
  if (!mesure) return <p>En attente des données…</p>;

  return (
    <main style={{ fontFamily: "sans-serif", maxWidth: 360, margin: "40px auto" }}>
      <h1>Potentiomètre</h1>

      <p>Tension : <strong>{mesure.tension.toFixed(2)} V</strong></p>

      <p>Valeur : <strong>{mesure.pourcent} %</strong></p>
      <progress value={mesure.pourcent} max={100} style={{ width: "100%" }} />

      <p>Dernière mise à jour : {new Date(mesure.ts).toLocaleTimeString("fr-FR")}</p>
    </main>
  );
}