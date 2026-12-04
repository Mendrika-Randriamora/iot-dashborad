import { useEffect, useState } from "react";
import { ref, onValue, set } from "firebase/database";
import { db } from "./firebase";

export function useLed(chemin = "led") {
  const [allumee, setAllumee] = useState<boolean | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onValue(
      ref(db, chemin),
      (snapshot) => setAllumee(snapshot.val() === true),
      (err) => setErreur(err.message)
    );
    return () => unsubscribe();
  }, [chemin]);

  const basculer = () =>
    set(ref(db, chemin), !allumee).catch((e) => setErreur(e.message));

  return { allumee, basculer, erreur };
}