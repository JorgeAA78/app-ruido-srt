export interface KnowledgeChunk {
  id: string;
  sourceDoc:
    | "Resolución S.R.T. N° 85/12"
    | "Instructivo Protocolo Ruido (Res. S.R.T. N° 85/12)"
    | "Plantilla Protocolo Ruido (Excel / PDF Anexo)"
    | "Guía Práctica N° 2 SRT - El Ruido en el Ambiente Laboral";
  section: string;
  reference: string;
  keywords: string[];
  content: string;
}

/**
 * BASE DOCUMENTAL CERRADA Y EXCLUSIVA DEL AGENTE DE IA.
 * Contiene únicamente la información presente en los 4 archivos compartidos por el usuario:
 * 1) Resolución S.R.T. N° 85/12 (PDF 10 págs.)
 * 2) Instructivo para completar el Protocolo de Medición de Ruido (PDF 6 págs. y hoja INSTRUCTIVO del Excel)
 * 3) Plantilla del Protocolo de Medición de Ruido en el Ambiente Laboral (Excel 4 hojas y PDF 3 págs.)
 * 4) Guía Práctica N° 2 - Gerencia de Prevención - SRT: "El Ruido en el Ambiente Laboral" (PDF 13 págs.)
 */
export const STRICT_KNOWLEDGE_BASE: KnowledgeChunk[] = [
  // =========================================================================
  // 1. RESOLUCIÓN S.R.T. N° 85/12
  // =========================================================================
  {
    id: "res-85-12-encabezado-considerandos",
    sourceDoc: "Resolución S.R.T. N° 85/12",
    section: "Visto y Considerandos",
    reference: "Res. S.R.T. N° 85/12, págs. 1-3 (25 de enero de 2012)",
    keywords: [
      "resolucion", "85/12", "srt", "expediente", "1511/10", "ley", "19587", "24557",
      "25212", "decreto", "1057", "249", "art", "prevencion", "siniestralidad", "factores fisicos",
      "protocolo estandarizado", "guia practica", "25 ene 2012", "manuel belgrano"
    ],
    content: `Resolución S.R.T. N° 85/12 (Buenos Aires, 25 de enero de 2012).
Visto el Expediente N° 1.511/10 del Registro de la Superintendencia de Riesgos del Trabajo (S.R.T.), las Leyes N° 19.587, N° 24.557 y N° 25.212, y los Decretos N° 1.057 (11/11/2003) y N° 249 (20/03/2007).
Considerandos principales:
- Ley 24.557 (L.R.T.), art. 1°, ap. 2°, inc. a): uno de los objetivos fundamentales del Sistema es la reducción de la siniestralidad a través de la prevención de los riesgos derivados del trabajo.
- Ley 24.557, art. 4°: empleadores, trabajadores y A.R.T. están obligados a adoptar las medidas legalmente previstas para prevenir eficazmente los riesgos del trabajo y asumir el cumplimiento de las normas sobre higiene y seguridad.
- Ley 19.587, art. 4°, inc. b): la normativa relativa a Higiene y Seguridad en el Trabajo comprende normas técnicas, medidas sanitarias, precautorias, de tutela y de cualquier otra índole para prevenir, reducir, eliminar o aislar riesgos.
- Ley 19.587, art. 5°, inc. l) y ñ): método básico de ejecución mediante medios científicos y técnicos adecuados y actualizados, y difusión de recomendaciones y técnicas de prevención.
- Ley 19.587, art. 6°, inc. b): la reglamentación debe considerar especialmente los factores físicos: cubaje, ventilación, temperatura, carga térmica, presión, humedad, iluminación, ruidos, vibraciones y radiaciones ionizantes.
- Se considera imprescindible contar con mediciones confiables, claras y de fácil interpretación mediante un protocolo estandarizado de medición de ruido, y la S.R.T. publicará en www.srt.gob.ar una guía práctica sobre ruido.`,
  },
  {
    id: "res-85-12-articulos",
    sourceDoc: "Resolución S.R.T. N° 85/12",
    section: "Parte Resolutiva (Artículos 1° a 6°)",
    reference: "Res. S.R.T. N° 85/12, págs. 3-4",
    keywords: [
      "articulo", "obligatorio", "validez", "12 meses", "doce meses", "vigencia", "30 dias habiles",
      "guia practica", "gerencia de prevencion", "boletin oficial", "gonzalez gaviola", "anexo",
      "cuanto dura", "vencimiento", "renovar", "frecuencia medicion"
    ],
    content: `Resolución S.R.T. N° 85/12 - Parte Resolutiva (firmada por Dr. Juan H. González Gaviola, Superintendente de Riesgos del Trabajo):
- ARTÍCULO 1°: Apruébase el Protocolo para la Medición del nivel de Ruido en el Ambiente Laboral, que como Anexo forma parte integrante de la resolución, y que será de uso obligatorio para todos aquellos que deban medir el nivel de ruido conforme las previsiones de la Ley de Higiene y Seguridad en el Trabajo N° 19.587 y sus normas reglamentarias.
- ARTÍCULO 2°: Establécese que los valores de la medición del nivel de ruido en el ambiente laboral, cuyos datos se plasmarán en el protocolo aprobado en el artículo anterior, tendrán una validez de doce (12) meses.
- ARTÍCULO 3°: A los efectos de realizar la medición a la que hace referencia el artículo 1° podrá consultarse una Guía Práctica que se publicará en la página web de la Superintendencia de Riesgos del Trabajo (S.R.T.): www.srt.gob.ar.
- ARTÍCULO 4°: Facúltase a la Gerencia de Prevención de la S.R.T. a modificar o actualizar el Anexo de la resolución.
- ARTÍCULO 5°: La resolución entrará en vigencia a los treinta (30) días hábiles contados a partir del día siguiente de su publicación en el Boletín Oficial de la República Argentina.
- ARTÍCULO 6°: Comuníquese, publíquese, dése a la Dirección Nacional del Registro Oficial y archívese.`,
  },

  // =========================================================================
  // 2. PLANTILLA DEL PROTOCOLO (3 HOJAS: DATOS, GRILLA 1, GRILLA 2)
  // =========================================================================
  {
    id: "protocolo-estructura-hojas",
    sourceDoc: "Plantilla Protocolo Ruido (Excel / PDF Anexo)",
    section: "Estructura General del Protocolo (Hojas 1/3, 2/3 y 3/3)",
    reference: "Anexo Res. S.R.T. N° 85/12 (Excel DATOS, GRILLA 1, GRILLA 2 y PDF 3 hojas)",
    keywords: [
      "protocolo", "hoja", "datos", "grilla 1", "grilla 2", "anexo", "formulario", "planilla",
      "excel", "firma", "profesional", "registro", "aclaracion", "campos", "secciones"
    ],
    content: `El Anexo "PROTOCOLO DE MEDICIÓN DE RUIDO EN EL AMBIENTE LABORAL" consta de 3 hojas oficiales (más la hoja de Instructivo), todas con espacio al pie para "Firma, aclaración y registro del Profesional interviniente":
- Hoja 1/3 (DATOS):
  * Datos del establecimiento: (1) Razón Social, (2) Dirección, (3) Localidad, (4) Provincia, (5) C.P., (6) C.U.I.T.
  * Datos para la medición: (7) Marca, modelo y número de serie del instrumento utilizado; (8) Fecha del certificado de calibración del instrumento utilizado en la medición; (9) Fecha de la medición; (10) Hora de inicio; (11) Hora finalización; (12) Horarios/turnos habituales de trabajo; (13) Describa las condiciones normales y/o habituales de trabajo; (14) Describa las condiciones de trabajo al momento de la medición.
  * Documentación que se adjuntará a la medición: (15) Certificado de calibración, (16) Plano o croquis.
- Hoja 2/3 (GRILLA 1 - DATOS DE LA MEDICIÓN):
  * Encabezado del establecimiento: (17) Razón social, (18) C.U.I.T., (19) Dirección, (20) Localidad, (21) C.P., (22) Provincia.
  * Columnas de la grilla: (23) Punto de medición, (24) Sector, (25) Puesto / Puesto tipo / Puesto móvil, (26) Tiempo de exposición del trabajador (Te, en horas), (27) Tiempo de integración (tiempo de medición), (28) Características generales del ruido a medir (continuo / intermitente / de impulso o de impacto), (29) Ruido de impulso o de impacto - Nivel pico de presión acústica ponderado C (LC pico, en dBC), (30) Sonido continuo o intermitente - Nivel de presión acústica integrado (LAeq,Te en dBA), (31) Resultado de la suma de las fracciones, (32) Dosis (en porcentaje %), (33) ¿Cumple con los valores de exposición diaria permitidos? (SI / NO).
  * Pie de grilla: (34) Información adicional.
- Hoja 3/3 (GRILLA 2 - Análisis de los Datos y Mejoras a Realizar):
  * Encabezado del establecimiento: (35) Razón social, (36) C.U.I.T., (37) Dirección, (38) Localidad, (39) C.P., (40) Provincia.
  * Cuadro de análisis: (41) Conclusiones y (42) Recomendaciones para adecuar el nivel de ruido a la legislación vigente.`,
  },

  // =========================================================================
  // 3. INSTRUCTIVO DEL PROTOCOLO (ÍTEMS 1 AL 42)
  // =========================================================================
  {
    id: "instructivo-1-a-6",
    sourceDoc: "Instructivo Protocolo Ruido (Res. S.R.T. N° 85/12)",
    section: "Ítems 1 a 6 — Datos del establecimiento",
    reference: "Instructivo Anexo Res. S.R.T. N° 85/12, puntos 1 a 6 (y repeticiones 17-22, 35-40)",
    keywords: [
      "razon social", "direccion", "domicilio real", "localidad", "provincia", "codigo postal",
      "cp", "cuit", "establecimiento", "punto 1", "punto 2", "punto 3", "punto 4", "punto 5", "punto 6"
    ],
    content: `Instructivo puntos 1 a 6 (y equivalentes 17-22 en Grilla 1 y 35-40 en Grilla 2):
1) Identificación del establecimiento, explotación o centro de trabajo donde se realiza la medición de ruido (razón social completa).
2) Domicilio real del establecimiento, explotación o centro de trabajo donde se realiza la medición.
3) Localidad del establecimiento, explotación o centro de trabajo donde se realiza la medición.
4) Provincia en la cual se encuentra radicado el establecimiento, explotación o centro de trabajo donde se realiza la medición.
5) Código Postal del establecimiento, explotación o centro de trabajo donde se realiza la medición.
6) C.U.I.T. de la empresa o institución.`,
  },
  {
    id: "instructivo-7-a-14",
    sourceDoc: "Instructivo Protocolo Ruido (Res. S.R.T. N° 85/12)",
    section: "Ítems 7 a 14 — Datos para la medición e instrumento",
    reference: "Instructivo Anexo Res. S.R.T. N° 85/12, puntos 7 a 14",
    keywords: [
      "instrumento", "marca", "modelo", "numero de serie", "decibelimetro", "sonometro", "dosimetro",
      "clase 2", "tipo 2", "iram 4074", "iec 804", "detector de pico", "calibracion", "laboratorio",
      "fecha", "mas de un dia", "hora inicio", "hora finalizacion", "jornada laboral", "turnos",
      "condiciones normales", "condiciones medicion", "punto 7", "punto 8", "punto 9", "punto 10",
      "punto 11", "punto 12", "punto 13", "punto 14"
    ],
    content: `Instructivo puntos 7 a 14:
7) Marca, modelo y número de serie del instrumento utilizado en la medición. Las mediciones de nivel sonoro continuo equivalente se efectuarán con un medidor de nivel sonoro integrador (decibelímetro), o con un dosímetro, que cumplan como mínimo con las exigencias señaladas para un instrumento Clase o Tipo 2, establecidas en las normas IRAM 4074 e IEC 804. Las mediciones de nivel sonoro pico se realizarán con un medidor de nivel sonoro con detector de pico.
8) Fecha de la última calibración realizada en laboratorio al instrumento empleado en la medición.
9) Fecha de la medición, o indicar en el caso de que el estudio lleve más de un día la fecha de la primera y de la última medición.
10) Hora de inicio de la primera medición.
11) Hora de finalización de la última medición.
12) Indicar la duración de la jornada laboral en el establecimiento (en horas), la que deberá tenerse en cuenta para que la medición de ruido sea representativa de una jornada habitual.
13) Detallar las condiciones normales y/o habituales de los puestos de trabajo a evaluar: enumeración y descripción de las fuentes de ruido presentes, condición de funcionamiento de las mismas.
14) Detallar las condiciones de trabajo al momento de efectuar la medición de los puestos de trabajo a evaluar (si son diferentes a las condiciones normales descritas en el punto 13).`,
  },
  {
    id: "instructivo-15-16",
    sourceDoc: "Instructivo Protocolo Ruido (Res. S.R.T. N° 85/12)",
    section: "Ítems 15 y 16 — Documentación adjunta obligatoria",
    reference: "Instructivo Anexo Res. S.R.T. N° 85/12, puntos 15 y 16",
    keywords: [
      "adjuntar", "documentacion", "certificado de calibracion", "laboratorio", "plano", "croquis",
      "dimensiones", "sectores", "puestos", "puntos de medicion", "punto 15", "punto 16"
    ],
    content: `Instructivo puntos 15 y 16 (Documentación que se adjuntará a la medición):
15) Adjuntar copia del certificado de calibración del equipo, expedido por un laboratorio.
16) Adjuntar plano o croquis del establecimiento, indicando los puntos en los que se realizaron las mediciones. El croquis deberá contar, como mínimo, con dimensiones, sectores y puestos.`,
  },
  {
    id: "instructivo-23-a-28",
    sourceDoc: "Instructivo Protocolo Ruido (Res. S.R.T. N° 85/12)",
    section: "Ítems 23 a 28 — Puesto, exposición, integración y tipo de ruido",
    reference: "Instructivo Anexo Res. S.R.T. N° 85/12, puntos 23 a 28",
    keywords: [
      "punto de medicion", "sector", "puesto de trabajo", "puesto tipo", "puesto movil", "dosimetria",
      "tiempo de exposicion", "te", "periodos", "tiempo de integracion", "ciclo tipico", "horas",
      "minutos", "caracteristicas", "tipo de ruido", "continuo", "intermitente", "impulso", "impacto",
      "punto 23", "punto 24", "punto 25", "punto 26", "punto 27", "punto 28"
    ],
    content: `Instructivo puntos 23 a 28:
23) Punto de medición: Indicar mediante un número el puesto o puesto tipo donde realiza la medición, el cual deberá coincidir con el del plano o croquis que se adjunta al Protocolo.
24) Sector de la empresa donde se realiza la medición.
25) Puesto de trabajo: se debe indicar el lugar físico dentro del sector de la empresa donde se realiza la medición. Si existen varios puestos que son similares, se podrá tomarlos en conjunto como puesto tipo y en el caso de que se deba analizar un puesto móvil se deberá realizar la medición al trabajador mediante una dosimetría.
26) Indicar el tiempo que los trabajadores se exponen al ruido en el puesto de trabajo. Cuando la exposición diaria se componga de dos o más períodos a distintos niveles de ruido, indicar la duración de cada uno de esos períodos.
27) Tiempo de integración o de medición: éste debe representar como mínimo un ciclo típico de trabajo, teniendo en cuenta los horarios y turnos de trabajo y debe ser expresado en horas o minutos.
28) Indicar el tipo de ruido a medir: continuo o intermitente / ruido de impulso o de impacto.`,
  },
  {
    id: "instructivo-29-a-34",
    sourceDoc: "Instructivo Protocolo Ruido (Res. S.R.T. N° 85/12)",
    section: "Ítems 29 a 34 — LCpico, LAeq, Suma de fracciones, Dosis y Cumplimiento",
    reference: "Instructivo Anexo Res. S.R.T. N° 85/12, puntos 29 a 34",
    keywords: [
      "lcpico", "pico", "ponderado c", "dbc", "laeq", "dba", "suma de fracciones", "c1/t1",
      "adjuntar calculos", "3 segundos", "estables", "dosis", "porcentaje", "dosimetro", "3db",
      "85 dba", "8 horas", "295/03", "anexo v", "cumple", "si o no", "informacion adicional",
      "punto 29", "punto 30", "punto 31", "punto 32", "punto 33", "punto 34"
    ],
    content: `Instructivo puntos 29 a 34:
29) Indicar el nivel pico ponderado C de presión acústica obtenido para el ruido de impulso o impacto, LCpico en dBC, obtenido con un medidor de nivel sonoro con detector de pico (Ver Anexo V, de la Resolución MTEySS 295/03).
30) Indicar el nivel de presión acústica correspondiente a la jornada laboral completa, midiendo el nivel sonoro continuo equivalente (LAeq,Te, en dBA). Cuando la exposición diaria se componga de dos o más períodos a distintos niveles de ruido, indicar el nivel sonoro continuo equivalente de cada uno de esos períodos. (NOTA: Completar este campo sólo cuando no se cumpla con la condición del punto 31).
31) Cuando la exposición diaria se componga de dos o más períodos a distintos niveles de ruido, y luego de haber completado las correspondientes celdas para cada uno de esos períodos (ver referencias 27 y 30), en esta columna se deberá indicar el resultado de la suma de las siguientes fracciones: C1 / T1 + C2 / T2 +...+ Cn / Tn (Ver Anexo V, de la Resolución MTEySS 295/03). Adjuntar los cálculos. (NOTA: Completar este campo sólo para sonidos con niveles estables de por lo menos 3 segundos).
32) Indicar la dosis de ruido (en porcentaje), obtenida mediante un dosímetro fijado para un índice de conversión de 3dB y un nivel sonoro equivalente de 85 dBA como criterio para las 8 horas de jornada laboral (Ver Anexo V, de la Resolución MTEySS 295/03). (NOTA: Completar este campo sólo cuando la medición se realice con un dosímetro).
33) Indicar si se cumple con el nivel de ruido máximo permitido para el tiempo de exposición. Responder: SI o NO.
34) Espacio para agregar información adicional de importancia.`,
  },
  {
    id: "instructivo-41-42",
    sourceDoc: "Instructivo Protocolo Ruido (Res. S.R.T. N° 85/12)",
    section: "Ítems 41 y 42 — Conclusiones y Recomendaciones",
    reference: "Instructivo Anexo Res. S.R.T. N° 85/12, puntos 41 y 42",
    keywords: [
      "conclusiones", "recomendaciones", "mejoras", "analisis", "adecuar", "legislacion vigente",
      "hoja 3", "grilla 2", "punto 41", "punto 42"
    ],
    content: `Instructivo puntos 41 y 42 (Hoja 3/3 - Grilla 2):
41) Indicar las conclusiones a las que se arribó, una vez analizados los resultados obtenidos en las mediciones.
42) Indicar las recomendaciones, después de analizar las conclusiones, para adecuar el nivel de ruido a la legislación vigente.`,
  },

  // =========================================================================
  // 4. GUÍA PRÁCTICA N° 2 - GERENCIA DE PREVENCIÓN - SRT
  // =========================================================================
  {
    id: "guia-intro-sonido-ruido-frecuencia",
    sourceDoc: "Guía Práctica N° 2 SRT - El Ruido en el Ambiente Laboral",
    section: "Introducción, Efectos Generales, Sonido, Ruido, Frecuencia, Infrasonido y Ultrasonido",
    reference: "Guía Práctica N° 2 SRT, págs. 1-2",
    keywords: [
      "introduccion", "efectos", "perdida auditiva", "acufenos", "comunicacion", "estres",
      "nerviosismo", "digestivo", "cardiovasculares", "rendimiento", "accidentes", "comportamiento",
      "sonido", "ruido", "subjetiva", "frecuencia", "hertz", "hz", "20 hz", "20000 hz", "audible",
      "graves", "agudos", "infrasonido", "ultrasonido", "torno", "aserradero", "aire comprimido"
    ],
    content: `Guía Práctica N° 2 SRT (págs. 1-2):
- Efectos que sufren las personas expuestas al ruido: Pérdida de capacidad auditiva; Acufenos; Interferencia en la comunicación; Malestar, estrés, nerviosismo; Trastornos del aparato digestivo; Efectos cardiovasculares; Disminución del rendimiento laboral; Incremento de accidentes; Cambios en el comportamiento social. En muchos casos es técnicamente viable controlar el exceso de ruido aplicando técnicas de ingeniería acústica sobre las fuentes que lo generan.
- El Sonido: fenómeno de perturbación mecánica que se propaga en un medio material elástico (aire, agua, metal, madera, etc.) y tiene la propiedad de estimular una sensación auditiva.
- El Ruido: desde el punto de vista físico, sonido y ruido son lo mismo, pero cuando el sonido comienza a ser desagradable o no se desea oírlo, se lo denomina ruido (definición subjetiva).
- Frecuencia: expresa el número de vibraciones por segundo; su unidad es el Hertz (Hz). El margen audible por el ser humano está comprendido entre 20 Hz y 20.000 Hz. En bajas frecuencias las partículas vibran lentamente (tonos graves) y en altas frecuencias vibran rápidamente (tonos agudos).
- Infrasonido y Ultrasonido: los infrasonidos tienen frecuencias inferiores a 20 Hz y los ultrasonidos superiores a 20.000 Hz; ambos son inaudibles para el ser humano.
- Figura 1 (márgenes aproximados de frecuencia): Torno (~20-3.000 Hz), Motores de Barco (infrasonido a ~500 Hz), Limpieza con Aire Comprimido (~1.000-50.000 Hz), Aserradero (~500-20.000 Hz), Alto Horno (~5-5.000 Hz), Sonido del Viento (infrasonido a ~100 Hz), Eco Sonda (ultrasonido >10.000 Hz), Auto/Tren (~5-3.000 Hz), Violín (~300-10.000 Hz); Región Audible: Hombre (20-20.000 Hz), Perro (~100-30.000+ Hz), Murciélago (~30-100.000+ Hz).`,
  },
  {
    id: "guia-decibeles-dosis-audicion",
    sourceDoc: "Guía Práctica N° 2 SRT - El Ruido en el Ambiente Laboral",
    section: "Decibeles, Dosis de Ruido y La Audición",
    reference: "Guía Práctica N° 2 SRT, págs. 2-4",
    keywords: [
      "decibel", "decibeles", "db", "pascal", "pa", "20 upa", "100 pa", "logaritmica", "formula",
      "10 log", "3 dba", "duplica energia", "10 dba", "sonoridad", "dosis de ruido", "audicion",
      "oido", "externo", "medio", "interno", "timpano", "caracol", "nervio auditivo",
      "corteza cerebral", "lobulo temporal", "conductos semicirculares", "equilibrio", "postura"
    ],
    content: `Guía Práctica N° 2 SRT (págs. 2-4):
- Decibeles: El sonido produce variaciones de presión del aire (unidad Pascal: 1 Pa = 1 N/m²). El oído humano percibe variaciones entre 20 µPa y 100 Pa (relación mayor a un millón a 1), por lo que se usan escalas logarítmicas en decibeles (dB): n = 10 log (R / Ro), donde n es el número de decibeles, R la magnitud medida y Ro la magnitud de referencia.
- Respuesta logarítmica del oído:
  * Si se duplica la energía sonora, el nivel sonoro se incrementa en 3 dBA (prácticamente imperceptible para el oído humano). Si se reduce la energía a la mitad, cae 3 dBA.
  * Un aumento de 10 dBA (por ejemplo de 80 dBA a 90 dBA) significa que la energía sonora aumentó diez veces y es percibido por el oído humano como una duplicación de la sonoridad.
- Dosis de Ruido: cantidad de energía sonora que un trabajador puede recibir durante la jornada laboral, determinada no sólo por el nivel sonoro continuo equivalente sino también por la duración de la exposición. El potencial de daño depende tanto del nivel como de la duración.
- La Audición: intervienen de afuera hacia adentro: (1) El oído (externo, medio e interno), que capta la señal acústica y la transforma como transductor en impulso bioeléctrico; (2) La vía nerviosa (nervio auditivo y conexiones), que transmite el impulso hasta la corteza; (3) La corteza cerebral del lóbulo temporal, que interpreta y elabora la señal. Además, los conductos semicirculares del oído interno brindan información sobre el movimiento corporal y son fundamentales para la postura y el equilibrio.`,
  },
  {
    id: "guia-procedimientos-y-dosimetria",
    sourceDoc: "Guía Práctica N° 2 SRT - El Ruido en el Ambiente Laboral",
    section: "Procedimientos de Medición y Obtención a partir de Dosis de Ruido",
    reference: "Guía Práctica N° 2 SRT, págs. 4-5",
    keywords: [
      "procedimiento", "medicion", "sonometro integrador", "dosimetro", "tipo 2", "iram 4074",
      "iec 804", "dosimetria", "indice de conversion", "3 db", "85 dba", "8 horas", "dosis diaria",
      "100%", "dosis proyectada", "jornada total", "proporcion", "ciclo", "ciclos", "trabajador tipo"
    ],
    content: `Guía Práctica N° 2 SRT (págs. 4-5):
- Procedimientos de Medición: Las mediciones de ruido estable, fluctuante o impulsivo se efectuarán con un medidor de nivel sonoro integrador (o sonómetro integrador) o con un dosímetro, que cumplan como mínimo las exigencias para un instrumento Tipo 2, establecidas en las normas IRAM 4074:1988 e IEC 804-1985 o las que surjan en su actualización o reemplazo.
- Existen dos procedimientos para obtener la exposición diaria al ruido: (1) por medición directa de la dosis de ruido, o (2) indirectamente a partir de medición de niveles sonoros equivalentes (LAeq,T).
- Obtención a partir de medición de Dosis de Ruido:
  * Utilizar un dosímetro fijado para un índice de conversión de 3 dB y un nivel de 85 dBA como criterio para una jornada laboral de 8 horas.
  * Puede medirse la exposición de cada trabajador, de un trabajador tipo o un trabajador representativo.
  * Si la dosimetría abarca toda la jornada laboral, el valor obtenido representa la Dosis Diaria de Exposición, la que no deberá ser mayor que 1 o 100%.
  * Proyección por proporción de tiempo (cuando el tiempo de medición es menor al tiempo de exposición y el resto de la jornada tiene las mismas características):
    Dosis Proyectada Jornada Total = (Dosis medida × Tiempo total de exposición) / Tiempo de medición.
  * Proyección por ciclo: En caso de haberse evaluado solo un ciclo, la proyección al total de la jornada se realiza multiplicando el resultado por el número de ciclos que ocurren durante toda la jornada laboral.`,
  },
  {
    id: "guia-tabla-valores-limite",
    sourceDoc: "Guía Práctica N° 2 SRT - El Ruido en el Ambiente Laboral",
    section: "Cálculos con LAeq,T y Tabla Oficial de Valores Límite para el Ruido",
    reference: "Guía Práctica N° 2 SRT, págs. 5-6",
    keywords: [
      "tabla", "valores limite", "limite", "maximo permitido", "duracion por dia", "horas",
      "minutos", "segundos", "80 dba", "82 dba", "85 dba", "88 dba", "91 dba", "94 dba", "97 dba",
      "100 dba", "103 dba", "106 dba", "109 dba", "112 dba", "115 dba", "118 dba", "121 dba",
      "124 dba", "127 dba", "130 dba", "133 dba", "136 dba", "139 dba", "140 dbc", "pico",
      "ponderacion a", "slow", "lenta", "120 decibeles", "control administrativo"
    ],
    content: `Guía Práctica N° 2 SRT (págs. 5-6) — Cálculos a partir de LAeq,T y Tabla "Valores límite para el ruido":
- Se utiliza un sonómetro integrador con filtro de ponderación A en frecuencia y respuesta temporal "lenta" o "slow".
- Tabla "Valores límite para el ruido" (Duración por día -> Nivel de presión acústica dBA*):
  * Horas: 24 h -> 80 dBA | 16 h -> 82 dBA | 8 h -> 85 dBA | 4 h -> 88 dBA | 2 h -> 91 dBA | 1 h -> 94 dBA.
  * Minutos: 30 min -> 97 dBA | 15 min -> 100 dBA | 7,50 min Δ -> 103 dBA | 3,75 min Δ -> 106 dBA | 1,88 min Δ -> 109 dBA | 0,94 min Δ -> 112 dBA.
  * Segundos (Δ): 28,12 s -> 115 dBA | 14,06 s -> 118 dBA | 7,03 s -> 121 dBA | 3,52 s -> 124 dBA | 1,76 s -> 127 dBA | 0,88 s -> 130 dBA | 0,44 s -> 133 dBA | 0,22 s -> 136 dBA | 0,11 s -> 139 dBA.
- Notas obligatorias de la tabla:
  * (°) No ha de haber exposiciones a ruido continuo, intermitente o de impacto por encima de un nivel pico C ponderado de 140 dB (140 dBC).
  * (*) El nivel de presión acústica en decibeles se mide con un sonómetro, usando filtro de ponderación frecuencial A y respuesta lenta.
  * (Δ) Limitado por la fuente de ruido, no por control administrativo. También se recomienda utilizar un dosímetro o medidor de integración de nivel sonoro para sonidos por encima de 120 decibeles.
- En todos los cálculos de dosis/exposición se usarán todas las exposiciones al ruido en el lugar de trabajo que alcancen o sean superiores a los 80 dBA.
- En ningún caso se permitirá la exposición de trabajadores a ruidos con un nivel sonoro pico ponderado C mayores que 140 dBC (continuos, intermitentes o de impacto).`,
  },
  {
    id: "guia-suma-fracciones-estable-ejemplos",
    sourceDoc: "Guía Práctica N° 2 SRT - El Ruido en el Ambiente Laboral",
    section: "Suma de Fracciones, Ruidos Estables y Ejemplos Prácticos",
    reference: "Guía Práctica N° 2 SRT, págs. 6-8",
    keywords: [
      "suma de fracciones", "dosis", "c1/t1", "c2/t2", "ruido estable", "ruidos estables", "5 db",
      "media aritmetica", "ejemplo", "ejemplos practicos", "87 dba", "88 dba", "90 dba", "91 dba",
      "1.5", "1,5", "8 horas", "2 horas", "4 horas", "16 horas", "proteccion auditiva"
    ],
    content: `Guía Práctica N° 2 SRT (págs. 6-8):
- Exposición diaria con múltiples períodos: Por cada período se considera C (tiempo de exposición a un determinado LAeq,T) y T (tiempo máximo permitido en la tabla para ese LAeq,T). La dosis se calcula sumando las fracciones C1/T1 + C2/T2 + ... + Cn/Tn y no debe superar 1.
- Exposición a ruidos estables: Si las fluctuaciones de nivel son pequeñas durante todo el intervalo de determinación del LAeq, la media aritmética del nivel de presión sonora indicado es numéricamente igual al nivel sonoro equivalente. Nota: Puede admitirse que el ruido es estable si el margen total de los niveles de presión sonora indicados se sitúa en un intervalo de 5 dB medidos con la ponderación temporal S (lenta).
- Ejemplo práctico 1 (puesto con 4 períodos diarios):
  * 60 min (1 h) a 88 dBA -> tabla 88 dBA: T = 4 h -> fracción 1/4.
  * 60 min (1 h) a 91 dBA -> tabla 91 dBA: T = 2 h -> fracción 1/2.
  * 240 min (4 h) a 82 dBA -> tabla 82 dBA: T = 16 h -> fracción 4/16.
  * 120 min (2 h) a 87 dBA -> se ingresa a la tabla hasta 88 dBA (escalón superior): T = 4 h -> fracción 2/4.
  * Resultado: 1/4 + 1/2 + 4/16 + 2/4 = 1,5 > 1 -> Por encima del nivel permitido; deben tomarse medidas para reducir el nivel de ruido al valor legal.
- Ejemplo práctico 2 (jornada completa de 8 horas a 90 dBA):
  * Para 90 dBA se ingresa a la tabla hasta el valor de 91 dBA -> T máximo permitido = 2 horas, pero el trabajador está expuesto 8 horas diarias -> NO CUMPLE.
  * Se deben tomar medidas para reducir el nivel de ruido o reducir la duración de la exposición; mientras tanto se deberá proveer protección auditiva al trabajador.`,
  },
  {
    id: "guia-factores-medicion",
    sourceDoc: "Guía Práctica N° 2 SRT - El Ruido en el Ambiente Laboral",
    section: "Factores a tener en cuenta al momento de la medición",
    reference: "Guía Práctica N° 2 SRT, págs. 8-9",
    keywords: [
      "factores", "momento de la medicion", "relevamiento", "calibrado", "pilas", "ponderacion a",
      "respuesta lenta", "guardavientos", "aire libre", "ritmo habitual", "viento", "humedad",
      "polvo", "campos electricos", "magneticos", "distintos puestos", "dosimetro", "muestreo",
      "puesto tipo", "puestos iguales"
    ],
    content: `Guía Práctica N° 2 SRT (págs. 8-9) — Factores a tener en cuenta al momento de la medición:
- El equipo de medición debe estar correctamente calibrado.
- Comprobar la calibración, el funcionamiento del equipo, pilas, etc.
- El sonómetro deberá disponer de filtro de ponderación frecuencial "A" y respuesta lenta.
- Si la medición se realizara al aire libre e incluso en algunos recintos cerrados, deberá utilizarse siempre un guardavientos.
- El ritmo de trabajo deberá ser el habitual.
- Seguir las instrucciones del fabricante del equipo para evitar la influencia de factores tales como el viento, la humedad, el polvo y los campos eléctricos y magnéticos que pueden afectar a las mediciones.
- Si el trabajador realiza tareas en distintos puestos de trabajo, se deberá realizar la medición mediante un dosímetro.
- Que el tiempo de muestreo sea representativo (típico) de la jornada o por ciclos representativos.
- La medición se deberá realizar por puesto de trabajo.
- En el caso de existir varios puestos de trabajo iguales, se debe realizar la medición tomando un puesto tipo o representativo.`,
  },
  {
    id: "guia-conservacion-audicion-ototoxicos",
    sourceDoc: "Guía Práctica N° 2 SRT - El Ruido en el Ambiente Laboral",
    section: "Programa de Control del Ruido, TTS, Audiometrías y Agentes Ototóxicos",
    reference: "Guía Práctica N° 2 SRT, pág. 9",
    keywords: [
      "programa", "conservacion de la audicion", "deterioro auditivo", "tratamiento medico",
      "prevencion", "tts", "desviacion temporal umbral", "temporary threshold shift", "permanente",
      "audiometrias", "audiometricas", "toxicos", "ototoxicos", "metales pesados", "plomo",
      "trimetiltina", "disolventes", "tolueno", "xileno", "disulfuro de carbono", "asfixiante",
      "monoxido de carbono"
    ],
    content: `Guía Práctica N° 2 SRT (pág. 9) — Programa de Control del Ruido y Conservación de la Audición:
- El deterioro auditivo inducido por ruido es común y suele subestimarse porque no produce efectos visibles ni dolor en la mayoría de los casos; es una pérdida gradual y progresiva hasta resultar discapacitante.
- El grado de deterioro depende del nivel del ruido, la duración de la exposición y la sensibilidad del trabajador. No existe tratamiento médico para el deterioro auditivo de carácter laboral; sólo existe la prevención.
- Desviación Temporal de Umbral (Temporary Threshold Shift, TTS): inicialmente el oído se fatiga durante la jornada ruidosa causando pérdida temporal, pero parte persiste y tras días, meses y años se vuelve permanente. Un buen programa de pruebas audiométricas permite identificar pérdidas temporales (TTS) y proponer medidas preventivas antes de que se vuelvan permanentes.
- Agentes industriales combinados con ruido que incrementan daño/pérdida auditiva:
  * Metales pesados peligrosos: compuestos de plomo y trimetiltina.
  * Disolventes orgánicos: tolueno, xileno y disulfuro de carbono.
  * Un asfixiante: monóxido de carbono.
  * Investigaciones en trabajadores industriales sugieren que sustancias como el disulfuro de carbono y el tolueno pueden incrementar el potencial nocivo del ruido.`,
  },
  {
    id: "guia-control-fuente-y-barreras",
    sourceDoc: "Guía Práctica N° 2 SRT - El Ruido en el Ambiente Laboral",
    section: "Sugerencias para Controlar el Ruido: En su Fuente y Barreras",
    reference: "Guía Práctica N° 2 SRT, págs. 9-11",
    keywords: [
      "controlar", "combatir", "fuente", "choque", "piezas", "plastico", "silenciadores",
      "valvulas neumaticas", "compresores", "acustica arquitectonica", "ventiladores",
      "amortiguadores", "motores", "mantenimiento", "lubricacion", "manipulacion", "materiales",
      "correas", "rodillo", "vibracion", "piso duro", "barreras", "aislar", "orificios",
      "material absorbente", "paredes", "techos", "suelos", "recomendaciones"
    ],
    content: `Guía Práctica N° 2 SRT (págs. 9-11) — Sugerencias para controlar y combatir el ruido:
1) En su fuente (la mejor manera de controlar el ruido):
- Impedir o disminuir el choque entre piezas; disminuir suavemente la velocidad entre movimientos adelante/atrás; modificar el ángulo de corte; sustituir piezas de metal por piezas de plástico más silenciosas; aislar piezas ruidosas.
- Colocar silenciadores en salidas de aire de válvulas neumáticas, en tomas de compresores de aire y en conductos de ventilación (o ventiladores más silenciosos).
- Aplicar medidas de acústica arquitectónica; emplear máquinas y métodos de trabajo poco ruidosos; cambiar tipo de bomba hidráulica; delimitar y señalizar zonas de ruido; poner amortiguadores en motores eléctricos.
- Mantenimiento y lubricación periódicos y sustitución de piezas gastadas o defectuosas.
- Manipulación de materiales: disminuir altura de caída en cubos/tachos/cajas; aumentar rigidez de recipientes o dotarlos de amortiguadores; usar caucho blando o plástico para impactos fuertes; disminuir velocidad de correas/bandas transportadoras; usar transportadoras de correa en lugar de rodillo.
- Máquinas que vibran sobre pisos duros: colocarlas sobre materiales amortiguadores.

2) Barreras (si no se puede controlar en la fuente):
- Aislar la máquina, alzar barreras entre la fuente y el trabajador o aumentar la distancia.
- La barrera no debe estar en contacto con ninguna pieza de la máquina.
- Número mínimo posible de orificios; puertas de acceso y pasos de cables/tuberías rellenados/sellados.
- Paneles de barreras aislantes forrados por dentro con material fonoabsorbente.
- Silenciar y alejar de los trabajadores las evacuaciones de aire; separar la fuente de ruido de otras zonas de trabajo; desviar el ruido con un obstáculo; usar materiales absorbentes en paredes, suelos y techos.`,
  },
  {
    id: "guia-control-trabajador-epp-bibliografia",
    sourceDoc: "Guía Práctica N° 2 SRT - El Ruido en el Ambiente Laboral",
    section: "Control en el Trabajador (Protectores Auditivos), Rotación, Otros Aspectos y Bibliografía",
    reference: "Guía Práctica N° 2 SRT, págs. 11-12",
    keywords: [
      "trabajador", "protectores auditivos", "proteccion de oidos", "epp", "tapones", "endoaurales",
      "algodon", "copa", "orejeras", "lentes", "infeccion", "atenuacion", "capacitacion", "rotacion",
      "4 horas", "cuatro horas", "controles mecanicos", "ruido de fondo", "trabajo intelectual",
      "telefono", "alarmas", "bibliografia", "oit", "piette", "conicet", "ochoa"
    ],
    content: `Guía Práctica N° 2 SRT (págs. 11-12) — En el propio trabajador, otros aspectos y bibliografía:
- Protección auditiva en el trabajador: es la forma más habitual pero la menos eficaz y menos conveniente de combatir el ruido porque: (1) el ruido sigue estando ahí y no se ha reducido; (2) con calor y humedad los trabajadores prefieren tapones (menos eficaces) porque las copas hacen sudar; (3) la empresa a veces elige "cuanto más barato, mejor"; (4) dificulta comunicarse y oír señales de alarma.
- Dos tipos principales de protectores auditivos:
  * Tapones endoaurales: se introducen en el oído; son el tipo menos conveniente porque protegen con menor eficacia y pueden infectar los oídos si queda algún pedazo dentro o si están sucios. NO se debe utilizar algodón en rama para proteger los oídos.
  * Protectores de copa (orejeras): protegen más que los tapones endoaurales si se usan correctamente; cubren toda la zona del oído; son menos eficaces si no se ajustan perfectamente o si se llevan lentes. Es preferible usar orejeras en lugar de tapones.
- Criterios de selección y uso: comodidad, practicidad y nivel de atenuación real (leer instrucciones del fabricante antes de comprar); uso estricto en áreas necesarias; formación, capacitación, motivación, cuidado adecuado y reemplazo periódico.
- Rotación y jerarquía: A trabajadores expuestos a niveles elevados se les debe facilitar protección auditiva y rotarlos para que no estén expuestos durante más de 4 horas al día. Se deben aplicar controles mecánicos antes de usar protección de oídos y de rotar trabajadores.
- Otros aspectos a considerar: controlar que el ruido de fondo no perturbe el trabajo intelectual; poder trabajar concentrado y hablar por teléfono sin elevar la voz; comunicación sin dificultad; escuchar sistemas de alarma acústicos sin dificultad.
- Bibliografía citada en la Guía: (1) Enciclopedia de salud y seguridad en el trabajo, OIT, 3ra ed., Madrid, 1998; (2) Riesgos del ambiente físico de trabajo, Nora Escobar, Julio Cesar Nefa y Víctor Vera Pintos, PIETTE-CONICET, Buenos Aires, 1997; (3) II Semana Argentina de la Salud y Seguridad en el Trabajo - Presentaciones 2005, SRT, 2006; (4) Medida y Control del Ruido, Juan M. Ochoa Pérez y Fernando Bolaños, Colección Prodúctica, Barcelona.`,
  },
];

export const OUT_OF_SCOPE_RESPONSE =
  "No cuento con información sobre esa consulta en la documentación cargada (Resolución S.R.T. N° 85/12, Instructivo del Protocolo de Medición de Ruido, Plantilla del Anexo y Guía Práctica N° 2 de la S.R.T.). Mi alcance está estrictamente limitado a esas fuentes y no puedo responder fuera de ellas.";
