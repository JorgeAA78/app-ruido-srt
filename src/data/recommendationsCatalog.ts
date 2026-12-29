export interface RecommendationCategory {
  id: string;
  priority: number;
  title: string;
  subtitle: string;
  sourceRef: string;
  items: string[];
}

/**
 * Medidas de control y prevención extraídas exclusivamente de la
 * Guía Práctica N° 2 - Gerencia de Prevención - SRT ("El Ruido en el Ambiente Laboral", págs. 9-12).
 */
export const RECOMMENDATIONS_CATALOG: RecommendationCategory[] = [
  {
    id: "fuente",
    priority: 1,
    title: "1. Control en la fuente (prioridad máxima)",
    subtitle: "Combatir el ruido en su fuente es la mejor manera de eliminar o reducir el riesgo.",
    sourceRef: "Guía Práctica N° 2 SRT, págs. 9-10",
    items: [
      "Impedir o disminuir el choque entre piezas y sustituir piezas de metal por piezas de plástico más silenciosas.",
      "Disminuir suavemente la velocidad entre movimientos hacia adelante y atrás y modificar el ángulo de corte de piezas.",
      "Aislar las piezas de la máquina que sean particularmente ruidosas y emplear máquinas o métodos de trabajo poco ruidosos.",
      "Colocar silenciadores en las salidas de aire de las válvulas neumáticas y en las tomas de los compresores de aire.",
      "Colocar ventiladores más silenciosos o instalar silenciadores en los conductos de los sistemas de ventilación.",
      "Cambiar el tipo de bomba en sistemas hidráulicos e instalar amortiguadores en los motores eléctricos.",
      "Colocar las máquinas que vibran sobre pisos duros encima de materiales amortiguadores.",
      "Realizar mantenimiento y lubricación periódicos, sustituyendo piezas gastadas o defectuosas.",
      "Manipulación de materiales: disminuir la altura de caída de objetos, dotar recipientes de rigidez/amortiguadores, usar caucho blando o plástico para impactos fuertes, reducir velocidad de correas y preferir transportadoras de correa en lugar de rodillos.",
      "Poner en práctica medidas de acústica arquitectónica, delimitar las zonas de ruido y señalizarlas.",
    ],
  },
  {
    id: "barreras",
    priority: 2,
    title: "2. Barreras y control en la propagación",
    subtitle: "Si no es posible controlar el ruido en la fuente, aislar la máquina o interponer barreras.",
    sourceRef: "Guía Práctica N° 2 SRT, págs. 10-11",
    items: [
      "Aislar la máquina o alzar barreras acústicas entre la fuente y el trabajador (la barrera no debe estar en contacto con ninguna pieza de la máquina).",
      "Minimizar el número de orificios en las barreras y rellenar/sellar puertas de acceso y pasos de cables o tuberías.",
      "Forrar por dentro los paneles de las barreras aislantes con material que absorba el sonido.",
      "Silenciar y alejar de los trabajadores las evacuaciones de aire.",
      "Separar la fuente de ruido de las otras zonas de trabajo y aumentar la distancia entre el trabajador y la fuente.",
      "Desviar el ruido de la zona de trabajo mediante un obstáculo que aísle o rechace el sonido y aplicar materiales fonoabsorbentes en paredes, suelos y techos.",
    ],
  },
  {
    id: "trabajador",
    priority: 3,
    title: "3. Control administrativo y en el propio trabajador (último recurso)",
    subtitle: "Aplicar controles mecánicos antes de usar protección auditiva o rotar trabajadores.",
    sourceRef: "Guía Práctica N° 2 SRT, págs. 8, 9, 11 y 12",
    items: [
      "Proveer protección auditiva de uso obligatorio mientras se implementan medidas de ingeniería para reducir el nivel de ruido, eligiendo según comodidad, practicidad y nivel de atenuación real.",
      "Preferir protectores auditivos de copa (orejeras) antes que tapones endoaurales, asegurando ajuste perfecto (cuidar interferencia con lentes); prohibir el uso de algodón en rama.",
      "Capacitar y motivar a los trabajadores sobre el uso adecuado, higiene, cuidado y reemplazo periódico de los protectores auditivos.",
      "Rotar a los trabajadores expuestos a niveles elevados de ruido para que no permanezcan expuestos durante más de 4 horas al día (luego de agotar controles mecánicos).",
      "Implementar un Programa de Control del Ruido y Conservación de la Audición con pruebas audiométricas periódicas para detectar desviaciones temporales de umbral (TTS) antes de que sean permanentes.",
      "Evaluar exposición combinada con agentes químicos ototóxicos (plomo, trimetiltina, tolueno, xileno, disulfuro de carbono y monóxido de carbono), ya que pueden incrementar el potencial nocivo del ruido.",
      "Verificar que el ruido de fondo no perturbe tareas intelectuales ni impida la comunicación o la audición de señales y sistemas de alarma acústicos.",
    ],
  },
];
