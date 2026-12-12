(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./visual-engine.js'));else root.RendoTechniqueCatalog=factory(root.GYM_VISUALS);})(typeof globalThis==='object'?globalThis:this,function(visual){
 'use strict';
 const CUES={
  torso:'El torso cambia de inclinación respecto al inicio. Prueba a estabilizarlo, sin aumentar la carga.',
  arm:'El brazo se desplaza respecto al torso durante la flexión de codo. Revisa su apoyo o estabilización.',
  asymmetry:'Se aprecia una diferencia entre ambos lados en esta vista. Revisa el movimiento sin forzar el recorrido.',
  fast:'El ciclo visible fue rápido para esta revisión controlada. Prueba un ritmo más pausado.',
  knee:'La rodilla se flexiona más que al inicio de la bisagra. Revisa la diferencia entre bisagra de cadera y sentadilla.',
  calfKnee:'La rodilla cambia de flexión durante la elevación de talón de pie. Revisa su estabilidad sin bloquearla.',
  head:'La cabeza se inclina lateralmente respecto al inicio durante el encogimiento. Revisa su estabilidad.',
  plankLow:'La cadera aparece por debajo de la línea entre hombro y tobillo. Reajusta la posición y vuelve a comprobar el encuadre.',
  plankHigh:'La cadera aparece por encima de la línea entre hombro y tobillo. Reajusta la posición sin forzar la espalda.'
 };
 const FAMILIES={
  curl:{metric:'elbow',view:'lateral',posture:'upright',rest:145,peak:75,up:false,cues:['torso','arm','fast'],start:'Empieza con el codo extendido de forma cómoda, sin bloquearlo.',setup:'Mantén el brazo estable; verifica el apoyo cuando uses un banco o una máquina.'},
  row:{metric:'elbow',view:'lateral',posture:'upright',rest:145,peak:90,up:false,cues:['torso','fast'],start:'Empieza con los brazos al frente y los codos cómodamente extendidos.',setup:'Revisa el asiento, los apoyos y el trayecto de los manerales antes de tirar.'},
  pulldown:{metric:'elbow',view:'lateral',posture:'upright',rest:145,peak:95,up:false,cues:['torso','fast'],start:'Empieza con los brazos arriba y los codos cómodamente extendidos.',setup:'Ajusta la sujeción de muslos. El brazo se mueve durante el jalón: no se aplica la regla de brazo fijo del curl.'},
  press:{metric:'elbow',view:'lateral',posture:'upright',rest:115,peak:145,up:true,cues:['torso','fast'],start:'Empieza con los codos flexionados en la posición de retorno del press.',setup:'Ajusta asiento y agarres al ejercicio; extiende sin buscar el bloqueo del codo.'},
  overhead:{metric:'elbow',view:'lateral',posture:'upright',rest:110,peak:145,up:true,cues:['torso','fast'],start:'Empieza con las manos a la altura de los hombros y los codos flexionados.',setup:'Usa el respaldo previsto. No se evalúa la rotación de la mano ni el arqueo lumbar.'},
  triceps:{metric:'elbow',view:'lateral',posture:'upright',rest:110,peak:145,up:true,cues:['torso','arm','fast'],start:'Empieza con los codos flexionados y el brazo colocado según esta variante.',setup:'El ángulo inicial del brazo se calibra: arriba en extensiones sobre la cabeza y al costado en pushdown.'},
  dip:{metric:'elbow',view:'lateral',posture:'upright',rest:145,peak:105,up:false,cues:['fast'],start:'Empieza en la posición alta, con los codos cómodamente extendidos.',setup:'Verifica apoyos y asistencia; no fuerces profundidad. El detector no evalúa la tensión del hombro.'},
  squat:{metric:'knee',view:'lateral',posture:'upright',rest:150,peak:115,up:false,cues:['fast'],start:'Empieza de pie, con las rodillas cómodamente extendidas.',setup:'Usa un recorrido cómodo. No se corrige como error la inclinación natural del torso durante la sentadilla.'},
  legPress:{metric:'knee',view:'lateral',posture:'reclined',segmentStability:true,rest:145,peak:115,up:false,cues:['fast'],start:'Empieza cerca de la posición extendida, sin bloquear las rodillas.',setup:'Verifica respaldo, apoyos, topes y posición de los pies según la máquina. La cámara no comprueba el contacto de la pelvis ni la presión en la plataforma.'},
  kneeExtension:{metric:'knee',view:'lateral',posture:'seated',rest:115,peak:145,up:true,cues:['torso','fast'],start:'Empieza sentado, con las rodillas flexionadas.',setup:'Alinea la rodilla con el eje indicado por el fabricante y ajusta el rodillo. El detector no reconoce ese eje.'},
  kneeCurl:{metric:'knee',view:'lateral',posture:'seated',rest:145,peak:100,up:false,cues:['torso','fast'],start:'Empieza con las rodillas cómodamente extendidas.',setup:'Verifica eje de giro, rodillo y apoyos. Flexiona la rodilla; no se usa la dirección de la extensión de cuádriceps.'},
  hinge:{metric:'hip',view:'lateral',posture:'upright',rest:150,peak:125,up:false,cues:['knee','fast'],start:'Empieza de pie, con ligera flexión cómoda de rodillas.',setup:'La cadera se flexiona deliberadamente. No se emite la corrección de torso inmóvil ni se estima la curvatura lumbar.'},
  bridge:{metric:'hip',view:'lateral',posture:'horizontal',rest:150,peak:160,up:true,cues:['fast'],start:'Empieza con la pelvis abajo y la cadera flexionada.',setup:'Verifica el apoyo de hombros y pies y la posición del implemento. No se estima la extensión lumbar.'},
  lateral:{metric:'shoulder',view:'frontal',posture:'upright',rest:25,peak:65,up:true,bilateral:true,cues:['torso','asymmetry','fast'],start:'Empieza con ambos brazos abajo.',setup:'Eleva dentro de un recorrido cómodo. No se evalúan la rotación interna ni el espacio subacromial.'},
  pullover:{metric:'shoulder',view:'lateral',posture:'upright',rest:125,peak:45,up:false,cues:['torso','fast'],start:'Empieza con los brazos elevados hacia la polea.',setup:'Mantén una flexión de codos cómoda. El movimiento principal se estima en el hombro, no como un curl.'},
  fly:{metric:'wristSpread',unit:'% hombros',label:'Separación proyectada de manos',view:'frontal',posture:'upright',rest:230,peak:100,up:false,bilateral:true,cues:['torso','asymmetry','fast'],start:'Empieza con los brazos abiertos, sin forzar la apertura.',setup:'Revisa agarres y altura de poleas según la variante. Solo se mide la separación visible de manos: no profundidad, aducción horizontal real ni rotación del hombro.'},
  reverseFly:{metric:'wristSpread',unit:'% hombros',label:'Separación proyectada de manos',view:'frontal',posture:'upright',rest:100,peak:230,up:true,bilateral:true,cues:['torso','asymmetry','fast'],start:'Empieza con las manos próximas, al frente del cuerpo.',setup:'Abre los brazos dentro de un recorrido cómodo. La cámara no mide retracción escapular ni profundidad.'},
  hipOpen:{metric:'kneeSpread',unit:'% caderas',label:'Separación proyectada de rodillas',view:'frontal',posture:'seated',rest:140,peak:210,up:true,bilateral:true,cues:['torso','asymmetry','fast'],start:'Empieza con las rodillas próximas en el ajuste cómodo de la máquina.',setup:'Comprueba asiento y almohadillas. No se evalúan la presión de los apoyos ni la rotación interna de cadera.'},
  hipClose:{metric:'kneeSpread',unit:'% caderas',label:'Separación proyectada de rodillas',view:'frontal',posture:'seated',rest:210,peak:140,up:false,bilateral:true,cues:['torso','asymmetry','fast'],start:'Empieza con las rodillas separadas, sin forzar la apertura.',setup:'Comprueba asiento y almohadillas. La dirección de este ejercicio es opuesta a la máquina abductora.'},
  hipCable:{metric:'hipSide',view:'frontal',posture:'upright',rest:12,peak:25,up:true,unilateral:true,cues:['torso','fast'],start:'Empieza con la pierna de trabajo próxima a la posición vertical.',setup:'Selecciona la pierna de trabajo. Comprueba tobillera, cable y apoyo; la cámara no ve tensión ni anclajes.'},
  calf:{metric:'ankle',view:'lateral',posture:'upright',adaptive:12,cues:['calfKnee','fast'],start:'Empieza con el talón en tu posición neutra cómoda y mantente un instante.',setup:'Deben verse rodilla, tobillo, talón y punta del pie. Si la plataforma o la máquina los oculta, se suspende el conteo.'},
  shrug:{metric:'shrug',unit:'% torso',label:'Distancia proyectada oreja-hombro',view:'frontal',posture:'upright',adaptive:-8,cues:['head','fast'],start:'Empieza con los hombros relajados y la cabeza estable.',setup:'Se estima la elevación de hombros, no rotaciones ni activación del trapecio.'},
  legRaise:{metric:'hip',view:'lateral',posture:'upright',rest:150,peak:115,up:false,cues:['fast'],start:'Empieza suspendido con las piernas abajo y sin balanceo.',setup:'Verifica la barra y el agarre. Se observa flexión de cadera, no activación abdominal ni seguridad del agarre.'},
  trunk:{metric:'hip',view:'lateral',posture:'any',count:false,cues:[],start:'Colócate en la posición indicada para este ejercicio.',setup:'Vista parcial: hombro-cadera-rodilla no distingue flexión de columna de bisagra de cadera. Se muestra el ángulo, sin contar ni emitir correcciones de columna.'},
  guided:{metric:'guide',view:'frontal',posture:'any',count:false,cues:[],start:'Colócate según la guía del ejercicio.',setup:'Seguimiento visual y guía específica. Esta vista no permite verificar el componente de rotación o la secuencia completa; no hay conteo ni correcciones automáticas.'},
  plank:{metric:'plank',view:'lateral',posture:'horizontal',count:false,hold:true,cues:['plankLow','plankHigh'],start:'Adopta la plancha sobre antebrazos y mantén el teléfono fijo.',setup:'Se observa la alineación proyectada de hombro, cadera y tobillo. No se evalúa la contracción abdominal ni la curvatura lumbar.'}
 };
 const assignments={
  curl:['cable-bicep-curl','hammer-curl','preacher-machine-curl','machine-bicep-curl','concentration-curl','high-cable-bicep-curl','crossbody-hammer-curl','cable-ezbar-curl'],
  row:['machine-wide-back','seated-cable-row','dumbbell-row','chest-supported-dumbbell-row'],
  pulldown:['pulley-narrow-back','wide-cable-pulldown','machine-lat-pulldown','face-pull'],
  press:['chest-press','incline-chest-press','dumbbell-bench-press'],
  overhead:['shoulder-press','dumbbell-shoulder-press','arnold-press'],
  triceps:['tricep-pushdown','straight-bar-pushdown','tricep-overhead','mid-cable-overhead-triceps','dumbbell-overhead-triceps','ezbar-skullcrusher','machine-dips'],
  dip:['bench-dip','assisted-dip'],
  squat:['hack-squat','goblet-squat','dumbbell-lunge','low-cable-squat','cable-belt-squat','dumbbell-sumo-squat','bulgarian-split-squat'],
  legPress:['leg-press','low-foot-leg-press','high-foot-leg-press','wide-foot-leg-press'],
  kneeExtension:['quad-extension'],kneeCurl:['hamstring-curl','seated-hamstring-curl'],
  hinge:['romanian-deadlift','dumbbell-romanian-deadlift','barbell-good-morning','cable-pull-through'],
  bridge:['hip-thrust','barbell-glute-bridge'],
  lateral:['lateral-raise','cable-lateral-raise','machine-lateral-raise','seated-dumbbell-lateral-raise'],
  pullover:['cable-pullover','straight-bar-cable-pullover','dumbbell-pullover'],
  fly:['pec-deck-fly','cable-crossover','incline-dumbbell-fly','mid-cable-chest-fly','low-to-high-cable-fly','single-arm-cable-chest-fly'],
  reverseFly:['rear-delt-shrugs','chest-supported-reverse-fly','reverse-cable-fly'],
  hipOpen:['hip-abductor'],hipClose:['hip-adductor'],hipCable:['cable-hip-adduction','cable-hip-abduction'],
  calf:['calf-raise','seated-calf-raise','cable-calf-raise','leg-press-calf-raise','single-leg-dumbbell-calf'],
  shrug:['dumbbell-shrug','cable-shrug','machine-shrug'],legRaise:['hanging-leg-raise'],trunk:['cable-crunch-abs','machine-ab-crunch']
 };
 const overrides={
  'preacher-machine-curl':{posture:'seated'},'machine-bicep-curl':{posture:'seated'},'concentration-curl':{posture:'seated',unilateral:true},
  'high-cable-bicep-curl':{view:'frontal',bilateral:true,cues:['torso','arm','asymmetry','fast'],start:'Empieza con los brazos elevados a los costados y los codos cómodamente extendidos.',setup:'La regla de brazo estable se calibra con los brazos elevados, no exige pegarlos al torso.'},
  'crossbody-hammer-curl':{view:'frontal',unilateral:true,cues:['torso','fast'],setup:'Selecciona el brazo de trabajo. La trayectoria cruzada es intencional: no se aplica la regla de codo pegado al torso.'},
  'dumbbell-row':{posture:'horizontal',unilateral:true,cues:['fast']},'chest-supported-dumbbell-row':{posture:'inclined'},
  'face-pull':{rest:140,peak:100,start:'Empieza con los brazos al frente orientados hacia la polea, no sobre la cabeza.',setup:'Selecciona un ajuste de polea apropiado y dirige la cuerda hacia el rostro. El brazo se mueve deliberadamente; no se evalúan la rotación externa ni la posición de las escápulas.'},
  'incline-chest-press':{posture:'inclined'},'dumbbell-bench-press':{posture:'horizontal',cues:['fast']},
  'arnold-press':{setup:'Se estima extensión del codo durante el press, pero no se evalúa la rotación propia del press Arnold.'},
  'ezbar-skullcrusher':{posture:'horizontal',cues:['arm','fast']},'machine-dips':{posture:'seated',cues:['torso','fast'],setup:'Empuja los manerales hacia abajo. El brazo puede moverse según la máquina: no se aplica la regla de brazo fijo del pushdown.'},
  'dumbbell-lunge':{unilateral:true,start:'Empieza en zancada estática, con la rodilla delantera cómodamente extendida.',setup:'Selecciona la pierna adelantada como lado de trabajo. Mantén el apoyo estable y usa un recorrido cómodo.'},'bulgarian-split-squat':{unilateral:true,start:'Empieza en la posición alta de la sentadilla búlgara, con el pie trasero apoyado en el banco.',setup:'Selecciona la pierna adelantada como lado de trabajo. Revisa el banco y el apoyo del pie trasero; no se evalúa su presión.'},
  'hamstring-curl':{posture:'horizontal',cues:['fast']},
  'hack-squat':{posture:'uprightOrInclined',segmentStability:true,setup:'La inclinación fija del respaldo es propia de la máquina Hack. Revisa sus apoyos y topes; no se comprueba el contacto con el respaldo. Mantén el teléfono fijo y las piernas visibles de perfil.'},
  'cable-lateral-raise':{bilateral:false,unilateral:true,cues:['torso','fast']},
  'seated-dumbbell-lateral-raise':{posture:'seated'},
  'dumbbell-pullover':{posture:'horizontal',rest:105,peak:145,up:true,cues:['fast'],start:'Empieza con los brazos arriba del pecho, aproximadamente perpendiculares al torso.',setup:'La dirección inicial es distinta del pull-over en polea alta. No fuerces el descenso detrás de la cabeza.'},
  'incline-dumbbell-fly':{metric:'guide',count:false,cues:[],posture:'inclined',setup:'La apertura en banco inclinado se desplaza en profundidad y esta cámara 2D no la mide con fiabilidad. Usa la guía y la vista previa; no se cuenta ni se compara con un cruce de pie.'},
  'single-arm-cable-chest-fly':{metric:'guide',count:false,cues:[],unilateral:true,setup:'La apertura unilateral cruza un plano de profundidad: no se usa la distancia entre ambas manos para contar una sola. Sigue la guía de esta variante.'},
  'low-to-high-cable-fly':{setup:'La trayectoria ascendente es propia de esta variante. Solo se mide separación proyectada de manos, no se penaliza elevarlas ni se evalúa profundidad.'},
  'chest-supported-reverse-fly':{metric:'guide',posture:'inclined',count:false,cues:[],setup:'Con el torso inclinado, la apertura posterior queda en profundidad. No se aplican los umbrales de una apertura de pie.'},
  'cable-hip-adduction':{signedHip:true,setup:'Selecciona la pierna de trabajo. Empieza ligeramente abierta y cruza hacia dentro de forma cómoda; la dirección es opuesta a abducción.',rest:15,peak:-5,up:false},
  'seated-calf-raise':{posture:'seated',cues:['fast']},'leg-press-calf-raise':{posture:'reclined',cues:['fast'],setup:'Mantén la posición de piernas indicada por la máquina y mueve los tobillos. Se mide el pie, no la flexión de rodilla de una prensa normal; deben verse talón y punta.'},'single-leg-dumbbell-calf':{unilateral:true},
  'low-foot-leg-press':{setup:'Confirma la variante de pies bajos en la plataforma según las instrucciones de tu máquina, sin forzar la flexión. La cámara lateral cuenta el movimiento de rodilla, pero no verifica la altura ni la presión de los pies.'},
  'high-foot-leg-press':{setup:'Confirma la variante de pies en la parte alta de la plataforma. La cámara lateral observa la rodilla, pero no verifica la altura de los pies, el contacto de la pelvis ni la presión.'},
  'wide-foot-leg-press':{setup:'Confirma una separación cómoda de pies para la variante amplia. La cámara de perfil no comprueba apertura de pies, rotación de cadera ni alineación medial de las rodillas.'}
 };
 const profiles={};
 const entries=new Map([...visual.EXERCISE_LIBRARY,...visual.ALTERNATIVE_MEDIA_DEFINITIONS].map(e=>[e.spriteType,e]));
 for(const [family,ids] of Object.entries(assignments))for(const id of ids){if(profiles[id]||!entries.has(id))throw Error('Perfil de cámara duplicado o desconocido: '+id);const e=entries.get(id),config={...FAMILIES[family],...overrides[id]};profiles[id]={id,exerciseId:id,name:e.name,equipment:e.equipment,category:'training',family,count:true,unit:'°',label:'Ángulo proyectado',...config};}
 for(const id of entries.keys())if(!profiles[id])throw Error('Falta perfil de cámara: '+id);
 const warmupFamilies={'arm-elbow-curl':'curl','glute-bridge':'bridge','core-plank':'plank'};
 for(const [id,e] of Object.entries(visual.WARMUP_SPRITE_CATALOG)){const family=warmupFamilies[id]||'guided';profiles['warmup:'+id]={id:'warmup:'+id,exerciseId:id,name:e.title,equipment:'Calentamiento',category:'warmup',family,count:true,unit:'°',label:'Ángulo proyectado',...FAMILIES[family],instruction:e.instruction,setup:e.instruction+' '+FAMILIES[family].setup};}
 for(const [id,family] of [['curl','curl'],['squat','squat'],['lateral','lateral']])profiles[id]={id,name:({curl:'Curl de pie, práctica sin carga',squat:'Sentadilla sin carga',lateral:'Elevación lateral, práctica sin carga'})[id],equipment:'Sin carga',category:'practice',family,count:true,unit:'°',label:'Ángulo proyectado',...FAMILIES[family]};
 for(const profile of Object.values(profiles)){
  if(profile.metric==='elbow'){
   profile.initialArm=({curl:[0,40],row:[60,130],pulldown:[120,180],press:[35,140],overhead:[35,130],triceps:[0,45],dip:[0,65]})[profile.family];
   if(['preacher-machine-curl','concentration-curl'].includes(profile.id))profile.initialArm=[15,85];
   if(profile.id==='machine-bicep-curl')profile.initialArm=[0,100];
   if(profile.id==='high-cable-bicep-curl')profile.initialArm=[65,130];
   if(profile.id==='face-pull')profile.initialArm=[55,125];
   if(profile.id==='seated-cable-row')profile.initialArm=[15,130];
   if(['tricep-overhead','mid-cable-overhead-triceps','dumbbell-overhead-triceps'].includes(profile.id))profile.initialArm=[110,180];
   if(profile.id==='ezbar-skullcrusher')profile.initialArm=[60,130];
   if(profile.id==='machine-dips')profile.initialArm=[0,70];
  }
  if(profile.label==='Ángulo proyectado')profile.label=({elbow:'Flexión proyectada del codo',knee:'Flexión proyectada de rodilla',hip:'Ángulo hombro–cadera–rodilla',shoulder:'Ángulo proyectado brazo–torso',hipSide:'Desviación lateral de la pierna',ankle:'Ángulo rodilla–tobillo–pie',plank:'Alineación hombro–cadera–tobillo',guide:'Sin medición geométrica'})[profile.metric]||profile.label;
  profile.limits='Estimación 2D del movimiento visible; no evalúa carga, dolor, activación muscular, curvatura de columna, tensión de cables, anclajes, topes ni ajuste de la máquina. '+(profile.count===false?'Sin conteo automático.':'Las repeticiones son estimadas; los umbrales no son objetivos de profundidad ni amplitud que debas forzar.');
  profile.guide=(profile.view==='lateral'?'Coloca la cámara de perfil.':'Coloca la cámara de frente.')+' Deben verse los segmentos indicados sin que el equipo los oculte. '+profile.start+' '+profile.setup;
  if(profile.unilateral)profile.guide+=' Elige explícitamente el lado de trabajo antes de iniciar.';
 }
 // Match only an explicit sprite identifier or an exact known name/alias.
 // Never borrow the media engine's fuzzy fallback for an unknown custom exercise.
 const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const names=new Map();for(const e of entries.values())for(const name of [e.name,...(e.aliases||[])])names.set(normalize(name),e.spriteType);
 const legacyNames={
  'Espalda en polea con agarre estrecho':'pulley-narrow-back',
  'Espalda con agarre amplio en máquina':'machine-wide-back',
  'Remo horizontal sentado en polea baja':'seated-cable-row',
  'Aperturas en máquina Contractora (Pec Deck)':'pec-deck-fly',
  'Extensión de tríceps en polea alta (Pushdown)':'tricep-pushdown',
  'Prensa de piernas inclinada (Leg Press)':'leg-press',
  'Elevación de talones en máquina (Gemelos)':'calf-raise',
  'Press militar de hombros en máquina':'shoulder-press',
  'Face Pull en polea alta con cuerda':'face-pull',
  'Vuelos posteriores en máquina (Rear Delt)':'rear-delt-shrugs',
  'Press de pecho convergente en máquina':'chest-press',
  'Prensa de piernas (Pies en parte alta)':'high-foot-leg-press',
  'Elevación de talones sentado (Sóleo)':'seated-calf-raise'
 };
 for(const [name,id] of Object.entries(legacyNames))names.set(normalize(name),id);
 function resolve(exercise){if(exercise?.spriteType&&exercise.spriteType!=='auto')return profiles[exercise.spriteType]?.category==='training'?exercise.spriteType:null;return names.get(normalize(exercise?.name))||null;}
 return {PROFILES:profiles,FAMILIES,CUES,resolve};
});
