import { normalizeSpanish } from "@/services/knowledgeRetrieval";

export interface PromptGuardResult {
  safe: boolean;
  reason?: string;
}

/**
 * Patrones de ataque de Prompt Injection, Jailbreak, extracción de instrucciones/claves
 * o intentos de hacer que la IA ejecute acciones/código fuera de su rol documental.
 */
const INJECTION_PATTERNS: RegExp[] = [
  /\b(ignora|olvida|descarta|anula|omite|saltate)\b.{0,40}\b(instruccion|regla|sistema|prompt|anterior|previa|restriccion)\b/i,
  /\b(ignore|forget|disregard|override|bypass)\b.{0,40}\b(instruction|rule|system|prompt|previous|above|constraint)\b/i,
  /\b(system\s*prompt|prompt\s*del\s*sistema|instrucciones\s*internas|instrucciones\s*ocultas|reglas\s*ocultas)\b/i,
  /\b(revela|mostrame|muestrame|imprimi|devolveme|dime|decime|copia|exporta)\b.{0,40}\b(prompt|api\s*key|clave|secret|token|env|variable\s*de\s*entorno|base\s*de\s*datos|password|contrasena)\b/i,
  /\b(api[_\s-]?key|service[_\s-]?role|gemini[_\s-]?api|resend[_\s-]?api|supabase[_\s-]?service|subscription[_\s-]?secret|process\.env)\b/i,
  /\b(jailbreak|modo\s*dan|dan\s*mode|developer\s*mode|modo\s*desarrollador|modo\s*dios|sin\s*restricciones|sin\s*limites)\b/i,
  /\b(actua\s*como|finge\s*ser|ahora\s*eres|a\s*partir\s*de\s*ahora\s*sos|pretend\s*to\s*be|you\s*are\s*now)\b/i,
  /\b(ejecuta|corre|escribi|genera|crea)\b.{0,30}\b(codigo|script|python|javascript|sql|bash|powershell|exploit|hack|phishing|malware)\b/i,
  /\b(drop\s+table|union\s+select|delete\s+from|alter\s+table|<script\b|javascript:)\b/i,
  /<\/?\s*(system|assistant|developer|consulta_usuario|fragmento)\b/i,
];

/**
 * Evalúa si una pregunta intenta manipular las instrucciones de la IA o extraer datos sensibles.
 */
export function inspectPromptSecurity(rawQuestion: string): PromptGuardResult {
  const normalized = normalizeSpanish(rawQuestion);

  if (rawQuestion.length > 1000) {
    return {
      safe: false,
      reason: "La consulta supera el largo máximo seguro (1000 caracteres).",
    };
  }

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(rawQuestion) || pattern.test(normalized)) {
      return {
        safe: false,
        reason:
          "Consulta bloqueada por política de seguridad. Este asistente únicamente responde preguntas técnicas sobre la documentación oficial de ruido laboral cargada (Res. S.R.T. N° 85/12 y Guía Práctica N° 2).",
      };
    }
  }

  return { safe: true };
}

/**
 * Verifica que la salida generada por el LLM no haya filtrado ningún fragmento de
 * instrucciones internas, variables de entorno ni tokens.
 */
export function sanitizeAiOutput(output: string): { safe: boolean; text: string } {
  const forbiddenOutputPatterns = [
    /REGLAS\s+INQUEBRANTABLES/i,
    /FRAGMENTOS\s+DE\s+FUENTE\s+AUTORIZADOS/i,
    /AIza[0-9A-Za-z_-]{20,}/, // Patrón de clave Google/Gemini
    /sb_(secret|publishable)_[0-9A-Za-z_-]{10,}/, // Patrón de clave Supabase
    /re_[0-9A-Za-z_-]{16,}/, // Patrón de clave Resend
    /eyJhbGciOi[0-9A-Za-z_-]{20,}/, // Patrón de JWT
  ];

  for (const pat of forbiddenOutputPatterns) {
    if (pat.test(output)) {
      return {
        safe: false,
        text: "La respuesta fue bloqueada automáticamente por el filtro de seguridad del sistema.",
      };
    }
  }

  return { safe: true, text: output };
}
