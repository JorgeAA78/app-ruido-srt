export interface InstructivoItem {
  number: number;
  sheet: "Hoja 1/3 - DATOS" | "Hoja 2/3 - GRILLA 1" | "Hoja 3/3 - GRILLA 2";
  label: string;
  instruction: string;
}

/**
 * Instructivo oficial para completar el Protocolo de Medición de Ruido en el Ambiente Laboral.
 * Transcripción fiel de los ítems 1 al 42 del Anexo de la Resolución S.R.T. N° 85/12.
 */
export const INSTRUCTIVO_FIELDS: InstructivoItem[] = [
  {
    number: 1,
    sheet: "Hoja 1/3 - DATOS",
    label: "Razón Social",
    instruction:
      "Identificación del establecimiento, explotación o centro de trabajo donde se realiza la medición de ruido (razón social completa).",
  },
  {
    number: 2,
    sheet: "Hoja 1/3 - DATOS",
    label: "Dirección",
    instruction:
      "Domicilio real del establecimiento, explotación o centro de trabajo donde se realiza la medición.",
  },
  {
    number: 3,
    sheet: "Hoja 1/3 - DATOS",
    label: "Localidad",
    instruction:
      "Localidad del establecimiento, explotación o centro de trabajo donde se realiza la medición.",
  },
  {
    number: 4,
    sheet: "Hoja 1/3 - DATOS",
    label: "Provincia",
    instruction:
      "Provincia en la cual se encuentra radicado el establecimiento, explotación o centro de trabajo donde se realiza la medición.",
  },
  {
    number: 5,
    sheet: "Hoja 1/3 - DATOS",
    label: "C.P.",
    instruction:
      "Código Postal del establecimiento, explotación o centro de trabajo donde se realiza la medición.",
  },
  {
    number: 6,
    sheet: "Hoja 1/3 - DATOS",
    label: "C.U.I.T.",
    instruction: "C.U.I.T. de la empresa o institución.",
  },
  {
    number: 7,
    sheet: "Hoja 1/3 - DATOS",
    label: "Marca, modelo y número de serie del instrumento utilizado",
    instruction:
      "Marca, modelo y número de serie del instrumento utilizado en la medición. Las mediciones de nivel sonoro continuo equivalente se efectuarán con un medidor de nivel sonoro integrador (decibelímetro), o con un dosímetro, que cumplan como mínimo con las exigencias señaladas para un instrumento Clase o Tipo 2, establecidas en las normas IRAM 4074 e IEC 804. Las mediciones de nivel sonoro pico se realizarán con un medidor de nivel sonoro con detector de pico.",
  },
  {
    number: 8,
    sheet: "Hoja 1/3 - DATOS",
    label: "Fecha del certificado de calibración",
    instruction:
      "Fecha de la última calibración realizada en laboratorio al instrumento empleado en la medición.",
  },
  {
    number: 9,
    sheet: "Hoja 1/3 - DATOS",
    label: "Fecha de la medición",
    instruction:
      "Fecha de la medición, o indicar en el caso de que el estudio lleve más de un día la fecha de la primera y de la última medición.",
  },
  {
    number: 10,
    sheet: "Hoja 1/3 - DATOS",
    label: "Hora de inicio",
    instruction: "Hora de inicio de la primera medición.",
  },
  {
    number: 11,
    sheet: "Hoja 1/3 - DATOS",
    label: "Hora finalización",
    instruction: "Hora de finalización de la última medición.",
  },
  {
    number: 12,
    sheet: "Hoja 1/3 - DATOS",
    label: "Horarios/turnos habituales de trabajo",
    instruction:
      "Indicar la duración de la jornada laboral en el establecimiento (en horas), la que deberá tenerse en cuenta para que la medición de ruido sea representativa de una jornada habitual.",
  },
  {
    number: 13,
    sheet: "Hoja 1/3 - DATOS",
    label: "Condiciones normales y/o habituales de trabajo",
    instruction:
      "Detallar las condiciones normales y/o habituales de los puestos de trabajo a evaluar: enumeración y descripción de las fuentes de ruido presentes, condición de funcionamiento de las mismas.",
  },
  {
    number: 14,
    sheet: "Hoja 1/3 - DATOS",
    label: "Condiciones de trabajo al momento de la medición",
    instruction:
      "Detallar las condiciones de trabajo al momento de efectuar la medición de los puestos de trabajo a evaluar (si son diferentes a las condiciones normales descritas en el punto 13).",
  },
  {
    number: 15,
    sheet: "Hoja 1/3 - DATOS",
    label: "Certificado de calibración",
    instruction:
      "Adjuntar copia del certificado de calibración del equipo, expedido por un laboratorio.",
  },
  {
    number: 16,
    sheet: "Hoja 1/3 - DATOS",
    label: "Plano o croquis",
    instruction:
      "Adjuntar plano o croquis del establecimiento, indicando los puntos en los que se realizaron las mediciones. El croquis deberá contar, como mínimo, con dimensiones, sectores, puestos.",
  },
  {
    number: 17,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Razón social (Grilla 1)",
    instruction:
      "Identificación del establecimiento, explotación o centro de trabajo donde se realiza la medición de ruido (razón social completa).",
  },
  {
    number: 18,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "C.U.I.T. (Grilla 1)",
    instruction: "C.U.I.T. de la empresa o institución.",
  },
  {
    number: 19,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Dirección (Grilla 1)",
    instruction:
      "Domicilio real del establecimiento, explotación o centro de trabajo donde se realiza la medición.",
  },
  {
    number: 20,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Localidad (Grilla 1)",
    instruction:
      "Localidad del establecimiento, explotación o centro de trabajo donde se realiza la medición.",
  },
  {
    number: 21,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "C.P. (Grilla 1)",
    instruction:
      "Código Postal del establecimiento, explotación o centro de trabajo donde se realiza la medición.",
  },
  {
    number: 22,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Provincia (Grilla 1)",
    instruction:
      "Provincia en la cual se encuentra radicada el establecimiento, explotación o centro de trabajo donde se realiza la medición.",
  },
  {
    number: 23,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Punto de medición",
    instruction:
      "Punto de medición: Indicar mediante un número el puesto o puesto tipo donde realiza la medición, el cual deberá coincidir con el del plano o croquis que se adjunta al Protocolo.",
  },
  {
    number: 24,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Sector",
    instruction: "Sector de la empresa donde se realiza la medición.",
  },
  {
    number: 25,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Puesto / Puesto tipo / Puesto móvil",
    instruction:
      "Puesto de trabajo, se debe indicar el lugar físico dentro del sector de la empresa donde se realiza la medición. Si existen varios puestos que son similares, se podrá tomarlos en conjunto como puesto tipo y en el caso de que se deba analizar un puesto móvil se deberá realizar la medición al trabajador mediante una dosimetría.",
  },
  {
    number: 26,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Tiempo de exposición del trabajador (Te, en horas)",
    instruction:
      "Indicar el tiempo que los trabajadores se exponen al ruido en el puesto de trabajo. Cuando la exposición diaria se componga de dos o más períodos a distintos niveles de ruido, indicar la duración de cada uno de esos períodos.",
  },
  {
    number: 27,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Tiempo de integración (tiempo de medición)",
    instruction:
      "Tiempo de integración o de medición, éste debe representar como mínimo un ciclo típico de trabajo, teniendo en cuenta los horarios y turnos de trabajo y debe ser expresado en horas o minutos.",
  },
  {
    number: 28,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Características generales del ruido a medir",
    instruction:
      "Indicar el tipo de ruido a medir, continuo o intermitente / ruido de impulso o de impacto.",
  },
  {
    number: 29,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Nivel pico de presión acústica ponderado C (LCpico, en dBC)",
    instruction:
      "Indicar el nivel pico ponderado C de presión acústica obtenido para el ruido de impulso o impacto, LCpico en dBC, obtenido con un medidor de nivel sonoro con detector de pico (Ver Anexo V, de la Resolución MTEySS 295/03).",
  },
  {
    number: 30,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Nivel de presión acústica integrado (LAeq,Te en dBA)",
    instruction:
      "Indicar el nivel de presión acústica correspondiente a la jornada laboral completa, midiendo el nivel sonoro continuo equivalente (LAeq,Te, en dBA). Cuando la exposición diaria se componga de dos o más períodos a distintos niveles de ruido, indicar el nivel sonoro continuo equivalente de cada uno de esos períodos. (NOTA: Completar este campo sólo cuando no se cumpla con la condición del punto 31).",
  },
  {
    number: 31,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Resultado de la suma de las fracciones",
    instruction:
      "Cuando la exposición diaria se componga de dos o más períodos a distintos niveles de ruido, y luego de haber completado las correspondientes celdas para cada uno de esos períodos (ver referencias 27 y 30), en esta columna se deberá indicar el resultado de la suma de las siguientes fracciones: C1 / T1 + C2 / T2 +...+ Cn / Tn. (Ver Anexo V, de la Resolución MTEySS 295/03). Adjuntar los cálculos. (NOTA: Completar este campo sólo para sonidos con niveles estables de por lo menos 3 segundos).",
  },
  {
    number: 32,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Dosis (en porcentaje %)",
    instruction:
      "Indicar la dosis de ruido (en porcentaje), obtenida mediante un dosímetro fijado para un índice de conversión de 3dB y un nivel sonoro equivalente de 85 dBA como criterio para las 8 horas de jornada laboral. (Ver Anexo V, de la Resolución MTEySS 295/03). (NOTA: Completar este campo sólo cuando la medición se realice con un dosímetro).",
  },
  {
    number: 33,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "¿Cumple con los valores de exposición diaria permitidos? (SI / NO)",
    instruction:
      "Indicar si se cumple con el nivel de ruido máximo permitido para el tiempo de exposición. Responder: SI o NO.",
  },
  {
    number: 34,
    sheet: "Hoja 2/3 - GRILLA 1",
    label: "Información adicional",
    instruction: "Espacio para agregar información adicional de importancia.",
  },
  {
    number: 35,
    sheet: "Hoja 3/3 - GRILLA 2",
    label: "Razón social (Grilla 2)",
    instruction:
      "Identificación del establecimiento, explotación o centro de trabajo donde se realiza la medición de ruido (razón social completa).",
  },
  {
    number: 36,
    sheet: "Hoja 3/3 - GRILLA 2",
    label: "C.U.I.T. (Grilla 2)",
    instruction: "C.U.I.T. de la empresa o institución.",
  },
  {
    number: 37,
    sheet: "Hoja 3/3 - GRILLA 2",
    label: "Dirección (Grilla 2)",
    instruction:
      "Domicilio real del establecimiento, explotación o centro de trabajo donde se realiza la medición.",
  },
  {
    number: 38,
    sheet: "Hoja 3/3 - GRILLA 2",
    label: "Localidad (Grilla 2)",
    instruction:
      "Localidad del establecimiento, explotación o centro de trabajo donde se realiza la medición.",
  },
  {
    number: 39,
    sheet: "Hoja 3/3 - GRILLA 2",
    label: "C.P. (Grilla 2)",
    instruction:
      "Código Postal del establecimiento, explotación o centro de trabajo donde se realiza la medición.",
  },
  {
    number: 40,
    sheet: "Hoja 3/3 - GRILLA 2",
    label: "Provincia (Grilla 2)",
    instruction:
      "Provincia en la cual se encuentra radicada el establecimiento, explotación o centro de trabajo donde se realiza la medición.",
  },
  {
    number: 41,
    sheet: "Hoja 3/3 - GRILLA 2",
    label: "Conclusiones",
    instruction:
      "Indicar las conclusiones a las que se arribó, una vez analizados los resultados obtenidos en las mediciones.",
  },
  {
    number: 42,
    sheet: "Hoja 3/3 - GRILLA 2",
    label: "Recomendaciones para adecuar el nivel de ruido a la legislación vigente",
    instruction:
      "Indicar las recomendaciones, después de analizar las conclusiones, para adecuar el nivel de ruido a la legislación vigente.",
  },
];

export function getInstructivoByNumber(num: number): InstructivoItem | undefined {
  return INSTRUCTIVO_FIELDS.find((item) => item.number === num);
}
