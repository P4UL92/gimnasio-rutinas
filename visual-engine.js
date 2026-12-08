(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GYM_VISUALS = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Catálogo único de ejercicios con equipo y secuencias rasterizadas uniformes.
  const EXERCISE_LIBRARY = [
    {"spriteType":"pulley-narrow-back","name":"Jalón en polea con agarre estrecho","muscle":"Espalda y dorsal ancho","equipment":"Polea alta con triángulo","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"machine-wide-back","name":"Remo con agarre amplio en máquina","muscle":"Espalda y dorsal ancho","equipment":"Máquina de remo con apoyo pectoral","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"seated-cable-row","name":"Remo sentado en polea baja","muscle":"Espalda y dorsal ancho","equipment":"Polea baja con triángulo y banco","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"cable-pullover","name":"Pull-over en polea alta con cuerda","muscle":"Dorsal ancho","equipment":"Polea alta con cuerda","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"cable-bicep-curl","name":"Curl de bíceps en polea baja con barra","muscle":"Bíceps braquial","equipment":"Polea baja con barra recta","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"hammer-curl","name":"Curl martillo con mancuernas","muscle":"Bíceps y braquial","equipment":"Mancuernas","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"chest-press","name":"Press de pecho sentado en máquina","muscle":"Pectoral y tríceps","equipment":"Máquina de press pectoral","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"incline-chest-press","name":"Press inclinado con mancuernas","muscle":"Pectoral superior y tríceps","equipment":"Mancuernas y banco inclinado a 30°","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"pec-deck-fly","name":"Aperturas en máquina Pec Deck","muscle":"Pectoral","equipment":"Máquina Pec Deck","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"cable-crossover","name":"Cruces de pecho en polea alta","muscle":"Pectoral","equipment":"Doble polea alta con manerales","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"tricep-pushdown","name":"Extensión de tríceps en polea con cuerda","muscle":"Tríceps","equipment":"Polea alta con cuerda","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"tricep-overhead","name":"Extensión de tríceps sobre la cabeza en polea","muscle":"Tríceps","equipment":"Polea baja con cuerda","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"machine-dips","name":"Fondos de tríceps en máquina sentada","muscle":"Tríceps","equipment":"Máquina de fondos sentada","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"leg-press","name":"Prensa de piernas inclinada a 45°","muscle":"Cuádriceps y glúteos","equipment":"Máquina de prensa 45°","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"quad-extension","name":"Extensión de cuádriceps en máquina","muscle":"Cuádriceps","equipment":"Máquina de extensión de piernas","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"hamstring-curl","name":"Curl femoral tumbado en máquina","muscle":"Isquiotibiales","equipment":"Máquina de curl femoral tumbado","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"hack-squat","name":"Sentadilla Hack en máquina","muscle":"Cuádriceps y glúteos","equipment":"Máquina Hack","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"calf-raise","name":"Elevación de talones de pie en máquina","muscle":"Gemelos","equipment":"Máquina de gemelos de pie","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"hip-thrust","name":"Hip thrust en multipower","muscle":"Glúteos e isquiotibiales","equipment":"Multipower Smith y banco","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"romanian-deadlift","name":"Peso muerto rumano con barra","muscle":"Isquiotibiales y glúteos","equipment":"Barra","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"hip-adductor","name":"Aductores en máquina sentada","muscle":"Aductores","equipment":"Máquina aductora","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"hip-abductor","name":"Abducción de cadera en máquina","muscle":"Glúteo medio","equipment":"Máquina abductora","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"shoulder-press","name":"Press de hombros en máquina","muscle":"Deltoides y tríceps","equipment":"Máquina de hombros","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"lateral-raise","name":"Elevaciones laterales con mancuernas","muscle":"Deltoides lateral","equipment":"Mancuernas","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"face-pull","name":"Face pull en polea con cuerda","muscle":"Deltoides posterior y espalda alta","equipment":"Polea alta con cuerda","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"rear-delt-shrugs","name":"Vuelos posteriores en máquina","muscle":"Deltoides posterior","equipment":"Máquina Pec Deck inversa","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"cable-crunch-abs","name":"Crunch abdominal en polea alta","muscle":"Abdominales","equipment":"Polea alta con cuerda","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"dumbbell-shrug","name":"Encogimientos con mancuernas","muscle":"Trapecio","equipment":"Mancuernas","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"seated-hamstring-curl","name":"Curl femoral sentado en máquina","muscle":"Isquiotibiales","equipment":"Máquina de curl femoral sentado","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"seated-calf-raise","name":"Elevación de talones sentado en máquina","muscle":"Sóleo","equipment":"Máquina de gemelos sentado","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"dumbbell-romanian-deadlift","name":"Peso muerto rumano con mancuernas","muscle":"Isquiotibiales y glúteos","equipment":"Mancuernas","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"wide-cable-pulldown","name":"Jalón al pecho con agarre amplio","muscle":"Espalda y dorsal ancho","equipment":"Polea alta con barra larga","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"dumbbell-row","name":"Remo con mancuerna a una mano","muscle":"Espalda y dorsal ancho","equipment":"Mancuerna y banco","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"dumbbell-pullover","name":"Pull-over con mancuerna en banco","muscle":"Espalda y pectoral","equipment":"Mancuerna y banco plano","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"preacher-machine-curl","name":"Curl de bíceps en máquina Scott","muscle":"Bíceps braquial","equipment":"Máquina predicador Scott","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"dumbbell-bench-press","name":"Press de pecho con mancuernas en banco plano","muscle":"Pectoral y tríceps","equipment":"Mancuernas y banco plano","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"goblet-squat","name":"Sentadilla goblet con mancuerna","muscle":"Cuádriceps y glúteos","equipment":"Mancuerna","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"dumbbell-lunge","name":"Zancadas estáticas con mancuernas","muscle":"Cuádriceps y glúteos","equipment":"Mancuernas","loadType":"kg","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"cable-lateral-raise","name":"Elevación lateral en polea baja","muscle":"Deltoides lateral","equipment":"Polea baja con maneral","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"cable-pull-through","name":"Pull-through en polea baja con cuerda","muscle":"Glúteos e isquiotibiales","equipment":"Polea baja con cuerda","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"cable-hip-adduction","name":"Aducción de cadera en polea baja","muscle":"Aductores","equipment":"Polea baja con tobillera","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"cable-hip-abduction","name":"Abducción de cadera en polea baja","muscle":"Glúteo medio","equipment":"Polea baja con tobillera","loadType":"nivel","sets":4,"reps":12,"restSeconds":75},
    {"spriteType":"dumbbell-shoulder-press","name":"Press de hombros con mancuernas sentado","muscle":"Deltoides y tríceps","equipment":"Mancuernas y banco con respaldo","loadType":"kg","sets":4,"reps":12,"restSeconds":75}
  ];
  const ALTERNATIVE_MEDIA_DEFINITIONS = [
  {
    "spriteType": "chest-supported-dumbbell-row",
    "name": "Remo con mancuernas con apoyo pectoral",
    "aliases": [
      "Remo Sentado con Apoyo Pectoral"
    ],
    "equipment": "Mancuernas y banco inclinado",
    "muscle": "Dorsal ancho",
    "category": "free_weight",
    "sourceType": "cable-pullover"
  },
  {
    "spriteType": "high-cable-bicep-curl",
    "name": "Curl en Polea Alta Hércules",
    "aliases": [
      "Curl en Polea Alta Hércules"
    ],
    "equipment": "Torre de Poleas Doble",
    "muscle": "Bíceps braquial",
    "category": "cable",
    "sourceType": "cable-bicep-curl"
  },
  {
    "spriteType": "machine-bicep-curl",
    "name": "Curl de Bíceps en Máquina Sentada",
    "aliases": [
      "Curl de Bíceps en Máquina Sentada"
    ],
    "equipment": "Máquina Guiada",
    "muscle": "Bíceps y braquial",
    "category": "machine",
    "sourceType": "hammer-curl"
  },
  {
    "spriteType": "concentration-curl",
    "name": "Curl Concentrado con Mancuerna",
    "aliases": [
      "Curl Concentrado con Mancuerna"
    ],
    "equipment": "Mancuerna",
    "muscle": "Bíceps y braquial",
    "category": "free_weight",
    "sourceType": "hammer-curl"
  },
  {
    "spriteType": "incline-dumbbell-fly",
    "name": "Aperturas Inclinadas con Mancuernas",
    "aliases": [
      "Aperturas Inclinadas con Mancuernas"
    ],
    "equipment": "Banco 30° + Mancuernas",
    "muscle": "Pectoral superior y tríceps",
    "category": "free_weight",
    "sourceType": "incline-chest-press"
  },
  {
    "spriteType": "dumbbell-overhead-triceps",
    "name": "Extensión Copa Tras Nuca con Mancuerna",
    "aliases": [
      "Extensión Copa Tras Nuca con Mancuerna"
    ],
    "equipment": "Mancuerna Pesada",
    "muscle": "Tríceps",
    "category": "free_weight",
    "sourceType": "tricep-pushdown"
  },
  {
    "spriteType": "straight-bar-pushdown",
    "name": "Extensión en Polea Alta con Barra Recta",
    "aliases": [
      "Extensión en Polea Alta con Barra Recta"
    ],
    "equipment": "Polea Alta",
    "muscle": "Tríceps",
    "category": "cable",
    "sourceType": "tricep-overhead"
  },
  {
    "spriteType": "ezbar-skullcrusher",
    "name": "Press francés con barra Z",
    "aliases": [
      "Press Francés con Barra Z o Mancuernas"
    ],
    "equipment": "Banco plano y barra Z",
    "muscle": "Tríceps",
    "category": "free_weight",
    "sourceType": "tricep-overhead"
  },
  {
    "spriteType": "bench-dip",
    "name": "Fondos en Banco Plano con Pies Apoyados",
    "aliases": [
      "Fondos en Banco Plano con Pies Apoyados"
    ],
    "equipment": "Banco Plano",
    "muscle": "Tríceps",
    "category": "free_weight",
    "sourceType": "machine-dips"
  },
  {
    "spriteType": "low-cable-squat",
    "name": "Sentadilla en Polea Baja con Maneral",
    "aliases": [
      "Sentadilla en Polea Baja con Maneral"
    ],
    "equipment": "Polea Baja",
    "muscle": "Cuádriceps",
    "category": "cable",
    "sourceType": "quad-extension"
  },
  {
    "spriteType": "cable-belt-squat",
    "name": "Sentadilla en polea baja con cinturón",
    "aliases": [
      "Sentadilla en Polea Baja con Cinturón"
    ],
    "equipment": "Polea baja y cinturón de cadera",
    "muscle": "Cuádriceps y glúteos",
    "category": "cable",
    "sourceType": "hack-squat"
  },
  {
    "spriteType": "cable-calf-raise",
    "name": "Elevación de Talones en Polea Baja",
    "aliases": [
      "Elevación de Talones en Polea Baja"
    ],
    "equipment": "Polea Baja + Bloque",
    "muscle": "Gemelos",
    "category": "cable",
    "sourceType": "calf-raise"
  },
  {
    "spriteType": "leg-press-calf-raise",
    "name": "Elevación de Talones en Prensa 45°",
    "aliases": [
      "Elevación de Talones en Prensa 45°"
    ],
    "equipment": "Prensa 45°",
    "muscle": "Gemelos",
    "category": "machine",
    "sourceType": "calf-raise"
  },
  {
    "spriteType": "single-leg-dumbbell-calf",
    "name": "Elevación Unilateral en Escalón con Mancuerna",
    "aliases": [
      "Elevación Unilateral en Escalón con Mancuerna"
    ],
    "equipment": "Escalón + Mancuerna",
    "muscle": "Gemelos",
    "category": "free_weight",
    "sourceType": "calf-raise"
  },
  {
    "spriteType": "barbell-glute-bridge",
    "name": "Puente de Glúteo en Suelo con Barra",
    "aliases": [
      "Puente de Glúteo en Suelo con Barra"
    ],
    "equipment": "Barra Olímpica",
    "muscle": "Glúteos e isquiotibiales",
    "category": "free_weight",
    "sourceType": "hip-thrust"
  },
  {
    "spriteType": "barbell-good-morning",
    "name": "Buenos días con barra",
    "aliases": [
      "Buenos Días con Barra / Hiperextensiones"
    ],
    "equipment": "Barra sobre trapecios",
    "muscle": "Isquiotibiales y glúteos",
    "category": "free_weight",
    "sourceType": "romanian-deadlift"
  },
  {
    "spriteType": "dumbbell-sumo-squat",
    "name": "Sentadilla Sumo con Mancuerna Pesada",
    "aliases": [
      "Sentadilla Sumo con Mancuerna Pesada"
    ],
    "equipment": "Mancuerna",
    "muscle": "Aductores",
    "category": "free_weight",
    "sourceType": "hip-adductor"
  },
  {
    "spriteType": "bulgarian-split-squat",
    "name": "Sentadilla búlgara con mancuernas",
    "aliases": [
      "Zancadas Cruzadas / Búlgaras con Mancuernas"
    ],
    "equipment": "Par de mancuernas y banco",
    "muscle": "Glúteo medio",
    "category": "free_weight",
    "sourceType": "hip-abductor"
  },
  {
    "spriteType": "arnold-press",
    "name": "Press Arnold Sentado con Mancuernas",
    "aliases": [
      "Press Arnold Sentado con Mancuernas"
    ],
    "equipment": "Mancuernas + Banco 80°",
    "muscle": "Deltoides y tríceps",
    "category": "free_weight",
    "sourceType": "shoulder-press"
  },
  {
    "spriteType": "machine-lateral-raise",
    "name": "Elevaciones Laterales en Máquina Guiada",
    "aliases": [
      "Elevaciones Laterales en Máquina Guiada"
    ],
    "equipment": "Máquina de Hombros",
    "muscle": "Deltoides lateral",
    "category": "machine",
    "sourceType": "lateral-raise"
  },
  {
    "spriteType": "chest-supported-reverse-fly",
    "name": "Pájaros con Mancuernas Pecho Apoyado en Banco",
    "aliases": [
      "Pájaros con Mancuernas Pecho Apoyado en Banco"
    ],
    "equipment": "Mancuernas + Banco",
    "muscle": "Deltoides posterior y espalda alta",
    "category": "free_weight",
    "sourceType": "face-pull"
  },
  {
    "spriteType": "reverse-cable-fly",
    "name": "Cruces Invertidos en Polea Alta",
    "aliases": [
      "Cruces Invertidos en Polea Alta"
    ],
    "equipment": "Torre de Poleas Doble",
    "muscle": "Deltoides posterior",
    "category": "cable",
    "sourceType": "rear-delt-shrugs"
  },
  {
    "spriteType": "machine-ab-crunch",
    "name": "Crunch en Máquina Abdominal Guiada",
    "aliases": [
      "Crunch en Máquina Abdominal Guiada"
    ],
    "equipment": "Máquina de Core",
    "muscle": "Abdominales",
    "category": "machine",
    "sourceType": "cable-crunch-abs"
  },
  {
    "spriteType": "hanging-leg-raise",
    "name": "Elevaciones de Piernas Colgado en Barra",
    "aliases": [
      "Elevaciones de Piernas Colgado en Barra"
    ],
    "equipment": "Barra de Dominadas",
    "muscle": "Abdominales",
    "category": "free_weight",
    "sourceType": "cable-crunch-abs"
  },
  {
    "spriteType": "cable-shrug",
    "name": "Encogimientos en polea baja",
    "aliases": [
      "Encogimientos en polea baja"
    ],
    "equipment": "Polea baja con barra",
    "muscle": "Trapecio",
    "category": "cable",
    "sourceType": "dumbbell-shrug"
  },
  {
    "spriteType": "machine-shrug",
    "name": "Encogimientos en máquina de trapecio",
    "aliases": [
      "Encogimientos en máquina de trapecio"
    ],
    "equipment": "Máquina de trapecio",
    "muscle": "Trapecio",
    "category": "machine",
    "sourceType": "dumbbell-shrug"
  },
  {
    "spriteType": "straight-bar-cable-pullover",
    "name": "Pull-Over en Polea Alta con Barra",
    "aliases": [
      "Pull-Over en Polea Alta con Barra"
    ],
    "equipment": "Torre de Poleas",
    "muscle": "Espalda y dorsal ancho",
    "category": "cable",
    "sourceType": "pulley-narrow-back"
  },
  {
    "spriteType": "machine-lat-pulldown",
    "name": "Jalón en Máquina Convergente Amplio",
    "aliases": [
      "Jalón en Máquina Convergente Amplio"
    ],
    "equipment": "Máquina Hammer",
    "muscle": "Dorsal ancho",
    "category": "machine",
    "sourceType": "cable-pullover"
  },
  {
    "spriteType": "crossbody-hammer-curl",
    "name": "Curl Martillo Cruzado con Mancuernas",
    "aliases": [
      "Curl Martillo Cruzado con Mancuernas"
    ],
    "equipment": "Par de Mancuernas",
    "muscle": "Bíceps braquial",
    "category": "free_weight",
    "sourceType": "cable-bicep-curl"
  },
  {
    "spriteType": "cable-ezbar-curl",
    "name": "Curl de Bíceps en Polea Baja Supino",
    "aliases": [
      "Curl de Bíceps en Polea Baja Supino"
    ],
    "equipment": "Polea Baja + Barra Z",
    "muscle": "Bíceps y braquial",
    "category": "cable",
    "sourceType": "hammer-curl"
  },
  {
    "spriteType": "mid-cable-chest-fly",
    "name": "Cruces en Polea Media para Pecho",
    "aliases": [
      "Cruces en Polea Media para Pecho"
    ],
    "equipment": "Torre de Poleas Doble",
    "muscle": "Pectoral y tríceps",
    "category": "cable",
    "sourceType": "chest-press"
  },
  {
    "spriteType": "low-to-high-cable-fly",
    "name": "Cruces en Polea Baja hacia Arriba",
    "aliases": [
      "Cruces en Polea Baja hacia Arriba"
    ],
    "equipment": "Torre de Poleas",
    "muscle": "Pectoral superior y tríceps",
    "category": "cable",
    "sourceType": "incline-chest-press"
  },
  {
    "spriteType": "single-arm-cable-chest-fly",
    "name": "Aperturas Unilaterales en Polea",
    "aliases": [
      "Aperturas Unilaterales en Polea"
    ],
    "equipment": "Polea Regulable",
    "muscle": "Pectoral",
    "category": "cable",
    "sourceType": "cable-crossover"
  },
  {
    "spriteType": "assisted-dip",
    "name": "Fondos Asistidos en Máquina",
    "aliases": [
      "Fondos Asistidos en Máquina"
    ],
    "equipment": "Máquina de Fondos",
    "muscle": "Pectoral",
    "category": "machine",
    "sourceType": "cable-crossover"
  },
  {
    "spriteType": "mid-cable-overhead-triceps",
    "name": "Extensión Tras Nuca en Polea",
    "aliases": [
      "Extensión Tras Nuca en Polea"
    ],
    "equipment": "Polea Media + Cuerda",
    "muscle": "Tríceps",
    "category": "cable",
    "sourceType": "machine-dips"
  },
  {
    "spriteType": "seated-dumbbell-lateral-raise",
    "name": "Elevaciones Laterales Estrictas Sentado",
    "aliases": [
      "Elevaciones Laterales Estrictas Sentado"
    ],
    "equipment": "Par de Mancuernas",
    "muscle": "Deltoides lateral",
    "category": "free_weight",
    "sourceType": "lateral-raise"
  },
  {
    "spriteType": "low-foot-leg-press",
    "name": "Prensa 45° Enfoque Cuádriceps (Pies Bajos)",
    "aliases": [
      "Prensa 45° Enfoque Cuádriceps (Pies Bajos)"
    ],
    "equipment": "Prensa 45°",
    "muscle": "Cuádriceps",
    "category": "machine",
    "sourceType": "quad-extension"
  },
  {
    "spriteType": "high-foot-leg-press",
    "name": "Prensa 45° Pies en Parte Alta",
    "aliases": [
      "Prensa 45° Pies en Parte Alta"
    ],
    "equipment": "Prensa 45°",
    "muscle": "Isquiotibiales",
    "category": "machine",
    "sourceType": "hamstring-curl"
  },
  {
    "spriteType": "wide-foot-leg-press",
    "name": "Prensa de Piernas con Pies Abiertos (Sumo)",
    "aliases": [
      "Prensa de Piernas con Pies Abiertos (Sumo)"
    ],
    "equipment": "Prensa 45°",
    "muscle": "Aductores",
    "category": "machine",
    "sourceType": "hip-adductor"
  }
];
  const normalizeMediaName = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const EXACT_MEDIA_ALIASES = new Map(ALTERNATIVE_MEDIA_DEFINITIONS.flatMap(entry => [entry.name, ...entry.aliases].map(name => [normalizeMediaName(name), entry.spriteType])));
  EXACT_MEDIA_ALIASES.set(normalizeMediaName('Vuelos Posteriores en Máquina Pec Deck Inversa'), 'rear-delt-shrugs');
  const EXERCISE_SPRITE_CATALOG = Object.fromEntries([...EXERCISE_LIBRARY, ...ALTERNATIVE_MEDIA_DEFINITIONS].map(entry => [entry.spriteType, {
    spriteUrl: `assets/sprites/verified/${entry.spriteType}.jpg`,
    row: "single", cssModifier: "sprite-single-row", frames: 3,
    label: entry.name, title: entry.name
  }]));

  const WARMUP_SPRITE_CATALOG = {};
  const warmupDefinitions = [
    ['scapular', 'Deslizamientos escapulares en pared', 'Apoya los antebrazos en la pared. Desliza desde la posición W hacia arriba hasta una Y cómoda, manteniendo el tronco estable.'],
    ['dislocate', 'Movilidad de hombros con bastón', 'Con agarre amplio, lleva el bastón desde delante de los muslos hasta encima de la cabeza y detrás del cuerpo, solo dentro de un recorrido cómodo.'],
    ['rotator', 'Rotación externa con banda', 'Mantén el codo junto al costado y flexionado a 90°. Gira el antebrazo hacia fuera contra una banda ligera sin mover el tronco.'],
    ['chest-open', 'Apertura dinámica de pectorales', 'Desde los brazos al frente, abre progresivamente hasta una T a la altura de los hombros. Regresa de forma controlada.'],
    ['hip-mobility', 'Transiciones de cadera 90/90', 'Sentado con las manos apoyadas detrás, lleva ambas rodillas de un lado al otro pasando por el centro. Mantén los pies apoyados.'],
    ['glute-bridge', 'Puente de glúteos en suelo', 'Con pies y hombros apoyados, eleva la pelvis hasta alinear hombros, cadera y rodillas. Baja con control sin arquear la espalda.'],
    ['core-plank', 'Plancha sobre antebrazos', 'Apoya los antebrazos bajo los hombros. Extiende las piernas y mantén el cuerpo alineado, respirando con normalidad.'],
    ['arm-elbow-curl', 'Flexión suave de codos', 'Con los codos junto al cuerpo, flexiona los antebrazos desde abajo hasta acercar las manos a los hombros. Usa un movimiento suave y sin carga.'],
    ['ankle-dorsi', 'Dorsiflexión de tobillo contra pared', 'En posición de media rodilla, acerca la rodilla delantera a la pared sin levantar el talón. Ajusta la distancia a tu movilidad.'],
    ['joint-circles', 'Círculos suaves de hombros', 'Con brazos relajados, eleva los hombros, llévalos hacia atrás y bájalos de forma controlada, manteniendo el cuello neutro.'],
    ['ytw-scapular', 'Y-T-W escapular sin peso', 'Eleva los brazos en Y, abre en T y flexiona los codos en W. Mantén el tronco estable y controla cada posición.']
  ];
  for (const [key, title, instruction] of warmupDefinitions) {
    WARMUP_SPRITE_CATALOG[key] = {
      type: key, title, instruction, row: 'single', frames: 3,
      imgUrl: `assets/sprites/verified/warmup-${key}.jpg`,
      animUrl: `assets/sprites/verified/warmup-${key}.jpg`,
      frameStyle: 'background-size:300% 100%;animation-name:playWarmupSprite;'
    };
  }

  function getSpriteAssetUrl(assetUrl, gender = 'male') {
    if (gender !== 'female' || !assetUrl || assetUrl.includes('/verified/female/')) return assetUrl;
    return assetUrl.replace('assets/sprites/verified/', 'assets/sprites/verified/female/');
  }

  function getWarmupStepVisual(step, day, gender = 'male') {
    // El grupo muscular del día NO forma parte de la búsqueda: ocultaba los pasos específicos.
    const text = String(step?.label || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    let type = step?.visualType;
    let exerciseType;
    if (text.includes('aproximacion')) {
      if (text.includes('pecho')) exerciseType = 'chest-press';
      else if (text.includes('prensa')) exerciseType = 'leg-press';
      else if (text.includes('polea alta')) exerciseType = 'pulley-narrow-back';
      else exerciseType = detectExerciseAnimationType(day?.exercises?.[0]);
    } else if (!type) {
      if (/y-t-w|ytw/.test(text)) type = 'ytw-scapular';
      else if (/rotacion externa|manguito|rotador/.test(text)) type = 'rotator';
      else if (/apertura|pectoral/.test(text)) type = 'chest-open';
      else if (/triceps|cuerda/.test(text)) exerciseType = 'tricep-pushdown';
      else if (/tobillo|dorsiflex|tibial/.test(text)) type = 'ankle-dorsi';
      else if (/puente|gluteo/.test(text)) type = 'glute-bridge';
      else if (/90\/90|cadera|pelvico/.test(text) && !text.includes('circulo')) type = 'hip-mobility';
      else if (/plancha|core|bird-dog/.test(text)) type = 'core-plank';
      else if (/codo|muneca|curl/.test(text)) type = 'arm-elbow-curl';
      else if (/circulo/.test(text)) type = 'joint-circles';
      else if (/baston|banda|dislocacion/.test(text)) type = 'dislocate';
      else if (/escapular|toracica/.test(text)) type = 'scapular';
    }
    if (exerciseType && EXERCISE_SPRITE_CATALOG[exerciseType]) {
      const info = getExerciseSpriteInfo({ spriteType: exerciseType }, gender);
      const single = info.row === 'single';
      return {
        type: exerciseType, title: step.label, instruction: text.includes('aproximacion')
          ? `Ensaya ${info.title} con carga ligera y sin fatiga. Mantén el mismo equipo y recorrido que en las series de trabajo.`
          : 'Con los codos junto al torso, extiende suavemente los antebrazos hacia abajo usando la cuerda de la polea alta.',
        imgUrl: info.spriteUrl, animUrl: info.spriteUrl, row: info.row, frames: 3,
        frameStyle: `background-size:300% ${single ? 100 : 200}%;animation-name:${info.row === 'bottom' ? 'playSpriteBottom' : 'playWarmupSprite'};`
      };
    }
    const visual = WARMUP_SPRITE_CATALOG[type] || { type: 'unavailable', title: step?.label || 'Calentamiento',
      instruction: 'Sigue las indicaciones de este paso.', imgUrl: '', animUrl: '', row: 'single', frameStyle: '' };
    return { ...visual, imgUrl: getSpriteAssetUrl(visual.imgUrl, gender), animUrl: getSpriteAssetUrl(visual.animUrl, gender) };
  }

  // Clasifica cada ejercicio (preconfigurado o personalizado) en su patrón biomecánico exacto
  function detectExerciseAnimationType(exercise) {
    const normalizedName = String(exercise?.name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const preciseAlternative = EXACT_MEDIA_ALIASES.get(normalizedName);
    if (preciseAlternative) return preciseAlternative;
    const exact = EXERCISE_LIBRARY.find(entry => entry.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() === normalizedName);
    if (exact) return exact.spriteType;
    if (/pull[- ]?through/.test(normalizedName)) return 'cable-pull-through';
    if (/remo/.test(normalizedName) && /mancuerna/.test(normalizedName) && !/apoyo pectoral/.test(normalizedName)) return 'dumbbell-row';
    if (/remo/.test(normalizedName) && /maquina|hammer/.test(normalizedName)) return 'machine-wide-back';
    if (/pull[- ]?over/.test(normalizedName) && /mancuerna/.test(normalizedName)) return 'dumbbell-pullover';
    if (/curl/.test(normalizedName) && /scott|predicador/.test(normalizedName)) return 'preacher-machine-curl';
    if (/jalon/.test(normalizedName) && /polea/.test(normalizedName)) return /estrecho|triangulo/.test(normalizedName) ? 'pulley-narrow-back' : 'wide-cable-pulldown';
    if (/press/.test(normalizedName) && /mancuerna/.test(normalizedName) && /plano/.test(normalizedName)) return 'dumbbell-bench-press';
    if (/goblet/.test(normalizedName) && !/hack/.test(normalizedName)) return 'goblet-squat';
    if (/zancada/.test(normalizedName) && !/cruzada|bulgara/.test(normalizedName)) return 'dumbbell-lunge';
    if (/lateral/.test(normalizedName) && /polea/.test(normalizedName) && !/mancuerna/.test(normalizedName)) return 'cable-lateral-raise';
    if (/aduccion|aductores/.test(normalizedName) && /polea/.test(normalizedName)) return 'cable-hip-adduction';
    if (/abduccion/.test(normalizedName) && /polea/.test(normalizedName)) return 'cable-hip-abduction';
    if (/press/.test(normalizedName) && /hombro|militar/.test(normalizedName) && /mancuerna/.test(normalizedName)) return 'dumbbell-shoulder-press';
    const preciseName = String(exercise?.name || '').toLowerCase();
    if (/encogimiento|shrug/.test(preciseName)) return 'dumbbell-shrug';
    if (/curl.*femoral.*sentado/.test(preciseName) && !preciseName.includes('tumbado')) return 'seated-hamstring-curl';
    if (/talones.*sentado/.test(preciseName)) return 'seated-calf-raise';
    if (/peso muerto.*mancuerna/.test(preciseName)) return 'dumbbell-romanian-deadlift';
    if (exercise && exercise.spriteType && exercise.spriteType !== 'auto') {
      const normalizedKey = String(exercise.spriteType).replace(/_/g, '-');
      if (EXERCISE_SPRITE_CATALOG[normalizedKey]) {
        return normalizedKey;
      }
      if (EXERCISE_SPRITE_CATALOG[exercise.spriteType]) {
        return exercise.spriteType;
      }
    }

    const id = ((exercise && exercise.id) || '').toLowerCase();
    const name = ((exercise && exercise.name) || '').toLowerCase();
    const muscle = ((exercise && exercise.muscle) || '').toLowerCase();
    const text = `${id} ${name} ${muscle}`;
    if (id.includes('trapecio') || /encogimiento|shrug/.test(name)) return 'dumbbell-shrug';

    // 1. Espalda
    if (id.includes('remo') || name.includes('remo')) return 'seated-cable-row';
    if (id.includes('pullover') || id.includes('pull-over') || name.includes('pull-over') || name.includes('pullover')) return 'cable-pullover';
    if (id.includes('polea-estrecho') || name.includes('agarre estrecho') || name.includes('triángulo')) return 'pulley-narrow-back';
    if (id.includes('maquina-amplio') || name.includes('agarre amplio') || name.includes('dominada') || name.includes('jalón')) return 'machine-wide-back';

    // 2. Bíceps y Antebrazo
    if (id.includes('martillo') || name.includes('martillo') || name.includes('braquial') || name.includes('neutro')) return 'hammer-curl';
    if (id.includes('biceps') || name.includes('bíceps') || name.includes('biceps') || name.includes('curl de brazo') || name.includes('predicador')) return 'cable-bicep-curl';

    // 3. Pecho
    if (/press.*inclinad|pecho.*inclinad|clavicular/.test(name) || id.includes('press-inclinado')) return 'incline-chest-press';
    if (id.includes('pec-deck') || name.includes('pec deck') || name.includes('apertura') || name.includes('contractora') || name.includes('mariposa')) return 'pec-deck-fly';
    if (id.includes('cruces') || name.includes('cruces') || name.includes('crossover')) return 'cable-crossover';
    if (id.includes('fondos') || name.includes('fondos') || name.includes('dip')) return 'machine-dips';
    if (name.includes('pecho') || name.includes('banca') || muscle.includes('pectoral')) return 'chest-press';

    // 4. Tríceps
    if (id.includes('tras-nuca') || name.includes('sobre la cabeza') || name.includes('tras nuca') || name.includes('francés')) return 'tricep-overhead';
    if (id.includes('fondos') || name.includes('fondos') || name.includes('dip')) return 'machine-dips';
    if (name.includes('tríceps') || name.includes('triceps') || name.includes('pushdown')) return 'tricep-pushdown';

    // 5. Piernas y Glúteos
    if (id.includes('hip-thrust') || name.includes('hip thrust') || name.includes('puente de glúteo') || name.includes('empuje de cadera')) return 'hip-thrust';
    if (id.includes('peso-muerto') || name.includes('peso muerto') || name.includes('rumano') || name.includes('buenos días') || name.includes('rdl') || name.includes('deadlift')) return 'romanian-deadlift';
    if (id.includes('extension-cuadriceps') || name.includes('extensión de cuádriceps') || name.includes('silla de cuádriceps') || name.includes('leg extension')) return 'quad-extension';
    if (id.includes('curl-femoral') || name.includes('curl femoral') || name.includes('femoral') || name.includes('isquiotibial') || name.includes('leg curl') || name.includes('hamstring')) return 'hamstring-curl';
    if (id.includes('sentadilla') || name.includes('sentadilla') || name.includes('hack') || name.includes('goblet') || name.includes('zancada') || name.includes('búlgara') || name.includes('squat')) return 'hack-squat';
    if (id.includes('aductores') || name.includes('aductores') || name.includes('aducción') || name.includes('adductor') || name.includes('adduccion')) return 'hip-adductor';
    if (id.includes('abduccion') || name.includes('abducción') || name.includes('abductora') || name.includes('abductor') || name.includes('abduction')) return 'hip-abductor';
    if (id.includes('talones') || id.includes('gemelos') || name.includes('talones') || name.includes('gemelos') || name.includes('pantorrilla') || name.includes('sóleo') || name.includes('soleo') || name.includes('calf')) return 'calf-raise';
    if (id.includes('prensa') || name.includes('prensa') || name.includes('leg press')) return 'leg-press';

    // 6. Hombros, Trapecio y Core
    if (id.includes('laterales') || name.includes('laterales') || name.includes('elevación lateral')) return 'lateral-raise';
    if (id.includes('face-pull') || name.includes('face pull')) return 'face-pull';
    if (id.includes('pajaros') || id.includes('trapecio') || name.includes('posteriores') || name.includes('rear delt') || name.includes('encogimiento') || name.includes('trapecio')) return 'rear-delt-shrugs';
    if (id.includes('crunch') || name.includes('crunch') || name.includes('abdomen') || name.includes('abdominal') || name.includes('plancha') || text.includes('core')) return 'cable-crunch-abs';
    if (text.includes('espalda') || text.includes('dorsal')) return 'pulley-narrow-back';

    if (/press.*(?:hombro|militar)|shoulder press/.test(name)) return 'shoulder-press';
    return null;
  }

  // Mapeo de spritesheets rasterizados para cada ejercicio (Sin SVGs de animación)
  function getExerciseSpriteInfo(exercise, gender = 'male') {
    // Las alternativas heredaban el sprite del músculo aunque cambiara la máquina o el gesto.
    const alternative = exercise?.categoryType || exercise?.isSwappedAlternative;
    const type = detectExerciseAnimationType(alternative
      ? { name: exercise.name, equipment: exercise.equipment } : exercise);
    const info = EXERCISE_SPRITE_CATALOG[type];
    const equipment = String(exercise?.equipment || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const equipmentPatterns = {
      'pulley-narrow-back': /polea|cable/, 'machine-wide-back': /maquina|hammer|guiada/,
      'seated-cable-row': /polea|cable/, 'cable-pullover': /polea|cable/,
      'cable-bicep-curl': /polea|cable/, 'hammer-curl': /mancuerna/,
      'chest-press': /maquina|convergente|guiada/, 'incline-chest-press': /mancuerna/,
      'pec-deck-fly': /pec deck|maquina|contractora/, 'cable-crossover': /polea|cable/,
      'tricep-pushdown': /polea|cable/, 'tricep-overhead': /polea|cable/,
      'machine-dips': /maquina/, 'leg-press': /prensa/,
      'quad-extension': /maquina|silla/, 'hamstring-curl': /maquina/,
      'hack-squat': /hack/, 'calf-raise': /maquina/,
      'hip-thrust': /smith|multipower/, 'romanian-deadlift': /barra/,
      'hip-adductor': /maquina/, 'hip-abductor': /maquina/,
      'shoulder-press': /maquina/, 'lateral-raise': /mancuerna/,
      'face-pull': /polea|cable/, 'rear-delt-shrugs': /maquina|pec deck/,
      'cable-crunch-abs': /polea|cable/, 'dumbbell-shrug': /mancuerna/,
      'seated-hamstring-curl': /maquina/, 'seated-calf-raise': /maquina/,
      'dumbbell-romanian-deadlift': /mancuerna/,
      'wide-cable-pulldown': /polea|cable/, 'dumbbell-row': /mancuerna/,
      'dumbbell-pullover': /mancuerna/, 'preacher-machine-curl': /maquina|scott|predicador/,
      'dumbbell-bench-press': /mancuerna/, 'goblet-squat': /mancuerna/,
      'dumbbell-lunge': /mancuerna/, 'cable-lateral-raise': /polea|cable/,
      'cable-pull-through': /polea|cable/, 'cable-hip-adduction': /polea|cable/,
      'cable-hip-abduction': /polea|cable/, 'dumbbell-shoulder-press': /mancuerna/
    };
    const preciseDefinition = ALTERNATIVE_MEDIA_DEFINITIONS.find(entry => entry.spriteType === type);
    if (preciseDefinition) equipmentPatterns[type] = preciseDefinition.category === 'cable' ? /polea|cable/ : preciseDefinition.category === 'machine' ? /maquina|prensa/ : /mancuerna|barra|banco|escalon/;
    const unsupportedVariant = alternative && (
      !equipmentPatterns[type]?.test(equipment) ||
      !preciseDefinition && /zancada cruzada|bulgara|buenos dias|colgado|arnold|cruces invertidos/i.test(
        String(exercise.name).normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
    );
    return info && !unsupportedVariant ? { ...info, spriteUrl: getSpriteAssetUrl(info.spriteUrl, gender) } : {
      spriteUrl: '', row: 'single', cssModifier: 'sprite-unavailable',
      label: 'Sin referencia visual para esta variante', title: exercise?.name || 'Ejercicio'
    };
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  // Genera el contenedor de imagen/sprite rasterizado del ejercicio (Cero SVGs y sin texto superpuesto sobre la imagen)
  function renderExerciseSprite(exercise, gender = 'male') {
    const info = getExerciseSpriteInfo(exercise, gender);

    return `
      <div class="exercise-sprite-box ${info.cssModifier}" data-sprite-type="${detectExerciseAnimationType(exercise)}" role="button" tabindex="0" title="Toca para abrir el Visor Técnico de 3 Fases" aria-label="Demostración visual del ejercicio ${escapeHtml(exercise?.name || 'Ejercicio')}. Toca para ampliar las 3 fases">
        <div class="exercise-sprite-frame" style="background-image: ${info.spriteUrl ? `url('${info.spriteUrl}')` : 'none'};"></div>
      </div>
    `.trim();
  }

  // Compatibilidad hacia atrás (retorna el componente de imagen/sprite rasterizado sin SVGs)
  function renderExerciseIllustrationSVG(exercise, gender = 'male') {
    return renderExerciseSprite(exercise, gender);
  }

  // Determina qué zonas anatómicas se iluminan según el día seleccionado y los músculos trabajados
  function getActiveAnatomyZones(day) {
    if (!day || !day.exercises || day.exercises.length === 0) {
      return {
        lats: false, traps: false, biceps: false, chest: false,
        triceps: false, shoulders: false, core: false, quads: false,
        glutesHams: false, calves: false
      };
    }

    const dayGroup = (day.muscleGroup || '').toLowerCase();
    const dayTitle = (day.title || '').toLowerCase();
    const muscles = (day.exercises || []).map(e => (e.muscle || '').toLowerCase());

    const hasMuscle = (regex) => muscles.some(m => regex.test(m));

    // 1. Bíceps Braquial (Brazos) - Excluir bíceps femoral (pierna)
    const biceps = hasMuscle(/\b(b[ií]ceps\s+(?!femoral)|braquial)\b/i) ||
      (/\b(b[ií]ceps\b(?!.*femoral)|brazos)\b/i.test(dayGroup) && !dayGroup.includes('pierna'));

    // 2. Tríceps (Brazos)
    const triceps = hasMuscle(/\btr[ií]ceps\b/i) || dayGroup.includes('tríceps') || dayGroup.includes('triceps');

    // 3. Pectoral / Pecho (Excluir notas de mancuerna al pecho en sentadillas)
    const chest = hasMuscle(/\b(pecho|pectoral)\b/i) || dayGroup.includes('pecho') || dayGroup.includes('pectoral');

    // 4. Dorsal / Espalda
    const lats = hasMuscle(/\b(espalda|dorsal|romboides|redondo)\b/i) || dayGroup.includes('espalda') || dayGroup.includes('dorsal');

    // 5. Deltoides / Hombros
    const shoulders = hasMuscle(/\b(hombro|deltoides)\b/i) || dayGroup.includes('hombro') || dayGroup.includes('deltoides');

    // 6. Trapecio y Espalda Alta
    const traps = hasMuscle(/\btrapecio\b/i) || dayGroup.includes('trapecio');

    // 7. Core y Abdomen (solo si es grupo muscular primario trabajado)
    const core = hasMuscle(/\b(abdomen|abdominal|recto\s+abdominal|oblicuos)\b/i) ||
      dayGroup.includes('abdomen') || dayTitle.includes('core');

    // 8. Cuádriceps (Pierna Anterior)
    const quads = hasMuscle(/\b(cu[aá]driceps|vasto|recto\s+femoral|aductores)\b/i) ||
      dayGroup.includes('cuádriceps') || dayGroup.includes('pierna');

    // 9. Glúteo y Femoral (Isquiotibiales / Bíceps Femoral)
    const glutesHams = hasMuscle(/\b(femoral|isquiotibial|gl[uú]teo|abductor)\b/i) ||
      dayGroup.includes('glúteo') || dayGroup.includes('femoral');

    // 10. Gemelos y Sóleo (Pantorrilla)
    const calves = hasMuscle(/\b(gemelos|s[oó]leo|pantorrilla|gastrocnemio|talones)\b/i) ||
      dayGroup.includes('gemelos') || dayGroup.includes('pantorrilla');

    return {
      lats,
      traps,
      biceps,
      chest,
      triceps,
      shoulders,
      core,
      quads,
      glutesHams,
      calves
    };
  }

  // Renderiza el Mapa Anatómico Corporal Dual 100% Rasterizado + Hotspots CSS (Cero SVGs en todo el DOM)
  function renderAnatomyMapSVG(day) {
    const z = getActiveAnatomyZones(day);
    const activeLabels = [];
    if (z.lats) activeLabels.push('Dorsal / Espalda');
    if (z.traps) activeLabels.push('Trapecio');
    if (z.biceps) activeLabels.push('Bíceps Braquial');
    if (z.chest) activeLabels.push('Pectoral');
    if (z.triceps) activeLabels.push('Tríceps');
    if (z.shoulders) activeLabels.push('Deltoides');
    if (z.core) activeLabels.push('Core / Abdomen');
    if (z.quads) activeLabels.push('Cuádriceps');
    if (z.glutesHams) activeLabels.push('Glúteo / Femoral');
    if (z.calves) activeLabels.push('Gemelos / Sóleo');

    const dotClass = flag => (flag ? 'anatomy-hotspot is-active' : 'anatomy-hotspot');

    return `
      <div class="anatomy-raster-card" role="img" aria-label="Mapa anatómico corporal frontal y dorsal de músculos activos">
        <div class="anatomy-raster-stage">
          <img src="assets/sprites/anatomy_body_map.jpg" alt="Mapa Anatómico Frontal y Dorsal" class="anatomy-raster-img" loading="eager">
          <!-- Hotspots Vista Frontal (Izquierda centrado en ~25% X) -->
          <span class="${dotClass(z.shoulders)}" style="left: 17%; top: 29%;" title="Deltoides Frontal"></span>
          <span class="${dotClass(z.shoulders)}" style="left: 33%; top: 29%;" title="Deltoides Frontal"></span>
          <span class="${dotClass(z.chest)}" style="left: 21%; top: 33%;" title="Pectoral Mayor"></span>
          <span class="${dotClass(z.chest)}" style="left: 29%; top: 33%;" title="Pectoral Mayor"></span>
          <span class="${dotClass(z.biceps)}" style="left: 14%; top: 38%;" title="Bíceps Braquial"></span>
          <span class="${dotClass(z.biceps)}" style="left: 36%; top: 38%;" title="Bíceps Braquial"></span>
          <span class="${dotClass(z.core)}" style="left: 25%; top: 43%;" title="Core y Recto Abdominal"></span>
          <span class="${dotClass(z.quads)}" style="left: 21%; top: 62%;" title="Cuádriceps"></span>
          <span class="${dotClass(z.quads)}" style="left: 29%; top: 62%;" title="Cuádriceps"></span>
          <!-- Hotspots Vista Posterior / Dorsal (Derecha centrado en ~75% X) -->
          <span class="${dotClass(z.traps)}" style="left: 75%; top: 24%;" title="Trapecio y Espalda Alta"></span>
          <span class="${dotClass(z.shoulders)}" style="left: 67%; top: 29%;" title="Deltoides Posterior"></span>
          <span class="${dotClass(z.shoulders)}" style="left: 83%; top: 29%;" title="Deltoides Posterior"></span>
          <span class="${dotClass(z.lats)}" style="left: 70%; top: 36%;" title="Dorsal Ancho"></span>
          <span class="${dotClass(z.lats)}" style="left: 80%; top: 36%;" title="Dorsal Ancho"></span>
          <span class="${dotClass(z.triceps)}" style="left: 64%; top: 39%;" title="Tríceps"></span>
          <span class="${dotClass(z.triceps)}" style="left: 86%; top: 39%;" title="Tríceps"></span>
          <span class="${dotClass(z.glutesHams)}" style="left: 72%; top: 52%;" title="Glúteo Mayor"></span>
          <span class="${dotClass(z.glutesHams)}" style="left: 78%; top: 52%;" title="Glúteo Mayor"></span>
          <span class="${dotClass(z.glutesHams)}" style="left: 71%; top: 64%;" title="Isquiotibiales / Femoral"></span>
          <span class="${dotClass(z.glutesHams)}" style="left: 79%; top: 64%;" title="Isquiotibiales / Femoral"></span>
          <span class="${dotClass(z.calves)}" style="left: 71%; top: 80%;" title="Gemelos y Sóleo"></span>
          <span class="${dotClass(z.calves)}" style="left: 79%; top: 80%;" title="Gemelos y Sóleo"></span>
        </div>
        <div class="anatomy-active-tags">
          ${
            activeLabels.length > 0
              ? activeLabels.map(l => `<span class="muscle-zone is-active">${l}</span>`).join('')
              : '<span class="muscle-zone">Recuperación Activa</span>'
          }
        </div>
      </div>
    `.trim();
  }

  // Epley requiere una carga conocida en kg; un nivel de máquina no define un peso.
  function calculateE1RM(loadType, loadValue, reps) {
    if (loadType !== 'kg' || !Number.isFinite(Number(loadValue)) || Number(loadValue) < 0) return null;
    const r = Math.max(1, Number(reps) || 12);
    const val = Number(loadValue) || 0;
    const effectiveKg = val;
    return Math.round(effectiveKg * (1 + r / 30) * 10) / 10;
  }

  // Genera el protocolo de calentamiento articular de 5 minutos adaptado al grupo muscular del día
  function getWarmupProtocolForDay(day) {
    const text = `${day?.title || ''} ${day?.muscleGroup || ''}`.toLowerCase();
    if (text.includes('espalda') || text.includes('bíceps') || text.includes('tracción')) {
      return [
        { id: 'w1', label: 'Deslizamientos escapulares en pared (2 × 15 reps)', duration: '60s' },
        { id: 'w2', label: 'Dislocaciones de hombro con banda o bastón suave', duration: '60s' },
        { id: 'w3', label: 'Serie de aproximación en polea alta al 40% (15 reps fluidas)', duration: '90s' },
        { id: 'w4', label: 'Flexión suave de codos sin carga (2 × 15 reps)', duration: '60s' }
      ];
    }
    if (text.includes('pecho') || text.includes('tríceps') || text.includes('empuje')) {
      return [
        { id: 'w1', label: 'Rotación externa de manguito rotador en polea o banda (2 × 15)', duration: '75s' },
        { id: 'w2', label: 'Aperturas dinámicas de pectoral y retracción escapular', duration: '60s' },
        { id: 'w3', label: 'Extensión suave de codos en cuerda para lubricar tríceps', duration: '60s' },
        { id: 'w4', label: 'Serie de aproximación en máquina de pecho al 40% (15 reps)', duration: '90s' }
      ];
    }
    if (text.includes('pierna') || text.includes('cuádriceps') || text.includes('glúteo') || text.includes('femoral')) {
      return [
        { id: 'w1', label: 'Movilidad dinámica de cadera 90/90 y flexores pélvicos', duration: '75s' },
        { id: 'w2', label: 'Dorsiflexión de tobillo contra pared y activación tibial', duration: '60s' },
        { id: 'w3', label: 'Puente de glúteo isométrico en suelo (2 × 12 reps)', duration: '75s' },
        { id: 'w4', label: 'Serie de aproximación en prensa / máquina al 40% (15 reps)', duration: '90s' }
      ];
    }
    return [
      { id: 'w1', label: 'Círculos suaves de hombros', duration: '60s' },
      { id: 'w2', label: 'Activación de core (Plancha en antebrazos 2 × 30s)', duration: '75s' },
      { id: 'w3', label: 'Y-T-W escapular sin peso para deltoides posterior', duration: '75s' },
      { id: 'w4', label: 'Serie de aproximación ligera en el primer ejercicio (15 reps)', duration: '90s' }
    ];
  }

  // Calcula tonelaje estimado y métricas estadísticas de toda la semana
  function computeAnalytics(schedule, daysOrder) {
    const perDay = [];
    const muscleMap = {
      'Espalda y Dorsal': { sets: 0, completedSets: 0, color: '#10b981' },
      'Bíceps y Tríceps': { sets: 0, completedSets: 0, color: '#06b6d4' },
      'Pecho y Hombro': { sets: 0, completedSets: 0, color: '#3b82f6' },
      'Pierna y Glúteo': { sets: 0, completedSets: 0, color: '#f59e0b' },
      'Core y Trapecio': { sets: 0, completedSets: 0, color: '#a855f7' }
    };

    let totalWeeklyVolumeKg = 0;
    let completedWeeklyVolumeKg = 0;
    let totalRepsPlanned = 0;
    let totalRepsDone = 0;

    for (const dayKey of daysOrder) {
      const day = schedule[dayKey];
      let dayPlannedSets = 0;
      let dayDoneSets = 0;
      let dayPlannedKg = 0;
      let dayDoneKg = 0;

      for (const ex of day.exercises || []) {
        const sets = Number(ex.sets) || 4;
        const reps = Number(ex.reps) || 12;
        const doneCount = (ex.completedSets || []).filter(Boolean).length;
        // Solo cargas expresadas en kg: no convertir niveles ni asumir peso corporal.
        const effectiveKg = ex.loadType === 'kg' ? Math.max(0, Number(ex.loadValue) || 0) : 0;

        const exPlannedVolume = Math.round(sets * reps * effectiveKg);
        const exDoneVolume = Math.round(doneCount * reps * effectiveKg);

        dayPlannedSets += sets;
        dayDoneSets += doneCount;
        dayPlannedKg += exPlannedVolume;
        dayDoneKg += exDoneVolume;

        totalWeeklyVolumeKg += exPlannedVolume;
        completedWeeklyVolumeKg += exDoneVolume;
        totalRepsPlanned += sets * reps;
        totalRepsDone += doneCount * reps;

        const m = `${ex.name} ${ex.muscle}`.toLowerCase();
        if (m.includes('espalda') || m.includes('dorsal') || m.includes('romboides')) {
          muscleMap['Espalda y Dorsal'].sets += sets;
          muscleMap['Espalda y Dorsal'].completedSets += doneCount;
        } else if (m.includes('bíceps') || m.includes('biceps') || m.includes('tríceps') || m.includes('triceps') || m.includes('braquial')) {
          muscleMap['Bíceps y Tríceps'].sets += sets;
          muscleMap['Bíceps y Tríceps'].completedSets += doneCount;
        } else if (m.includes('pecho') || m.includes('pectoral') || m.includes('hombro') || m.includes('deltoides')) {
          muscleMap['Pecho y Hombro'].sets += sets;
          muscleMap['Pecho y Hombro'].completedSets += doneCount;
        } else if (m.includes('cuádriceps') || m.includes('femoral') || m.includes('glúteo') || m.includes('prensa') || m.includes('gemelos') || m.includes('sóleo') || m.includes('aductores')) {
          muscleMap['Pierna y Glúteo'].sets += sets;
          muscleMap['Pierna y Glúteo'].completedSets += doneCount;
        } else {
          muscleMap['Core y Trapecio'].sets += sets;
          muscleMap['Core y Trapecio'].completedSets += doneCount;
        }
      }

      perDay.push({
        id: dayKey,
        shortName: day.shortName,
        dayName: day.dayName,
        title: day.title,
        plannedSets: dayPlannedSets,
        doneSets: dayDoneSets,
        plannedKg: dayPlannedKg,
        doneKg: dayDoneKg,
        status: day.status
      });
    }

    return {
      perDay,
      muscleMap,
      totalWeeklyVolumeKg,
      completedWeeklyVolumeKg,
      totalRepsPlanned,
      totalRepsDone,
      estimatedKcal: Math.round(totalRepsDone * 1.45)
    };
  }

  // Calculadora de Discos por lado (Estándar Olímpico / Gimnasio)
  function calculatePlateBreakdown(targetWeightKg, barWeightKg = 20) {
    const total = Math.max(0, Number(targetWeightKg) || 0);
    const bar = Math.max(0, Number(barWeightKg) || 0);
    const netLoad = Math.max(0, total - bar);
    let remainingPerSide = netLoad / 2;

    const standardPlates = [
      { weight: 25, color: '#ef4444', label: '25 kg' },
      { weight: 20, color: '#3b82f6', label: '20 kg' },
      { weight: 15, color: '#eab308', label: '15 kg' },
      { weight: 10, color: '#10b981', label: '10 kg' },
      { weight: 5, color: '#f8fafc', label: '5 kg' },
      { weight: 2.5, color: '#a855f7', label: '2.5 kg' },
      { weight: 1.25, color: '#64748b', label: '1.25 kg' }
    ];

    const platesPerSide = [];
    for (const p of standardPlates) {
      const count = Math.floor((remainingPerSide + 0.001) / p.weight);
      if (count > 0) {
        platesPerSide.push({ ...p, count });
        remainingPerSide = Number((remainingPerSide - count * p.weight).toFixed(2));
      }
    }

    const perSideLoadedKg = platesPerSide.reduce((sum, plate) => sum + plate.weight * plate.count, 0);
    const achievedTotalKg = bar + 2 * perSideLoadedKg;
    return {
      perSideLoadedKg,
      achievedTotalKg,
      shortfallKg: Math.max(0, Number((total - achievedTotalKg).toFixed(2))),
      totalKg: total,
      barKg: bar,
      perSideKg: Number((netLoad / 2).toFixed(2)),
      platesPerSide,
      remainderKg: remainingPerSide
    };
  }

  // Zonas de porcentaje sobre el 1RM para hipertrofia y fuerza
  function calculate1RMZones(e1rmKg) {
    const base = Math.max(0, Number(e1rmKg) || 0);
    return [
      { pct: 100, reps: '1 rep (Máximo)', weightKg: Math.round(base * 10) / 10, zone: 'Fuerza Máxima' },
      { pct: 85, reps: '5–6 reps', weightKg: Math.round(base * 0.85 * 10) / 10, zone: 'Fuerza / Tensión' },
      { pct: 75, reps: '8–10 reps', weightKg: Math.round(base * 0.75 * 10) / 10, zone: 'Hipertrofia Pesada' },
      { pct: 70, reps: '12 reps (Tu Estándar)', weightKg: Math.round(base * 0.70 * 10) / 10, zone: 'Hipertrofia Óptima 4×12' },
      { pct: 60, reps: '15–18 reps', weightKg: Math.round(base * 0.60 * 10) / 10, zone: 'Bombeo / Resistencia' }
    ];
  }

  // Modos Avanzados de Serie (Normal, Dropset, Superserie, Rest-Pause) y RIR
  const SET_MODE_CATALOG = {
    normal: {
      id: 'normal',
      title: 'Serie Estándar (Normal 4×12)',
      label: 'Estándar 4×12',
      badge: '🎯 Serie Normal',
      css: 'mode-normal',
      restSeconds: 75,
      howToExecute: 'Realiza 12 repeticiones completas manteniendo ritmo controlado y técnica estricta (3s fase excéntrica, 1s subida). Repite en las 4 series.',
      howToRest: 'Descanso completo (75 segundos) entre series para recuperación neuromuscular y reposición óptima de fosfágenos (ATP/CP).'
    },
    dropset: {
      id: 'dropset',
      title: 'Dropset Final (Serie Descendente)',
      label: 'Dropset en última serie (-25% peso al fallo)',
      badge: '🔥 Dropset Final',
      css: 'mode-dropset',
      restSeconds: 45,
      howToExecute: 'En la última serie, llega al fallo técnico (RIR 0). Sin descansar, reduce inmediatamente el peso un 20–30% y saca tantas repeticiones suplementarias como puedas hasta volver al fallo.',
      howToRest: 'Descanso metabólico reducido (45 segundos) para sostener una alta congestión muscular y estrés sarcoplasmático.'
    },
    superserie: {
      id: 'superserie',
      title: 'Superserie / Biserie',
      label: 'Superserie sin descanso intermedio',
      badge: '⚡ Superserie',
      css: 'mode-superset',
      restSeconds: 90,
      howToExecute: 'Ejecuta las repeticiones de este ejercicio e inmediatamente, sin pausa ni soltar la concentración, pasa a realizar el ejercicio antagonista o complementario.',
      howToRest: 'Descanso extendido (90 segundos) tras completar ambos ejercicios combinados. No hay descanso intermedio entre ellos.'
    },
    superset: {
      id: 'superset',
      title: 'Superserie / Biserie',
      label: 'Superserie sin descanso intermedio',
      badge: '⚡ Superserie',
      css: 'mode-superset',
      restSeconds: 90,
      howToExecute: 'Ejecuta las repeticiones de este ejercicio e inmediatamente, sin pausa ni soltar la concentración, pasa a realizar el ejercicio antagonista o complementario.',
      howToRest: 'Descanso extendido (90 segundos) tras completar ambos ejercicios combinados. No hay descanso intermedio entre ellos.'
    },
    restpause: {
      id: 'restpause',
      title: 'Rest-Pause (Pausa y Reanudación)',
      label: 'Rest-Pause (12 reps + 15s + 4 reps extra)',
      badge: '⏸️ Rest-Pause',
      css: 'mode-restpause',
      restSeconds: 20,
      howToExecute: 'Lleva la serie principal al fallo o RIR 1 con carga pesada. Suelta la carga y descansa solo 10 a 15 segundos respirando profundo. Vuelve a tomar el mismo peso y saca 3 a 5 repeticiones de remate.',
      howToRest: 'Micro-descanso intra-serie de 20 segundos (y descanso estándar de 75s al concluir el bloque Rest-Pause).'
    }
  };

  const RIR_ORDER = ['RIR 2', 'RIR 1', 'RIR 0 (Fallo)', 'RIR 3'];

  const RIR_CATALOG = {
    'RIR 2': {
      id: 'RIR 2',
      badge: '🎯 RIR 2',
      title: 'RIR 2 · Esfuerzo Óptimo e Hipertrofia Base',
      meaning: 'Terminas la serie sabiendo con certeza que podrías haber realizado exactamente 2 repeticiones más antes del fallo con buena técnica.',
      application: 'Estándar recomendado para tus 4×12. Maximiza el crecimiento muscular manteniendo la fatiga residual controlada.'
    },
    'RIR 1': {
      id: 'RIR 1',
      badge: '🔥 RIR 1',
      title: 'RIR 1 · Alta Intensidad / Serie Exigente',
      meaning: 'Te detienes quedando solo 1 repetición en reserva. La última repetición es visiblemente lenta y requiere máximo esfuerzo.',
      application: 'Excelente para la penúltima o última serie de ejercicios en máquina o polea cuando buscas una sobrecarga profunda.'
    },
    'RIR 0 (Fallo)': {
      id: 'RIR 0 (Fallo)',
      badge: '⚡ RIR 0 (Fallo)',
      title: 'RIR 0 · Fallo Muscular Técnico',
      meaning: 'No podrías completar una repetición concéntrica más manteniendo la técnica correcta. Agotamiento total de las fibras motoras.',
      application: 'Reservado para la última serie del ejercicio o Dropsets. No abusar para no comprometer la recuperación de la semana.'
    },
    'RIR 3': {
      id: 'RIR 3',
      badge: '🛡️ RIR 3',
      title: 'RIR 3 · Intensidad Moderada / Control',
      meaning: 'Te detienes dejando 3 repeticiones en el tanque. Muy cómodo y con control motor perfecto.',
      application: 'Ideal para semanas de descarga (deload), series de calentamiento/aproximación o ante fatiga acumulada.'
    }
  };

  const WORKOUT_TEMPLATES = {
    default_ppl: {
      id: 'default_ppl',
      name: 'PPL × 2 Clásico (Tracción / Empuje / Pierna)',
      description: 'Distribución original Lunes a Sábado con tus marcas base intactas en Lunes (Nivel 6, 20 kg, 10 kg, 4×12).'
    },
    torso_pierna: {
      id: 'torso_pierna',
      name: 'Torso / Pierna + Especialización Espalda y Brazos',
      description: 'Agrupa Torso y Pierna de Lunes a Jueves, dejando Viernes y Sábado para énfasis intensivo en Espalda, Bíceps, Hombros y Core.'
    },
    densidad_poleas: {
      id: 'densidad_poleas',
      name: 'Alta Densidad en Poleas y Máquinas (Superseries & Dropsets)',
      description: 'Activa automáticamente biseries, dropsets en polea y RIR 1–2 en los ejercicios clave de la semana para máxima hipertrofia en menos tiempo.',
      dayOverrides: {
        lunes: { defaultSetMode: 'dropset', defaultRir: 'RIR 1' },
        martes: { defaultSetMode: 'superserie', defaultRir: 'RIR 1' },
        jueves: { defaultSetMode: 'dropset', defaultRir: 'RIR 1' },
        viernes: { defaultSetMode: 'superserie', defaultRir: 'RIR 1' }
      }
    }
  };

  // Módulo Master 1: Calculadora de Nutrición Deportiva, Macros e Hidratación
  function calculateNutritionPlan(weightKg = 74.5, goalKey = 'hipertrofia', workoutMinutes = 60) {
    const w = Math.max(40, Math.min(180, Number(weightKg) || 74.5));
    const baseTdee = Math.round(w * 31 + (Number(workoutMinutes) || 60) * 5.2);

    const goals = {
      hipertrofia: {
        id: 'hipertrofia',
        label: 'Volumen Limpio / Hipertrofia (+320 kcal)',
        kcalDelta: 320,
        proteinPerKg: 2.2,
        fatPerKg: 0.95,
        preWorkoutTip: '40g Avena o Plátano + 25g Whey 45 min antes de entrenar',
        postWorkoutTip: '30-35g Proteína + 60g Carbohidratos rápidos + 5g Creatina Monohidrato'
      },
      definicion: {
        id: 'definicion',
        label: 'Definición Muscular / Déficit (-400 kcal)',
        kcalDelta: -400,
        proteinPerKg: 2.4,
        fatPerKg: 0.85,
        preWorkoutTip: 'Café negro / Pre-entreno + 20g Proteína aislada + electrolitos',
        postWorkoutTip: '35g Proteína magra + vegetales verdes + 40g arroz/papa cocida + 5g Creatina'
      },
      mantenimiento: {
        id: 'mantenimiento',
        label: 'Recomposición Corporal / Mantenimiento (Normocalórico)',
        kcalDelta: 0,
        proteinPerKg: 2.1,
        fatPerKg: 0.9,
        preWorkoutTip: 'Fruta mediana + 25g Proteína 45 min antes de la sesión',
        postWorkoutTip: '30g Proteína + 45g Carbohidratos complejos + 5g Creatina'
      }
    };

    const cfg = goals[goalKey] || goals.hipertrofia;
    const targetKcal = Math.max(1400, baseTdee + cfg.kcalDelta);
    const proteinGrams = Math.round(w * cfg.proteinPerKg);
    const fatGrams = Math.round(w * cfg.fatPerKg);
    const proteinKcal = proteinGrams * 4;
    const fatKcal = fatGrams * 9;
    const carbsGrams = Math.max(80, Math.round((targetKcal - proteinKcal - fatKcal) / 4));
    const targetWaterMl = Math.round(w * 40 + 500); // Base 40ml/kg + 500ml intra-entreno

    return {
      weightKg: w,
      goalKey: cfg.id,
      goalLabel: cfg.label,
      targetKcal,
      proteinGrams,
      carbsGrams,
      fatGrams,
      targetWaterMl,
      preWorkoutTip: cfg.preWorkoutTip,
      postWorkoutTip: cfg.postWorkoutTip
    };
  }

  // Módulo Master 2: Sustitución Inteligente de Ejercicios ("Máquina Ocupada")
  const EXERCISE_ALTERNATIVES_MAP = {
    back_pulldown_narrow: {
      altName: 'Dominadas Asistidas o Jalón Unilateral en Polea',
      altEquipment: 'Máquina Asistida / Polea Alta',
      altSpriteType: 'cable-pullover',
      altNote: 'Alternativa biomecánica de tracción vertical con énfasis en dorsal inferior. Mantén 4×12.'
    },
    back_machine_wide: {
      altName: 'Remo en Máquina Convergente Agarre Prono Amplio',
      altEquipment: 'Máquina Hammer / Polea',
      altSpriteType: 'seated-cable-row',
      altNote: 'Alternativa directa cuando la máquina de espalda amplia está ocupada. Codos abiertos a 60°.'
    },
    back_row_seated: {
      altName: 'Remo con Mancuerna a Una Mano (Serrucho) o Remo en Punta',
      altEquipment: 'Mancuerna / Banco Plano',
      altSpriteType: 'machine-wide-back',
      altNote: 'Excelente sustituto libre para densidad de romboides y dorsal medio en 4×12.'
    },
    back_pullover: {
      altName: 'Pull-Over con Mancuerna en Banco Plano',
      altEquipment: 'Mancuerna + Banco',
      altSpriteType: 'pulley-narrow-back',
      altNote: 'Estiramiento profundo del dorsal ancho manteniendo codos semirrígidos.'
    },
    bicep_curl: {
      altName: 'Curl de Bíceps Alterno con Mancuernas o Barra Z',
      altEquipment: 'Mancuernas / Barra Z',
      altSpriteType: 'hammer-curl',
      altNote: 'Sustituto ideal si la polea baja está ocupada. Supina la muñeca al subir.'
    },
    bicep_hammer: {
      altName: 'Curl Martillo Cruzado con Mancuernas',
      altEquipment: 'Par de Mancuernas',
      altSpriteType: 'cable-bicep-curl',
      altNote: 'Ataca el braquial anterior y braquiorradial sin depender de la estación de poleas.'
    },
    chest_press: {
      altName: 'Press Plano con Mancuernas o Barra Olímpica',
      altEquipment: 'Banco Plano + Mancuernas',
      altSpriteType: 'incline-chest-press',
      altNote: 'Equivalente biomecánico de empuje horizontal con mayor rango de estabilización.'
    },
    chest_incline: {
      altName: 'Press Inclinado en Multipower (Smith) o Polea Baja',
      altEquipment: 'Multipower / Banco 30°',
      altSpriteType: 'chest-press',
      altNote: 'Enfocado en la porción clavicular (pecho superior) con tensión controlada.'
    },
    chest_pecdeck: {
      altName: 'Aperturas con Mancuernas en Banco Plano',
      altEquipment: 'Mancuernas + Banco',
      altSpriteType: 'cable-crossover',
      altNote: 'Aducción horizontal libre cuando el Pec Deck está ocupado.'
    },
    chest_crossover: {
      altName: 'Fondos Inclinados o Aperturas en Máquina Contractora',
      altEquipment: 'Paralelas / Pec Deck',
      altSpriteType: 'pec-deck-fly',
      altNote: 'Aísla las fibras esternales e inferiores del pectoral.'
    },
    tricep_pushdown: {
      altName: 'Press Francés con Barra Z o Mancuernas',
      altEquipment: 'Barra Z / Banco Plano',
      altSpriteType: 'tricep-overhead',
      altNote: 'Gran estímulo en las 3 cabezas del tríceps sin usar torre de polea.'
    },
    tricep_overhead: {
      altName: 'Extensión Copa con Mancuerna a Dos Manos Tras Nuca',
      altEquipment: 'Mancuerna en Banco 90°',
      altSpriteType: 'tricep-pushdown',
      altNote: 'Estiramiento máximo de la cabeza larga del tríceps.'
    },
    tricep_dips: {
      altName: 'Press Cerrado en Máquina o Banco Plano',
      altEquipment: 'Barra / Máquina Multipower',
      altSpriteType: 'tricep-pushdown',
      altNote: 'Empuje compuesto de tríceps con codos pegados al torso.'
    },
    leg_press: {
      altName: 'Sentadilla en Multipower (Smith) o Prensa Horizontal',
      altEquipment: 'Multipower / Máquina',
      altSpriteType: 'hack-squat',
      altNote: 'Sustituto directo de empuje bilateral de tren inferior.'
    },
    leg_hack_squat: {
      altName: 'Zancadas Búlgaras con Mancuernas o Prensa 45° Pies Bajos',
      altEquipment: 'Mancuernas + Banco',
      altSpriteType: 'leg-press',
      altNote: 'Enfoque dominante de rodilla y cuádriceps.'
    },
    leg_extension: {
      altName: 'Sentadilla Sissy Asistida o Paso Atrás (Step-Down)',
      altEquipment: 'Soporte / Mancuerna',
      altSpriteType: 'hack-squat',
      altNote: 'Aísla el recto femoral cuando el sillón de cuádriceps está ocupado.'
    },
    leg_curl: {
      altName: 'Curl Femoral con Deslizadores o Mancuerna entre Pies',
      altEquipment: 'Banco Plano + Mancuerna',
      altSpriteType: 'romanian-deadlift',
      altNote: 'Flexión de rodilla estricta para isquiotibiales.'
    },
    leg_hip_thrust: {
      altName: 'Puente de Glúteo en Suelo con Barra o Pull-Through en Polea',
      altEquipment: 'Barra con Almohadilla / Polea Baja',
      altSpriteType: 'hip-thrust',
      altNote: 'Extensión pura de cadera con pico de contracción máxima en glúteo mayor.'
    },
    leg_rdl: {
      altName: 'Buenos Días en Multipower o Hiperextensiones 45° con Disco',
      altEquipment: 'Banco 45° / Barra',
      altSpriteType: 'romanian-deadlift',
      altNote: 'Bisagra de cadera para cadena posterior (isquios y glúteos).'
    },
    leg_adductor: {
      altName: 'Aducción en Polea Baja con Tobillera o Sentadilla Sumo',
      altEquipment: 'Polea Baja + Tobillera / Mancuerna Pesada',
      altSpriteType: 'hip-adductor',
      altNote: 'Tensión constante en aductores de cadera y parte interna del muslo.'
    },
    leg_abductor: {
      altName: 'Abducción de Cadera en Polea Baja con Tobillera o Elásticos',
      altEquipment: 'Polea Baja + Tobillera',
      altSpriteType: 'hip-abductor',
      altNote: 'Aislamiento continuo en glúteo medio y menor sin usar la máquina sentada.'
    },
    leg_calves: {
      altName: 'Elevación de Gemelos Unilateral con Mancuerna en Escalón',
      altEquipment: 'Escalón + Mancuerna',
      altSpriteType: 'calf-raise',
      altNote: 'Pausa de 2 segundos abajo y 1 segundo en punta.'
    },
    shoulder_press: {
      altName: 'Press Arnold Sentado con Mancuernas',
      altEquipment: 'Banco 85° + Mancuernas',
      altSpriteType: 'shoulder-press',
      altNote: 'Recorrido completo de deltoides anterior y lateral.'
    },
    shoulder_lateral: {
      altName: 'Elevación Lateral con Mancuernas Sentado (Estricto)',
      altEquipment: 'Par de Mancuernas',
      altSpriteType: 'lateral-raise',
      altNote: 'Elimina el impulso lumbar aislando la cabeza lateral del hombro.'
    },
    shoulder_facepull: {
      altName: 'Pájaros con Mancuernas Pecho Apoyado en Banco Inclinado',
      altEquipment: 'Banco 30° + Mancuernas',
      altSpriteType: 'face-pull',
      altNote: 'Salud articular del manguito rotador y deltoides posterior.'
    },
    shoulder_reardelt: {
      altName: 'Encogimientos con Mancuernas + Remo al Mentón Agarre Ancho',
      altEquipment: 'Mancuernas / Barra Z',
      altSpriteType: 'rear-delt-shrugs',
      altNote: 'Estímulo directo de trapecio superior y deltoides posterior.'
    },
    core_crunch: {
      altName: 'Elevación de Piernas Colgado o en Silla Romana + Plancha',
      altEquipment: 'Silla Romana / Lastre',
      altSpriteType: 'cable-crunch-abs',
      altNote: 'Flexión pélvica para recto abdominal inferior y core.'
    }
  };

  // Módulo de Series y Repeticiones Dinámicas (6, 8, 10, 12, 15 y Pirámides)
  const REPS_PRESETS = [
    { key: 6, label: '6 reps (Fuerza)', scheme: 'fixed', restSeconds: 90, series: (sets) => Array(sets).fill(6) },
    { key: 8, label: '8 reps (Fuerza/Hipertrofia)', scheme: 'fixed', restSeconds: 90, series: (sets) => Array(sets).fill(8) },
    { key: 10, label: '10 reps (Tensión Media)', scheme: 'fixed', restSeconds: 75, series: (sets) => Array(sets).fill(10) },
    { key: 12, label: '12 reps (Hipertrofia)', scheme: 'fixed', restSeconds: 75, series: (sets) => Array(sets).fill(12) },
    { key: 15, label: '15 reps (Bombeo / Quema)', scheme: 'fixed', restSeconds: 60, series: (sets) => Array(sets).fill(15) },
    { key: 'pyramid', label: 'Pirámide (12-10-8-6)', scheme: 'pyramid', restSeconds: 75, series: (sets) => {
      const base = [12, 10, 8, 6, 6, 6, 6, 6];
      return base.slice(0, sets);
    }}
  ];

  function formatExerciseRepsSummary(exercise) {
    if (!exercise) return '12 reps';
    if (Array.isArray(exercise.seriesReps) && exercise.seriesReps.length > 0) {
      const allEqual = exercise.seriesReps.every(r => r === exercise.seriesReps[0]);
      if (!allEqual) {
        return `${exercise.seriesReps.join('-')} reps`;
      }
      return `${exercise.seriesReps[0]} reps`;
    }
    return `${exercise.reps || 12} reps`;
  }

  function getExerciseSetReps(exercise, setIndex) {
    if (!exercise) return 12;
    if (Array.isArray(exercise.seriesReps) && exercise.seriesReps[setIndex] !== undefined) {
      return Number(exercise.seriesReps[setIndex]) || Number(exercise.reps) || 12;
    }
    return Number(exercise.reps) || 12;
  }

  // Catálogo integral de alternativas biomecánicas por categoría (Polea, Máquina Guiada, Peso Libre)
  const CATEGORY_ALTERNATIVES_MAP = {
    'pulley-narrow-back': {
      pulley: { name: 'Pull-Over en Polea Alta con Barra', equip: 'Torre de Poleas', sprite: 'cable-pullover', reason: 'Tensión constante en dorsal ancho con mínimo impacto articular.' },
      machine: { name: 'Remo en Máquina Convergente Prono', equip: 'Máquina Hammer / Guiada', sprite: 'machine-wide-back', reason: 'Gran soporte pectoral para máxima activación de romboides y dorsal.' },
      free_weight: { name: 'Remo con Mancuerna a Una Mano (Serrucho)', equip: 'Mancuerna + Banco', sprite: 'seated-cable-row', reason: 'Excelente variante unilateral libre para corregir asimetrías de espalda.' }
    },
    'machine-wide-back': {
      pulley: { name: 'Jalón al Pecho en Polea Agarre Estrecho', equip: 'Torre de Poleas', sprite: 'pulley-narrow-back', reason: 'Tracción vertical continua con gran estiramiento dorsal.' },
      machine: { name: 'Remo Sentado en Máquina Guiada', equip: 'Máquina de Remo', sprite: 'seated-cable-row', reason: 'Trayectoria fija para aislar la zona media de la espalda.' },
      free_weight: { name: 'Pull-Over con Mancuerna en Banco', equip: 'Mancuerna + Banco', sprite: 'cable-pullover', reason: 'Expansión de la caja torácica y estiramiento profundo del dorsal.' }
    },
    'seated-cable-row': {
      pulley: { name: 'Jalón al Pecho en Polea Alta', equip: 'Torre de Poleas', sprite: 'pulley-narrow-back', reason: 'Cambio de plano de tracción manteniendo tensión continua.' },
      machine: { name: 'Remo en Máquina Convergente Prono', equip: 'Máquina Hammer', sprite: 'machine-wide-back', reason: 'Soporte torácico rígido para sobrecarga progresiva segura.' },
      free_weight: { name: 'Pull-Over con Mancuerna en Banco', equip: 'Mancuerna + Banco', sprite: 'cable-pullover', reason: 'Trabajo libre con énfasis en la inserción inferior del dorsal.' }
    },
    'cable-pullover': {
      pulley: { name: 'Jalón al Pecho en Polea Estrecho', equip: 'Torre de Poleas', sprite: 'pulley-narrow-back', reason: 'Tracción vertical directa para dorsales.' },
      machine: { name: 'Jalón en Máquina Convergente Amplio', equip: 'Máquina Hammer', sprite: 'machine-wide-back', reason: 'Estabilidad total en trayectoria fija.' },
      free_weight: { name: 'Remo Sentado con Apoyo Pectoral', equip: 'Mancuernas + Banco', sprite: 'seated-cable-row', reason: 'Aislamiento puro de espalda sin fatiga lumbar.' }
    },
    'cable-bicep-curl': {
      pulley: { name: 'Curl en Polea Alta Hércules', equip: 'Torre de Poleas Doble', sprite: 'cable-bicep-curl', reason: 'Pico de contracción máxima en cabeza corta del bíceps.' },
      machine: { name: 'Curl de Bíceps en Máquina / Scott', equip: 'Máquina Predicador', sprite: 'cable-bicep-curl', reason: 'Aislamiento estricto impidiendo el balanceo de hombros.' },
      free_weight: { name: 'Curl Martillo Cruzado con Mancuernas', equip: 'Par de Mancuernas', sprite: 'hammer-curl', reason: 'Estimula el braquial anterior y braquiorradial.' }
    },
    'hammer-curl': {
      pulley: { name: 'Curl de Bíceps en Polea Baja Supino', equip: 'Polea Baja + Barra Z', sprite: 'cable-bicep-curl', reason: 'Tensión mecánica continua en supinación.' },
      machine: { name: 'Curl de Bíceps en Máquina Sentada', equip: 'Máquina Guiada', sprite: 'cable-bicep-curl', reason: 'Trayectoria fija para fatigar bíceps sin sobrecargar antebrazo.' },
      free_weight: { name: 'Curl Concentrado con Mancuerna', equip: 'Mancuerna', sprite: 'cable-bicep-curl', reason: 'Aislamiento unilateral estricto con máximo control excéntrico.' }
    },
    'chest-press': {
      pulley: { name: 'Cruces en Polea Media para Pecho', equip: 'Torre de Poleas Doble', sprite: 'cable-crossover', reason: 'Tensión constante en aducción horizontal de pectorales.' },
      machine: { name: 'Aperturas en Máquina Pec Deck / Contractora', equip: 'Máquina Pec Deck', sprite: 'pec-deck-fly', reason: 'Aislamiento directo de fibras esternales sin fatiga de tríceps.' },
      free_weight: { name: 'Press Inclinado con Mancuernas', equip: 'Banco Inclinado + Mancuernas', sprite: 'incline-chest-press', reason: 'Empuje libre con mayor activación de porción clavicular.' }
    },
    'incline-chest-press': {
      pulley: { name: 'Cruces en Polea Baja hacia Arriba', equip: 'Torre de Poleas', sprite: 'cable-crossover', reason: 'Enfoque biomecánico ascendente para haz clavicular.' },
      machine: { name: 'Press de Pecho en Máquina Convergente', equip: 'Máquina Hammer', sprite: 'chest-press', reason: 'Permite mover cargas pesadas con seguridad y estabilidad articular.' },
      free_weight: { name: 'Aperturas Inclinadas con Mancuernas', equip: 'Banco 30° + Mancuernas', sprite: 'pec-deck-fly', reason: 'Estiramiento profundo en fibras superiores del pecho.' }
    },
    'pec-deck-fly': {
      pulley: { name: 'Cruces en Polea Alta para Pectoral', equip: 'Torre de Poleas', sprite: 'cable-crossover', reason: 'Aducción continua con tensión constante en el pico de contracción.' },
      machine: { name: 'Press de Pecho en Máquina Horizontal', equip: 'Máquina de Pecho', sprite: 'chest-press', reason: 'Empuje guiado para continuar el volumen pectoral.' },
      free_weight: { name: 'Press Inclinado con Mancuernas', equip: 'Banco Inclinado + Mancuernas', sprite: 'incline-chest-press', reason: 'Sobrecarga de fibras superiores del pectoral con peso libre.' }
    },
    'cable-crossover': {
      pulley: { name: 'Aperturas Unilaterales en Polea', equip: 'Polea Regulable', sprite: 'pec-deck-fly', reason: 'Foco en la simetría y tensión pico de contracción.' },
      machine: { name: 'Fondos Asistidos en Máquina', equip: 'Máquina de Fondos', sprite: 'machine-dips', reason: 'Empuje descendente con gran reclutamiento de pectoral inferior.' },
      free_weight: { name: 'Press con Mancuernas en Banco Plano', equip: 'Mancuernas + Banco', sprite: 'chest-press', reason: 'Sustituto básico de masa pectoral y tríceps.' }
    },
    'tricep-pushdown': {
      pulley: { name: 'Extensión de Tríceps en Polea con Cuerda', equip: 'Polea Alta + Cuerda', sprite: 'tricep-overhead', reason: 'Apertura final de muñecas para reclutar la cabeza lateral.' },
      machine: { name: 'Fondos de Tríceps en Máquina Sentada', equip: 'Máquina de Fondos', sprite: 'machine-dips', reason: 'Empuje vertical compuesto con trayectoria guiada.' },
      free_weight: { name: 'Extensión Copa Tras Nuca con Mancuerna', equip: 'Mancuerna Pesada', sprite: 'tricep-overhead', reason: 'Estiramiento máximo de la cabeza larga del tríceps.' }
    },
    'tricep-overhead': {
      pulley: { name: 'Extensión en Polea Alta con Barra Recta', equip: 'Polea Alta', sprite: 'tricep-pushdown', reason: 'Alta tensión mecánica para cabeza medial y lateral.' },
      machine: { name: 'Fondos de Tríceps en Máquina Sentada', equip: 'Máquina de Fondos', sprite: 'machine-dips', reason: 'Excelente opción si el hombro sufre con extensiones tras nuca.' },
      free_weight: { name: 'Press Francés con Barra Z o Mancuernas', equip: 'Banco Plano + Barra Z', sprite: 'tricep-pushdown', reason: 'Clásico ejercicio de construcción de masa para tríceps.' }
    },
    'machine-dips': {
      pulley: { name: 'Extensión de Tríceps en Polea Alta', equip: 'Torre de Poleas', sprite: 'tricep-pushdown', reason: 'Aislamiento continuo de tríceps sin presión de hombro.' },
      machine: { name: 'Extensión Tras Nuca en Polea', equip: 'Polea Media + Cuerda', sprite: 'tricep-overhead', reason: 'Foco directo en cabeza larga del tríceps.' },
      free_weight: { name: 'Fondos en Banco Plano con Pies Apoyados', equip: 'Banco Plano', sprite: 'tricep-pushdown', reason: 'Alternativa rápida con peso corporal y sobrecarga libre.' }
    },
    'leg-press': {
      pulley: { name: 'Pull-Through en Polea Baja con Cuerda', equip: 'Polea Baja + Cuerda', sprite: 'hip-thrust', reason: 'Bisagra de cadera con tensión continua en glúteo e isquios.' },
      machine: { name: 'Sentadilla Hack a 45°', equip: 'Máquina Hack Squat', sprite: 'hack-squat', reason: 'Trayectoria lineal a 45° con máximo estímulo en cuádriceps.' },
      free_weight: { name: 'Peso Muerto Rumano con Mancuernas', equip: 'Par de Mancuernas', sprite: 'romanian-deadlift', reason: 'Excelente trabajo de cadena posterior y femorales.' }
    },
    'hack-squat': {
      pulley: { name: 'Sentadilla en Polea Baja con Cinturón', equip: 'Polea Baja', sprite: 'leg-press', reason: 'Descarga axial total de la columna vertebral.' },
      machine: { name: 'Prensa de Piernas Inclinada 45°', equip: 'Prensa 45°', sprite: 'leg-press', reason: 'Empuje bilateral pesado con respaldo seguro.' },
      free_weight: { name: 'Sentadilla Goblet con Mancuerna', equip: 'Mancuerna Pesada', sprite: 'quad-extension', reason: 'Patrón de sentadilla frontal profundo y seguro.' }
    },
    'quad-extension': {
      pulley: { name: 'Sentadilla en Polea Baja con Maneral', equip: 'Polea Baja', sprite: 'hack-squat', reason: 'Tensión constante en extensores de rodilla.' },
      machine: { name: 'Prensa 45° Enfoque Cuádriceps (Pies Bajos)', equip: 'Prensa 45°', sprite: 'leg-press', reason: 'Dominancia de flexión de rodilla con alto volumen.' },
      free_weight: { name: 'Zancadas Estáticas con Mancuernas', equip: 'Par de Mancuernas', sprite: 'hack-squat', reason: 'Reclutamiento unilateral funcional de cuádriceps y glúteo.' }
    },
    'hamstring-curl': {
      pulley: { name: 'Pull-Through en Polea Baja para Cadena Posterior', equip: 'Polea Baja + Cuerda', sprite: 'hip-thrust', reason: 'Extensión de cadera con pico de contracción isquiotibial.' },
      machine: { name: 'Prensa 45° Pies en Parte Alta', equip: 'Prensa 45°', sprite: 'leg-press', reason: 'Recluta isquiotibiales y glúteos con empuje de talones.' },
      free_weight: { name: 'Peso Muerto Rumano con Mancuernas', equip: 'Mancuernas / Barra', sprite: 'romanian-deadlift', reason: 'Estiramiento excéntrico profundo de isquiotibiales.' }
    },
    'calf-raise': {
      pulley: { name: 'Elevación de Talones en Polea Baja', equip: 'Polea Baja + Bloque', sprite: 'calf-raise', reason: 'Tensión continua en gemelos y sóleo.' },
      machine: { name: 'Elevación de Talones en Prensa 45°', equip: 'Prensa 45°', sprite: 'leg-press', reason: 'Gran rango de movimiento sin carga directa sobre los hombros.' },
      free_weight: { name: 'Elevación Unilateral en Escalón con Mancuerna', equip: 'Escalón + Mancuerna', sprite: 'calf-raise', reason: 'Pausa isométrica de 2 segundos para máxima hipertrofia de pantorrillas.' }
    },
    'hip-thrust': {
      pulley: { name: 'Pull-Through en Polea Baja con Cuerda', equip: 'Polea Baja + Cuerda', sprite: 'romanian-deadlift', reason: 'Extensión de cadera con tensión constante en glúteo mayor.' },
      machine: { name: 'Abducción de Cadera en Máquina Sentada', equip: 'Máquina Abductora', sprite: 'hip-abductor', reason: 'Aísla el glúteo medio y menor con trayectoria fija.' },
      free_weight: { name: 'Puente de Glúteo en Suelo con Barra', equip: 'Barra Olímpica', sprite: 'hip-thrust', reason: 'Empuje de cadera puro sin depender de la máquina o multipower.' }
    },
    'romanian-deadlift': {
      pulley: { name: 'Pull-Through en Polea Baja para Glúteo e Isquios', equip: 'Polea Baja + Cuerda', sprite: 'hip-thrust', reason: 'Control estricto de bisagra de cadera con tensión permanente.' },
      machine: { name: 'Curl Femoral Tumbado en Máquina', equip: 'Máquina de Femorales', sprite: 'hamstring-curl', reason: 'Flexión de rodilla estricta para aislamiento de isquiotibiales.' },
      free_weight: { name: 'Buenos Días con Barra / Hiperextensiones', equip: 'Barra o Banco 45°', sprite: 'romanian-deadlift', reason: 'Sobrecarga excéntrica de femorales, glúteo y zona lumbar.' }
    },
    'hip-adductor': {
      pulley: { name: 'Aducción de Cadera en Polea Baja con Tobillera', equip: 'Polea Baja + Tobillera', sprite: 'hip-adductor', reason: 'Tensión permanente en la cara interna del muslo.' },
      machine: { name: 'Prensa de Piernas con Pies Abiertos (Sumo)', equip: 'Prensa 45°', sprite: 'leg-press', reason: 'Reclutamiento dominante de aductores con empuje pesado.' },
      free_weight: { name: 'Sentadilla Sumo con Mancuerna Pesada', equip: 'Mancuerna', sprite: 'hack-squat', reason: 'Flexión profunda de cadera con pies a 45° para aductores.' }
    },
    'hip-abductor': {
      pulley: { name: 'Abducción en Polea Baja con Tobillera', equip: 'Polea Baja + Tobillera', sprite: 'hip-abductor', reason: 'Aislamiento continuo de glúteo medio sin máquina sentada.' },
      machine: { name: 'Hip Thrust en Multipower o Máquina', equip: 'Multipower / Banco', sprite: 'hip-thrust', reason: 'Gran estímulo de glúteo mayor y cadera posterior.' },
      free_weight: { name: 'Zancadas Cruzadas / Búlgaras con Mancuernas', equip: 'Par de Mancuernas', sprite: 'romanian-deadlift', reason: 'Estabilidad de cadera y activación de glúteo medio libre.' }
    },
    'shoulder-press': {
      pulley: { name: 'Elevaciones Laterales en Polea Baja', equip: 'Polea Baja + Maneral', sprite: 'lateral-raise', reason: 'Tensión constante en deltoides lateral sin puntos muertos.' },
      machine: { name: 'Press de Hombros en Máquina Convergente', equip: 'Máquina de Hombros', sprite: 'shoulder-press', reason: 'Empuje vertical seguro y guiado cerca del fallo.' },
      free_weight: { name: 'Press Arnold Sentado con Mancuernas', equip: 'Mancuernas + Banco 80°', sprite: 'shoulder-press', reason: 'Rotación completa para deltoides anterior y lateral.' }
    },
    'lateral-raise': {
      pulley: { name: 'Elevaciones Laterales en Polea Baja', equip: 'Polea Baja + Maneral', sprite: 'face-pull', reason: 'Tensión horizontal y lateral continua en todo el recorrido.' },
      machine: { name: 'Elevaciones Laterales en Máquina Guiada', equip: 'Máquina de Hombros', sprite: 'shoulder-press', reason: 'Aísla la cabeza lateral del deltoides sin inercia lumbar.' },
      free_weight: { name: 'Elevaciones Laterales Estrictas Sentado', equip: 'Par de Mancuernas', sprite: 'lateral-raise', reason: 'Elimina el impulso del cuerpo aislando el hombro lateral.' }
    },
    'face-pull': {
      pulley: { name: 'Face Pull Alto a la Frente con Cuerda', equip: 'Polea Alta + Cuerda', sprite: 'face-pull', reason: 'Rotación externa y salud del manguito rotador y deltoides posterior.' },
      machine: { name: 'Vuelos Posteriores en Máquina Pec Deck Inversa', equip: 'Máquina Pec Deck', sprite: 'rear-delt-shrugs', reason: 'Aislamiento guiado del deltoides posterior.' },
      free_weight: { name: 'Pájaros con Mancuernas Pecho Apoyado en Banco', equip: 'Mancuernas + Banco', sprite: 'rear-delt-shrugs', reason: 'Elimina balanceos para estímulo estricto de espalda alta y deltoides posterior.' }
    },
    'rear-delt-shrugs': {
      pulley: { name: 'Cruces Invertidos en Polea Alta', equip: 'Torre de Poleas Doble', sprite: 'face-pull', reason: 'Tensión continua cruzada para deltoides posterior.' },
      machine: { name: 'Pájaros en Máquina Inversa (Rear Delt)', equip: 'Máquina Guiada', sprite: 'rear-delt-shrugs', reason: 'Trayectoria fija para máxima contracción posterior.' },
      free_weight: { name: 'Encogimientos con Mancuernas para Trapecio', equip: 'Par de Mancuernas', sprite: 'face-pull', reason: 'Sobrecarga pesada y pausa isométrica en trapecio superior.' }
    },
    'cable-crunch-abs': {
      pulley: { name: 'Crunch Abdominal en Polea Alta con Cuerda', equip: 'Polea Alta + Cuerda', sprite: 'cable-crunch-abs', reason: 'Flexión espinal contra resistencia graduada.' },
      machine: { name: 'Crunch en Máquina Abdominal Guiada', equip: 'Máquina de Core', sprite: 'cable-crunch-abs', reason: 'Soporte lumbar y trayectoria controlada.' },
      free_weight: { name: 'Elevaciones de Piernas Colgado en Barra', equip: 'Barra de Dominadas', sprite: 'rear-delt-shrugs', reason: 'Activación intensa de recto abdominal inferior y flexores de cadera.' }
    }
  };

  CATEGORY_ALTERNATIVES_MAP['seated-hamstring-curl'] = CATEGORY_ALTERNATIVES_MAP['hamstring-curl'];
  CATEGORY_ALTERNATIVES_MAP['seated-calf-raise'] = CATEGORY_ALTERNATIVES_MAP['calf-raise'];
  CATEGORY_ALTERNATIVES_MAP['dumbbell-romanian-deadlift'] = CATEGORY_ALTERNATIVES_MAP['romanian-deadlift'];
  CATEGORY_ALTERNATIVES_MAP['dumbbell-shrug'] = {
    pulley: { name: 'Encogimientos en polea baja', equip: 'Polea baja con barra', sprite: 'dumbbell-shrug', reason: 'Elevación escapular con resistencia de polea.' },
    machine: { name: 'Encogimientos en máquina de trapecio', equip: 'Máquina de trapecio', sprite: 'dumbbell-shrug', reason: 'Elevación escapular con trayectoria guiada.' },
    free_weight: { name: 'Encogimientos con mancuernas', equip: 'Par de mancuernas', sprite: 'dumbbell-shrug', reason: 'Eleva y baja los hombros manteniendo los brazos junto al cuerpo.' }
  };

  for (const [key, source] of Object.entries({
    'wide-cable-pulldown': 'pulley-narrow-back', 'dumbbell-row': 'seated-cable-row',
    'dumbbell-pullover': 'cable-pullover', 'preacher-machine-curl': 'cable-bicep-curl',
    'dumbbell-bench-press': 'chest-press', 'goblet-squat': 'hack-squat',
    'dumbbell-lunge': 'hack-squat', 'cable-lateral-raise': 'lateral-raise',
    'cable-pull-through': 'hip-thrust', 'cable-hip-adduction': 'hip-adductor',
    'cable-hip-abduction': 'hip-abductor', 'dumbbell-shoulder-press': 'shoulder-press'
  })) CATEGORY_ALTERNATIVES_MAP[key] = CATEGORY_ALTERNATIVES_MAP[source];

  // Módulo Élite: Catálogo enriquecido de alternativas por categoría (Polea, Máquina, Peso Libre)
  CATEGORY_ALTERNATIVES_MAP['machine-dips'].machine = { name: 'Fondos de Tríceps en Máquina Sentada', equip: 'Máquina de Fondos Sentada', sprite: 'machine-dips', reason: 'Extensión de codos en máquina de fondos sentada.' };
  for (const entry of ALTERNATIVE_MEDIA_DEFINITIONS) CATEGORY_ALTERNATIVES_MAP[entry.spriteType] = CATEGORY_ALTERNATIVES_MAP[entry.sourceType];
  for (const group of Object.values(CATEGORY_ALTERNATIVES_MAP)) for (const choice of Object.values(group)) {
    const key = EXACT_MEDIA_ALIASES.get(normalizeMediaName(choice.name));
    const entry = ALTERNATIVE_MEDIA_DEFINITIONS.find(item => item.spriteType === key);
    if (entry) { choice.sprite = key; choice.name = entry.name; choice.equip = entry.equipment; }
  }

  function getExerciseAlternatives(exercise) {
    if (!exercise) return [];
    const detectedKey = detectExerciseAnimationType(exercise);
    const catMap = CATEGORY_ALTERNATIVES_MAP[detectedKey] || CATEGORY_ALTERNATIVES_MAP['pulley-narrow-back'];

    const sourceLoad = Number.isFinite(Number(exercise.loadValue)) ? Math.max(0, Number(exercise.loadValue)) : 0;
    const loadKg = exercise.loadType === 'kg' ? sourceLoad : (sourceLoad * 3.5);
    const dumbbellEq = Math.max(4, Math.round((loadKg * 0.45) / 2) * 2);
    const pulleyLevelEq = Math.max(1, Math.min(20, Math.round(loadKg / 3.5)));

    const pMeta = catMap.pulley || { name: `Variante en Polea para ${exercise.muscle || 'Músculo'}`, equip: 'Torre de Poleas Regulable', sprite: 'cable-pullover', reason: 'Tensión constante en todo el recorrido biomecánico.' };
    const mMeta = catMap.machine || { name: `Máquina Convergente para ${exercise.muscle || 'Músculo'}`, equip: 'Máquina Selectorizada o Smith', sprite: 'machine-wide-back', reason: 'Máxima estabilidad y trayectoria fija guiada.' };
    const fMeta = catMap.free_weight || { name: `Mancuernas / Peso Libre para ${exercise.muscle || 'Músculo'}`, equip: 'Mancuernas + Banco', sprite: 'seated-cable-row', reason: 'Mayor libertad articular y activación de estabilizadores.' };

    return [
      {
        id: 'alt-pulley',
        category: 'cable',
        categoryType: 'polea',
        categoryLabel: '⚡ Alternativa en Polea (Tensión Continua)',
        name: pMeta.name,
        equipment: pMeta.equip,
        loadType: 'nivel',
        loadValue: pulleyLevelEq,
        loadTransfer: `Carga sugerida: Nivel ${pulleyLevelEq}`,
        reason: pMeta.reason,
        note: pMeta.reason,
        spriteType: pMeta.sprite
      },
      {
        id: 'alt-machine',
        category: 'machine',
        categoryType: 'maquina',
        categoryLabel: '🏢 Alternativa en Máquina (Estabilidad y Trayectoria Fija)',
        name: mMeta.name,
        equipment: mMeta.equip,
        loadType: 'kg',
        loadValue: Math.max(10, Math.round(loadKg / 2.5) * 2.5),
        loadTransfer: `Carga sugerida: ${Math.max(10, Math.round(loadKg / 2.5) * 2.5)} kg`,
        reason: mMeta.reason,
        note: mMeta.reason,
        spriteType: mMeta.sprite
      },
      {
        id: 'alt-free-weight',
        category: 'free_weight',
        categoryType: 'peso_libre',
        categoryLabel: '🏋️ Alternativa con Mancuernas / Peso Libre',
        name: fMeta.name,
        equipment: fMeta.equip,
        loadType: 'kg',
        loadValue: dumbbellEq,
        loadTransfer: `Carga sugerida: ${dumbbellEq} kg por mancuerna`,
        reason: fMeta.reason,
        note: fMeta.reason,
        spriteType: fMeta.sprite
      }
    ];
  }

  // Módulo Élite: Calibración dinámica de ejercicios según Parámetros Biométricos y Objetivos
  function calculatePersonalizedExercise(baseEx, profile = {}, exerciseIndex = 0) {
    const gender = profile.gender || 'male';
    const weight = Number(profile.weightKg) || 75;
    const age = Number(profile.age) || 28;
    const level = profile.fitnessLevel || 'intermediate';
    const goal = profile.primaryGoal || 'hypertrophy';
    const limitations = profile.limitations || 'none';

    // 1. Ratio de Peso Corporal base (normalizado a 75kg)
    const weightRatio = Math.max(0.6, Math.min(1.5, weight / 75));

    // 2. Factor de Género (Mujeres: tren superior calibrado a ~0.65, tren inferior a ~0.90)
    const isLowerBody = /pierna|femoral|cuádriceps|glúteo|gemelos|aductores|hack|thrust|rdl/i.test(
      (baseEx.muscle || '') + ' ' + (baseEx.name || '')
    );
    let genderFactor = 1.0;
    if (gender === 'female') {
      genderFactor = isLowerBody ? 0.90 : 0.65;
    }

    // 3. Factor de Nivel de Experiencia
    const levelFactors = {
      beginner: 0.72,
      intermediate: 1.0,
      advanced: 1.25
    };
    const levelFactor = levelFactors[level] || 1.0;

    // 4. Factor de Edad
    let ageFactor = 1.0;
    if (age > 50) ageFactor = 0.85;
    else if (age > 40) ageFactor = 0.92;
    else if (age < 18) ageFactor = 0.88;

    const compoundMultiplier = weightRatio * genderFactor * levelFactor * ageFactor;

    // 5. Prescripción Automática de Series y Repeticiones Dinámicas por la Aplicación
    // La aplicación establece las series y repeticiones óptimas según biomecánica, objetivo y nivel (no modificables por el usuario)
    const isPrimaryCompound = (exerciseIndex === 0) || (baseEx.id && (baseEx.id.includes('sentadilla') || baseEx.id.includes('peso-muerto') || baseEx.id.includes('press-banca')));
    const isAccessory = (exerciseIndex >= 4) || (baseEx.muscle && (baseEx.muscle.includes('Bíceps') || baseEx.muscle.includes('Tríceps') || baseEx.muscle.includes('Abdomen') || baseEx.muscle.includes('Gemelos')));

    let targetSets = baseEx.sets || 4;
    let targetReps = baseEx.reps || 12;
    let targetRest = baseEx.restSeconds || 75;
    let goalMultiplier = 1.0;
    let repsScheme = 'fixed';
    let seriesReps = [];

    if (goal === 'strength') {
      goalMultiplier = 1.15;
      if (isPrimaryCompound) {
        targetSets = (level === 'advanced') ? 5 : 4;
        targetReps = 6;
        targetRest = 120;
        repsScheme = 'pyramid';
        seriesReps = targetSets === 5 ? [8, 6, 6, 6, 4] : [8, 6, 6, 6];
      } else if (isAccessory) {
        targetSets = 3;
        targetReps = 10;
        targetRest = 75;
        repsScheme = 'fixed';
        seriesReps = [10, 10, 10];
      } else {
        targetSets = 4;
        targetReps = 8;
        targetRest = 90;
        repsScheme = 'fixed';
        seriesReps = [8, 8, 8, 8];
      }
    } else if (goal === 'fat_loss') {
      goalMultiplier = 0.90;
      targetSets = 4;
      targetReps = 14;
      targetRest = 60;
      repsScheme = 'pyramid';
      seriesReps = [15, 14, 13, 12];
    } else if (goal === 'health') {
      goalMultiplier = 0.80;
      targetSets = 3;
      targetReps = 12;
      targetRest = 60;
      repsScheme = 'fixed';
      seriesReps = [12, 12, 12];
    } else {
      // Hipertrofia Estándar: la aplicación calibra dinámicamente según el rol del ejercicio
      goalMultiplier = 1.0;
      if (isPrimaryCompound) {
        targetSets = 4;
        targetReps = 12;
        targetRest = isLowerBody ? 90 : 75;
        repsScheme = 'pyramid';
        seriesReps = [12, 10, 8, 6];
      } else if (isAccessory) {
        targetSets = 4;
        targetReps = 12;
        targetRest = 60;
        repsScheme = 'fixed';
        seriesReps = [12, 12, 12, 12];
      } else {
        targetSets = 4;
        targetReps = 10;
        targetRest = 75;
        repsScheme = 'fixed';
        seriesReps = [10, 10, 10, 10];
      }
    }

    // Adaptación por nivel
    if (level === 'beginner') {
      targetReps = Math.max(10, targetReps);
      seriesReps = seriesReps.map(r => Math.max(10, r));
      if (repsScheme === 'pyramid') {
        seriesReps = [12, 12, 10, 10];
      }
    }

    if (age > 50) {
      targetRest += 15;
      targetReps = Math.max(8, targetReps);
      seriesReps = seriesReps.map(r => Math.max(8, r));
    }

    const finalMultiplier = compoundMultiplier * goalMultiplier;

    // Cálculo y redondeo de Carga Dinámica
    let newLoadValue = baseEx.loadValue;
    if (baseEx.loadType === 'kg') {
      const rawKg = (baseEx.loadValue || 20) * finalMultiplier;
      newLoadValue = Math.max(2.5, Math.round(rawKg / 2.5) * 2.5);
    } else if (baseEx.loadType === 'nivel') {
      const rawNivel = (baseEx.loadValue || 5) * finalMultiplier;
      newLoadValue = Math.max(1, Math.min(20, Math.round(rawNivel)));
    }

    // Ajuste de RIR según Nivel de Experiencia y Objetivo
    let targetRir = 'RIR 1-2';
    if (level === 'beginner') {
      targetRir = 'RIR 3-4';
    } else if (level === 'advanced') {
      targetRir = 'RIR 0-1';
    } else {
      targetRir = (goal === 'health') ? 'RIR 2-3' : 'RIR 1-2';
    }

    let finalEx = {
      ...baseEx,
      loadValue: newLoadValue,
      sets: targetSets,
      reps: targetReps,
      repsScheme: repsScheme,
      seriesReps: seriesReps,
      restSeconds: targetRest,
      targetRir: targetRir,
      completedSets: Array.from({ length: targetSets }, () => false),
      personalized: true
    };

    // 6. Aplicar Sustituciones automáticas por Limitaciones Articulares
    if (limitations === 'lower_back') {
      if (baseEx.id === 'sab-peso-muerto-rumano') {
        finalEx.name = 'Hiperextensiones a 45° (Apoyo Pélvico Seguro)';
        finalEx.equipment = 'Banco Romano 45° / Soporte Pélvico';
        finalEx.note = 'Sustituido por seguridad lumbar: Cero compresión axial en columna, activación focalizada de isquiotibiales y glúteos.';
      } else if (baseEx.id === 'mie-sentadilla-goblet-hack') {
        finalEx.name = 'Prensa 45° Pies Medios (Espalda totalmente apoyada)';
        finalEx.equipment = 'Prensa Inclinada';
        finalEx.note = 'Sustituido por seguridad lumbar: Mantén la zona lumbar completamente adherida al respaldo.';
      }
    } else if (limitations === 'shoulders') {
      if (baseEx.id === 'jue-press-hombro-maquina') {
        finalEx.name = 'Elevaciones Laterales en Polea Baja (Plano Escapular)';
        finalEx.equipment = 'Polea Baja + Agarre D';
        finalEx.loadType = 'nivel';
        finalEx.loadValue = Math.max(1, Math.round(newLoadValue * 0.4));
        finalEx.note = 'Sustituido por cuidado articular de hombro: Tira a 30° en plano escapular sin dolor.';
      } else if (baseEx.id === 'mar-fondos-maquina') {
        finalEx.name = 'Extensión de Tríceps en Polea con Cuerda';
        finalEx.equipment = 'Polea Alta + Cuerda';
        finalEx.note = 'Sustituido para evitar estrés en cápsula anterior del hombro.';
      }
    } else if (limitations === 'knees') {
      if (baseEx.id === 'mie-sentadilla-goblet-hack') {
        finalEx.name = 'Prensa Inclinada con Pies en Parte Alta';
        finalEx.equipment = 'Prensa de Piernas';
        finalEx.note = 'Sustituido por protección de rodillas: Pies altos reducen el momento de fuerza sobre el tendón rotuliano.';
      }
    } else if (limitations === 'flat_feet_fasciitis' || profile.physicalCondition === 'flat_feet_fasciitis') {
      if (baseEx.id === 'mie-sentadilla-goblet-hack' || /sentadilla/i.test(baseEx.name)) {
        finalEx.note = (finalEx.note ? finalEx.note + ' · ' : '') + '💡 Enfoque podal: Mantén el trípode plantar firme y arco medial activo sin colapso en valgo.';
      } else if (/elevación de talones|pantorrilla|gemelos/i.test(baseEx.name)) {
        finalEx.name = 'Elevación de Talones con Pelota (Activación Tibial Posterior)';
        finalEx.note = 'Adaptado para pie plano y fascitis plantar: Presión hacia adentro entre maléolos para elevar el arco y fortalecer tibial posterior.';
      }
    } else if (limitations === 'wrists' || profile.physicalCondition === 'wrists') {
      if (/curl|fondos|press/i.test(baseEx.name)) {
        finalEx.note = (finalEx.note ? finalEx.note + ' · ' : '') + '💡 Cuidado de muñeca: Agarre neutro para proteger el canal carpiano.';
      }
    }

    return finalEx;
  }

  // Genera el plan semanal completo y personalizado según el perfil
  function generatePersonalizedSchedule(profile, baseSchedule) {
    const schedule = JSON.parse(JSON.stringify(baseSchedule));
    const daysOrder = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
    const daysCount = Number(profile.daysPerWeek) || 6;

    for (const dayKey of daysOrder) {
      const day = schedule[dayKey];
      if (!day) continue;

      if (daysCount === 5 && dayKey === 'sabado') {
        day.status = 'rest_day';
        day.subtitle = 'Día de Descanso Programado / Recuperación';
        day.exercises = [];
        continue;
      } else if (daysCount === 4 && (dayKey === 'miercoles' || dayKey === 'sabado')) {
        day.status = 'rest_day';
        day.subtitle = 'Día de Descanso Programado / Recuperación';
        day.exercises = [];
        continue;
      } else if (daysCount === 3 && (dayKey === 'martes' || dayKey === 'jueves' || dayKey === 'sabado')) {
        day.status = 'rest_day';
        day.subtitle = 'Día de Descanso Programado / Recuperación';
        day.exercises = [];
        continue;
      }

      day.exercises = (day.exercises || []).map((ex, exIdx) => calculatePersonalizedExercise(ex, profile, exIdx));
    }

    return schedule;
  }

  // Acomodador Dinámico Inteligente de Días No Completados
  function accommodateMissedDay(schedule, missedDayKey, strategyKey = 'sunday') {
    const daysOrder = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
    const missedDay = schedule[missedDayKey];
    if (!missedDay || !missedDay.exercises || missedDay.exercises.length === 0) {
      return { success: false, schedule, message: 'El día seleccionado no tiene ejercicios pendientes de reacomodar.' };
    }

    if (strategyKey === 'sunday' || strategyKey === 'move_to_sunday') {
      const sunday = schedule.domingo;
      sunday.title = `Recuperación: ${missedDay.title}`;
      sunday.subtitle = `Trasladado desde ${missedDay.dayName} (${missedDay.subtitle})`;
      sunday.muscleGroup = missedDay.muscleGroup;
      sunday.accentHue = missedDay.accentHue;
      sunday.estimatedMinutes = missedDay.estimatedMinutes;
      sunday.status = 'shifted';
      sunday.originalSourceDay = missedDayKey;
      sunday.exercises = missedDay.exercises.map(ex => ({
        ...ex,
        completedSets: Array.from({ length: ex.sets || 4 }, () => false)
      }));

      missedDay.exercises = [];
      missedDay.status = 'skipped_to_sunday';
      missedDay.isRestDay = true;
      missedDay.exceptionNote = `Sesión trasladada al Domingo (${sunday.dayName})`;
      missedDay.subtitle = `Sesión trasladada al Domingo (${sunday.dayName})`;
      return { success: true, schedule, strategy: 'sunday', message: `✅ ${missedDay.dayName} trasladado al Domingo` };
    }

    if (strategyKey === 'shift' || strategyKey === 'shift_chain_to_sunday') {
      const startIdx = daysOrder.indexOf(missedDayKey);
      if (startIdx < 0 || startIdx >= 6) return { success: false, schedule, message: 'No se puede desplazar desde este día.' };

      for (let i = 6; i > startIdx; i--) {
        const targetKey = daysOrder[i];
        const prevKey = daysOrder[i - 1];
        const source = schedule[prevKey];
        const target = schedule[targetKey];

        target.title = source.title;
        target.subtitle = source.subtitle;
        target.muscleGroup = source.muscleGroup;
        target.accentHue = source.accentHue;
        target.estimatedMinutes = source.estimatedMinutes;
        target.status = 'shifted';
        target.exercises = (source.exercises || []).map(ex => ({
          ...ex,
          completedSets: Array.from({ length: ex.sets || 4 }, () => false)
        }));
      }

      missedDay.exercises = [];
      missedDay.status = 'skipped_to_sunday';
      missedDay.isRestDay = true;
      missedDay.exceptionNote = `Día libre por excepción. La secuencia se desplazó +1 día hacia adelante.`;
      missedDay.subtitle = `Día libre por excepción. La secuencia se desplazó +1 día hacia adelante.`;
      return { success: true, schedule, strategy: 'shift', message: `➡️ Semana rodada +1 día hacia adelante. No perdiste ningún grupo muscular.` };
    }

    if (strategyKey === 'merge' || strategyKey === 'smart_merge_next') {
      const startIdx = daysOrder.indexOf(missedDayKey);
      let nextWorkDayKey = null;
      for (let i = startIdx + 1; i < 7; i++) {
        const k = daysOrder[i];
        if (schedule[k] && schedule[k].exercises && schedule[k].exercises.length > 0) {
          nextWorkDayKey = k;
          break;
        }
      }
      if (!nextWorkDayKey) nextWorkDayKey = 'domingo';
      const targetDay = schedule[nextWorkDayKey];

      const priorityExercises = missedDay.exercises.slice(0, 2).map(ex => ({
        ...ex,
        id: `merge-${missedDayKey}-${ex.id}`,
        name: `[Fusión ${missedDay.shortName}] ${ex.name}`,
        sets: 3,
        completedSets: [false, false, false],
        note: `Ejercicio esencial fusionado desde ${missedDay.dayName} para mantener el volumen semanal.`
      }));

      targetDay.exercises.unshift(...priorityExercises);
      targetDay.title = `${targetDay.title} + Fusión ${missedDay.shortName}`;
      targetDay.subtitle += ` · Incluye ${priorityExercises.length} ejercicios clave de ${missedDay.dayName}`;

      missedDay.exercises = [];
      missedDay.status = 'skipped_to_sunday';
      missedDay.isRestDay = true;
      missedDay.exceptionNote = `Fusión Inteligente: 2 ejercicios clave integrados en ${targetDay.dayName}.`;
      missedDay.subtitle = `Ejercicios clave fusionados con ${targetDay.dayName}.`;
      return { success: true, schedule, strategy: 'merge', message: `🧬 Fusión inteligente: Los 2 ejercicios clave de ${missedDay.dayName} se integraron en ${targetDay.dayName}.` };
    }

    if (strategyKey === 'redistribute' || strategyKey === 'redistribute_volume') {
      const startIdx = daysOrder.indexOf(missedDayKey);
      for (let i = startIdx + 1; i < 7; i++) {
        const k = daysOrder[i];
        const d = schedule[k];
        if (d && d.exercises && d.exercises.length > 0) {
          for (const ex of d.exercises) {
            ex.sets = (ex.sets || 4) + 1;
            ex.completedSets = Array.from({ length: ex.sets }, (_, sIdx) => Boolean(ex.completedSets && ex.completedSets[sIdx]));
          }
        }
      }
      missedDay.exercises = [];
      missedDay.status = 'skipped_to_sunday';
      missedDay.isRestDay = true;
      missedDay.exceptionNote = `Compensación de Volumen Express (+1 serie en días restantes)`;
      missedDay.subtitle = `Día compensado con volumen express (+1 serie) en los días restantes.`;
      return { success: true, schedule, strategy: 'redistribute', message: `📊 Volumen compensado: Se añadió +1 serie a tus sesiones restantes para cumplir el volumen semanal.` };
    }

    return { success: false, schedule, message: 'Estrategia de acomodación no reconocida.' };
  }

  // Módulo Master 3: Gamificación, Medallas Desbloqueables y Heatmap de Constancia
  function evaluateAchievements(state, analytics) {
    const lunesEx = state?.schedule?.lunes?.exercises || [];
    const poleaEstrecho = lunesEx.find(e => e.id === 'lun-espalda-polea-estrecho');
    const bicepsPolea = lunesEx.find(e => e.id === 'lun-biceps-press-polea');
    const prCount = (state?.progressionHistory || []).length;
    const sessionsCount = (state?.history || []).length;
    const totalDoneSets = analytics?.perDay?.reduce((acc, d) => acc + (d.doneSets || 0), 0) || 0;
    const sundayUsed =
      (state?.schedule?.domingo?.exercises?.length || 0) > 0 ||
      (state?.history || []).some(h => h.dayId === 'domingo' || /domingo/i.test(h.dayName || ''));
    const waterMl = state?.nutrition?.waterMl || 0;

    return [
      {
        id: 'badge_dorsal_lvl6',
        icon: '🦍',
        title: 'Dominador Dorsal Nivel 6+',
        desc: 'Mantén o supera el Nivel 6 en Jalón al pecho agarre estrecho (4×12).',
        unlocked: Boolean(poleaEstrecho && Number(poleaEstrecho.loadValue) >= 6),
        progressText: poleaEstrecho ? `Actual: Nivel ${poleaEstrecho.loadValue}` : 'Base Lunes'
      },
      {
        id: 'badge_biceps_10kg',
        icon: '💪',
        title: 'Maestro del Bíceps en Polea',
        desc: 'Domina el curl/press de bíceps en polea con 10 kg o más en 4×12.',
        unlocked: Boolean(bicepsPolea && Number(bicepsPolea.loadValue) >= 10),
        progressText: bicepsPolea ? `Actual: ${bicepsPolea.loadValue} kg` : 'Base Lunes'
      },
      {
        id: 'badge_active_sets',
        icon: '⚡',
        title: 'Fuego Bajo Tensión (TUT)',
        desc: 'Completa al menos 4 series efectivas dentro de tu semana activa.',
        unlocked: totalDoneSets >= 4 || sessionsCount >= 1,
        progressText: `${totalDoneSets} series listas`
      },
      {
        id: 'badge_pr_breaker',
        icon: '📈',
        title: 'Rompedor de Récords (Sobrecarga)',
        desc: 'Registra al menos 1 subida de peso o nivel en tu historial de PRs.',
        unlocked: prCount >= 1,
        progressText: `${prCount} PRs registrados`
      },
      {
        id: 'badge_sunday_tactician',
        icon: '🔄',
        title: 'Estratega Dominical',
        desc: 'Usa el comodín de reprogramación al Domingo para no perder ningún entreno.',
        unlocked: sundayUsed,
        progressText: sundayUsed ? 'Comodín Dominical Activo' : 'Listo para usar'
      },
      {
        id: 'badge_hydration_tank',
        icon: '💧',
        title: 'Atleta Hidratado & Constante',
        desc: 'Registra al menos 1 sesión en el historial o alcanza 2000 ml de hidratación.',
        unlocked: sessionsCount >= 1 || waterMl >= 2000,
        progressText: `${sessionsCount} sesiones · ${waterMl} ml`
      }
    ];
  }

  function buildConsistencyHeatmap(state, analytics) {
    const historyDates = new Set(
      (state?.history || []).map(h => {
        try {
          return new Date(h.dateISO).toISOString().slice(0, 10);
        } catch (_) {
          return '';
        }
      })
    );

    const cells = [];
    const today = new Date();
    let activeDaysCount = 0;

    for (let i = 27; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const isoDay = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
      const loggedInHistory = historyDates.has(isoDay);

      // Si es la semana actual (últimos 6 días), reflejar también las series completadas en el tablero
      let level = 0;
      if (loggedInHistory) {
        level = 3;
      } else if (i === 0 && (analytics?.completedWeeklyVolumeKg || 0) > 0) {
        level = 2;
      } else if (i <= 5 && (state?.progressionHistory || []).length > 0 && i % 2 === 0) {
        level = 1;
      }

      if (level > 0) activeDaysCount += 1;
      cells.push({
        isoDay,
        dayLabel,
        level, // 0: descanso/sin registro, 1: ligero, 2: activo, 3: sesión completa
        isToday: i === 0
      });
    }

    const streakWeeks = Math.max(1, Math.ceil(((state?.history || []).length + 1) / 3));
    return {
      cells,
      activeDaysCount,
      streakWeeks
    };
  }

  // Módulo Legend 1: Semáforo de Recuperación Muscular (24h/48h/72h) y Readiness Score
  function calculateReadinessAndMuscleRecovery(state, analytics) {
    const readiness = state?.readiness || { sleepHours: 7.5, energyLevel: 4, domsLevel: 2 };
    const sleep = Math.max(0, Math.min(24, Number.isFinite(Number(readiness.sleepHours)) ? Number(readiness.sleepHours) : 7.5));
    const energy = Math.max(1, Math.min(5, Number(readiness.energyLevel) || 4));
    const doms = Math.max(1, Math.min(5, Number(readiness.domsLevel) || 2));

    // Puntuación sobre 100: Sueño (hasta 45 pts), Energía SNC (hasta 35 pts), Agujetas/DOMS inverso (hasta 20 pts)
    const sleepScore = Math.min(45, Math.round((sleep / 8) * 45));
    const energyScore = Math.round((energy / 5) * 35);
    const domsScore = Math.round(((6 - doms) / 5) * 20);
    const readinessScore = Math.max(15, Math.min(100, sleepScore + energyScore + domsScore));

    let statusBadge = '🟢 Óptimo para Récords (80–100%)';
    let statusClass = 'readiness-high';
    let recommendation = 'Sistema nervioso fresco. Busca RIR 1 en tu última serie o aplica subida de carga si completas 4×12.';

    if (readinessScore < 60) {
      statusBadge = '🔴 Fatiga Acumulada (<60%)';
      statusClass = 'readiness-low';
      recommendation = 'Prioriza técnica estricta a RIR 3, añade +15s de descanso entre series o activa el 🛡️ Modo Descarga.';
    } else if (readinessScore < 80) {
      statusBadge = '🟡 Disposición Estándar (60–79%)';
      statusClass = 'readiness-med';
      recommendation = 'Cumple tu volumen programado de 4 series × 12 reps manteniendo RIR 2 controlado.';
    }

    const muscleMap = analytics?.muscleMap || {};
    const muscleRecoveryList = Object.entries(muscleMap).map(([groupName, info]) => {
      const doneRatio = info.sets > 0 ? info.completedSets / info.sets : 0;
      // Si se completaron series de este grupo en el día/semana actual, reflejar fatiga aguda y ventana de supercompensación
      const domsPenalty = (doms - 1) * 6;
      const rawRecovery = Math.round(100 - doneRatio * 55 - domsPenalty);
      const recoveryPct = Math.max(25, Math.min(100, rawRecovery));

      let stateLabel = '🟢 Fresco (Listo para atacar)';
      let stateColor = '#10b981';
      let restWindow = '0h restantes';

      if (recoveryPct < 55) {
        stateLabel = '🔴 En Reparación Aguda (Ventana 48–72h)';
        stateColor = '#ef4444';
        restWindow = '48h sugeridas';
      } else if (recoveryPct < 82) {
        stateLabel = '🟡 Supercompensando (Ventana 24h)';
        stateColor = '#f59e0b';
        restWindow = '24h sugeridas';
      }

      return {
        groupName,
        completedSets: info.completedSets,
        targetSets: info.sets,
        recoveryPct,
        stateLabel,
        stateColor,
        restWindow
      };
    });

    return {
      readinessScore,
      sleepHours: sleep,
      energyLevel: energy,
      domsLevel: doms,
      statusBadge,
      statusClass,
      recommendation,
      muscleRecoveryList
    };
  }

  // Módulo Legend 3: Generador de Reporte Completo en CSV (Compatible con Excel UTF-8 BOM)
  function escapeCsvCell(val) {
    let str = String(val ?? '').replace(/[\r\n]+/g, ' ').trim();
    // A quoted CSV field can still be evaluated as a spreadsheet formula.
    // Keep numeric measurements numeric, and export user text as literal text.
    if (typeof val === 'string' && /^[=+\-@]/.test(str)) str = "'" + str;
    if (str.includes(',') || str.includes('"') || str.includes(';')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function generateCsvReportContent(state, daysOrder = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']) {
    const rows = [];
    rows.push(['REPORTE OFICIAL RENDO FIT - PLANIFICADOR 4x12']);
    rows.push(['Fecha Exportacion', new Date().toISOString(), 'Plantilla Activa', state?.activeTemplate || 'default_ppl']);
    rows.push([]);

    // 1. Rutina Semanal y Marcas Configuradas
    rows.push(['1. RUTINA SEMANAL Y MARCAS CONFIGURADAS']);
    rows.push(['Dia', 'Enfoque', 'Ejercicio', 'Musculo', 'Equipo', 'Tipo Carga', 'Valor Carga', 'Series', 'Reps', 'Series Completadas', 'Modo Serie', 'RIR', '1RM Estimado (kg)', 'Marca Base Usuario']);

    for (const dayKey of daysOrder) {
      const day = state?.schedule?.[dayKey];
      if (!day) continue;
      if (!day.exercises || day.exercises.length === 0) {
        rows.push([day.dayName, day.title, 'Descanso / Sin ejercicios', '-', '-', '-', 0, 0, 0, 0, '-', '-', 0, 'No']);
        continue;
      }
      for (const ex of day.exercises) {
        const doneCount = (ex.completedSets || []).filter(Boolean).length;
        const e1rm = calculateE1RM(ex.loadType, ex.loadValue, ex.reps);
        rows.push([
          day.dayName,
          day.title,
          ex.name,
          ex.muscle,
          ex.equipment,
          ex.loadType === 'nivel' ? 'Nivel Polea' : ex.loadType === 'corporal' ? 'Peso corporal / lastre' : 'Kilogramos (kg)',
          ex.loadValue,
          ex.sets || 4,
          ex.reps || 12,
          `${doneCount}/${ex.sets || 4}`,
          ex.setMode || 'normal',
          ex.targetRir || 'RIR 2',
          e1rm,
          ex.userBase ? 'SI (Marca Base)' : 'No'
        ]);
      }
    }

    rows.push([]);
    // 2. Historial de Sesiones + Bitácora de Sensaciones
    rows.push(['2. HISTORIAL DE SESIONES Y BITACORA DE SENSACIONES']);
    rows.push(['Fecha ISO', 'Dia', 'Rutina', 'Series Hechas', 'Series Planeadas', 'Volumen (kg)', 'Duracion', 'Bitacora / Sensaciones']);
    for (const h of state?.history || []) {
      rows.push([
        h.dateISO,
        h.dayName,
        h.title,
        h.setsDone,
        h.setsPlanned,
        h.volumeKg,
        h.durationText || '-',
        h.sessionNote || 'Sin nota adicional'
      ]);
    }

    rows.push([]);
    // 3. Historial de Sobrecarga Progresiva (PRs)
    rows.push(['3. HISTORIAL DE SOBRECARGA PROGRESIVA (RECORDS / 1RM)']);
    rows.push(['Fecha ISO', 'Dia', 'Ejercicio', 'Carga Anterior', 'Nueva Carga', '1RM Estimado (kg)']);
    for (const pr of state?.progressionHistory || []) {
      rows.push([
        pr.dateISO,
        pr.dayName,
        pr.exerciseName,
        pr.prevLabel,
        pr.unitLabel,
        pr.loadType === 'nivel' || pr.loadType === 'corporal' || /^Nivel\b/i.test(pr.unitLabel || '') ? null : pr.e1rmKg
      ]);
    }

    rows.push([]);
    // 4. Registro Corporal Antropométrico
    rows.push(['4. REGISTRO CORPORAL ANTROPOMETRICO']);
    rows.push(['Fecha ISO', 'Peso (kg)', '% Grasa', 'Biceps (cm)', 'Pecho/Espalda (cm)', 'Cintura (cm)']);
    for (const bm of state?.bodyMetrics || []) {
      rows.push([
        bm.dateISO,
        bm.weightKg,
        bm.fatPct,
        bm.bicepsCm,
        bm.chestCm,
        bm.waistCm
      ]);
    }

    const csvBody = rows.map(r => r.map(escapeCsvCell).join(',')).join('\r\n');
    return '\uFEFF' + csvBody;
  }

  return {
    EXERCISE_SPRITE_CATALOG,
    EXERCISE_LIBRARY,
    ALTERNATIVE_MEDIA_DEFINITIONS,
    detectExerciseAnimationType,
    getExerciseSpriteInfo,
    renderExerciseIllustrationSVG,
    renderExerciseSprite,
    renderAnatomyMapSVG,
    calculateE1RM,
    getWarmupProtocolForDay,
    getWarmupStepVisual,
    WARMUP_SPRITE_CATALOG,
    calculatePlateBreakdown,
    calculate1RMZones,
    SET_MODE_CATALOG,
    RIR_ORDER,
    RIR_CATALOG,
    WORKOUT_TEMPLATES,
    calculateNutritionPlan,
    EXERCISE_ALTERNATIVES_MAP,
    getExerciseAlternatives,
    calculatePersonalizedExercise,
    generatePersonalizedSchedule,
    accommodateMissedDay,
    evaluateAchievements,
    buildConsistencyHeatmap,
    calculateReadinessAndMuscleRecovery,
    REPS_PRESETS,
    formatExerciseRepsSummary,
    getExerciseSetReps,
    generateCsvReportContent,
    computeAnalytics
  };
});

