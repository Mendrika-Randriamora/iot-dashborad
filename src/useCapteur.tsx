import { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { db } from "./firebase";

export interface Mesure {
  tension: number;
  pourcent: number;
  ts: number; // timestamp en millisecondes
}

export function useCapteur(chemin = "potentiometre") {
  const [mesure, setMesure] = useState<Mesure | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onValue(
      ref(db, chemin),
      (snapshot) => setMesure(snapshot.val()),
      (err) => setErreur(err.message)
    );
    return () => unsubscribe(); // arrête l'écoute quand le composant disparaît
  }, [chemin]);

  return { mesure, erreur };
}