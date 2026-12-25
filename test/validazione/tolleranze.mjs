// Tolleranze della suite di validazione, fissate il 22/12/2026 PRIMA di eseguirla. Non si adattano ai risultati.
// Unica voce cambiata dopo la prima esecuzione: «lastra» (da 1 % a 0,1 %, con un test diverso). Motivo in docs/VALIDAZIONE.md.
// natura: "aritmetica" = arrotondamento; "discretizzazione" = numero finito di conci; "ricerca" = superficie critica non
// assegnata; "dati" = arrotondamento o incertezza dei dati pubblicati. Uno scarto oltre soglia è prima di tutto un
// possibile errore di formula, da spiegare: non si corregge la soglia.
export const TOL = Object.freeze({
  aritmetica: { v: 1e-6, natura: "aritmetica", perche: "stessa espressione in forma chiusa: resta solo l'arrotondamento" },
  iterazione: { v: 1e-6, natura: "aritmetica", perche: "stesso problema scritto in altre coordinate: resta la soglia di arresto delle iterazioni (1e-8)" },
  conci: { v: 0.001, natura: "discretizzazione", perche: "200 conci: l'errore della corda rispetto all'arco cala con il quadrato della larghezza" },
  lastra: { v: 0.001, natura: "discretizzazione", perche: "estrapolazione a lunghezza infinita da 800 e 1600 m: l'effetto degli estremi cala con 1/L e si elimina; resta il termine 1/L²" },
  equilibrio: { v: 1e-6, natura: "aritmetica", perche: "residuo diviso per il peso totale (o peso × lunghezza)" },
  acads: { v: 0.02, natura: "ricerca + dati", perche: "ACADS: ±2 % da Bishop di ciascuno dei due manuali; superficie critica cercata, tranne in 2(b) (scheda 1.0, §7)" },
  em: { v: 0.02, natura: "discretizzazione + dati", perche: "esempi EM 1110-2-1902: 9–12 conci nella fonte, FS a due decimali, coordinate in parte ricavate dalle figure" },
  wr: { v: 0.02, natura: "discretizzazione + dati", perche: "fessura di trazione: cerchio assegnato, FS pubblicato con due decimali, unità anglosassoni convertite" },
  kc: { v: 0.02, natura: "ricerca + dati", perche: "k_c per bisezione sulla superficie critica cercata, valori pubblicati con tre decimali" },
  fk: { v: 0.01, natura: "discretizzazione + dati", perche: "superficie assegnata e FS pubblicato con tre decimali; unità anglosassoni convertite" },
});
