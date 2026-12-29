export type WorkstationType = "puesto" | "puesto_tipo" | "puesto_movil";

export type NoiseCharacteristic =
  | "continuo"
  | "intermitente"
  | "impulso_impacto"
  | "continuo_e_impulso"
  | "intermitente_e_impulso";

export type MeasurementMethod =
  | "laeq_unico"
  | "suma_fracciones"
  | "dosimetria"
  | "solo_impulso";

export type DosimetryProjectionMode = "jornada_completa" | "proporcion_tiempo" | "por_ciclos";

export type CalculationCriterion = "tabla_guia_srt" | "formula_3db";

export interface NoisePeriod {
  id: string;
  label: string;
  exposureDuration: number; // En la unidad elegida
  durationUnit: "horas" | "minutos";
  laeqDba: number;
  integrationTime: string;
}

export interface DosimetryData {
  projectionMode: DosimetryProjectionMode;
  measuredDosePercent: number | null;
  measurementDurationHours: number | null;
  totalExposureHours: number | null;
  cyclesCount: number | null;
}

export interface MeasurementPoint {
  id: string;
  pointNumber: string; // (23) Punto de medición (coincide con plano/croquis)
  sector: string; // (24) Sector
  workstation: string; // (25) Puesto / Puesto tipo / Puesto móvil
  workstationType: WorkstationType;
  exposureHoursTe: number | null; // (26) Tiempo de exposición del trabajador (Te, en horas)
  integrationTime: string; // (27) Tiempo de integración (en horas o minutos)
  noiseCharacteristic: NoiseCharacteristic; // (28) Características generales del ruido
  measurementMethod: MeasurementMethod;
  lcPeakDbc: number | null; // (29) Nivel pico ponderado C (LCpico, en dBC)
  laeqDba: number | null; // (30) Nivel de presión acústica integrado (LAeq,Te en dBA)
  stableAtLeast3s: boolean; // Nota campo (31): sonidos con niveles estables >= 3 s
  periods: NoisePeriod[]; // Períodos para campo (31) Suma de fracciones
  dosimetry: DosimetryData; // Datos para campo (32) Dosis (%)
  notes: string;
}

export interface ProtocolAttachment {
  id: string;
  kind: "certificado_calibracion" | "plano_croquis";
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
  dataUrl?: string; // Para vista previa / impresión local cuando sea imagen
  notes?: string;
}

export interface EstablishmentData {
  razonSocial: string; // (1), (17), (35)
  direccion: string; // (2), (19), (37)
  localidad: string; // (3), (20), (38)
  provincia: string; // (4), (22), (40)
  codigoPostal: string; // (5), (21), (39)
  cuit: string; // (6), (18), (36)
}

export interface MeasurementContextData {
  instrumentBrandModelSerial: string; // (7) Marca, modelo y número de serie
  instrumentClass: "Clase 1" | "Clase 2" | "Tipo 1" | "Tipo 2";
  hasPeakDetector: boolean;
  hasFilterAAndSlow: boolean;
  calibrationCertificateDate: string; // (8) Fecha certificado calibración
  measurementDate: string; // (9) Fecha de la medición (o inicio)
  measurementEndDate: string; // (9) Opcional si el estudio lleva más de un día
  startTime: string; // (10) Hora de inicio
  endTime: string; // (11) Hora finalización
  workShiftsDescription: string; // (12) Horarios/turnos habituales de trabajo (duración jornada)
  normalWorkingConditions: string; // (13) Condiciones normales y/o habituales
  measurementWorkingConditions: string; // (14) Condiciones al momento de la medición
  hasCalibrationCertificateAttached: boolean; // (15)
  hasFloorPlanAttached: boolean; // (16)
}

export interface ProfessionalSignoff {
  fullName: string;
  registrationNumber: string;
  title: string;
}

export interface NoiseProtocol {
  id: string;
  createdAt: string;
  updatedAt: string;
  criterion: CalculationCriterion;
  establishment: EstablishmentData;
  context: MeasurementContextData;
  measurements: MeasurementPoint[];
  additionalInfo: string; // (34) Información adicional
  conclusions: string; // (41) Conclusiones
  recommendations: string; // (42) Recomendaciones para adecuar el nivel de ruido
  professional: ProfessionalSignoff;
  attachments: ProtocolAttachment[];
}

export interface PeriodEvaluation {
  periodId: string;
  label: string;
  exposureHours: number;
  laeqDba: number;
  belowThreshold80: boolean;
  maxAllowedHours: number | null;
  matchedTableDba: number | null;
  matchedTableLabel: string;
  fraction: number | null;
  formulaPiece: string;
  exceedsTableMax: boolean;
  hasSourceControlDelta: boolean;
}

export interface PointEvaluation {
  complies: "SI" | "NO" | "PENDIENTE";
  peakComplies: boolean | null;
  continuousComplies: boolean | null;
  dosimetryComplies: boolean | null;
  maxAllowedHours: number | null;
  matchedTableDba: number | null;
  matchedTableLabel: string;
  fractionSum: number | null;
  fractionFormulaText: string;
  periodEvaluations: PeriodEvaluation[];
  projectedDosePercent: number | null;
  doseProjectionFormulaText: string;
  warnings: string[];
  reasons: string[];
}
