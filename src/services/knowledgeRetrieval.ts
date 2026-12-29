import { KnowledgeChunk, STRICT_KNOWLEDGE_BASE } from "@/data/knowledgeBase";

const SPANISH_STOPWORDS = new Set([
  "a", "al", "algo", "algunas", "algunos", "ante", "antes", "como", "con", "contra",
  "cual", "cuales", "cuando", "de", "del", "desde", "donde", "dos", "el", "ella", "ellas",
  "ellos", "en", "entre", "era", "es", "esa", "esas", "ese", "eso", "esos", "esta", "estaba",
  "estado", "estan", "estar", "estas", "este", "esto", "estos", "fue", "ha", "hace", "hacer",
  "hacia", "hasta", "hay", "la", "las", "le", "les", "lo", "los", "mas", "me", "mi", "mis",
  "mucho", "muy", "nada", "ni", "no", "nos", "o", "otra", "otras", "otro", "otros", "para",
  "pero", "poco", "por", "porque", "puede", "pueden", "que", "quien", "se", "sea", "segun",
  "ser", "si", "sin", "sobre", "solo", "son", "su", "sus", "tambien", "te", "tener", "tiene",
  "tienen", "todo", "todos", "tu", "un", "una", "unas", "uno", "unos", "y", "ya", "cuales",
  "como", "cuanto", "cuanta", "cuantos", "cuantas", "debo", "debe", "deben", "puedo", "quiero",
  "saber", "decime", "explicame", "hola", "buenas", "gracias", "porfa", "favor",
]);

export function normalizeSpanish(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9/%.,\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeSpanish(text: string): string[] {
  const norm = normalizeSpanish(text);
  const rawTokens = norm.split(/[\s,.;:()?!¡¿"']+/).filter(Boolean);
  return rawTokens
    .filter((token) => token.length >= 2 && !SPANISH_STOPWORDS.has(token))
    .map((token) => lightStem(token));
}

function lightStem(token: string): string {
  if (token.length <= 4) return token;
  if (token.endsWith("aciones")) return token.slice(0, -5);
  if (token.endsWith("acion")) return token.slice(0, -4);
  if (token.endsWith("mientos")) return token.slice(0, -6);
  if (token.endsWith("miento")) return token.slice(0, -5);
  if (token.endsWith("es") && token.length > 5) return token.slice(0, -2);
  if (token.endsWith("s") && token.length > 4) return token.slice(0, -1);
  return token;
}

export interface RetrievalMatch {
  chunk: KnowledgeChunk;
  score: number;
  matchedTerms: string[];
  matchedQueryTokenCount: number;
  queryCoverage: number;
}

// Prefijos ancla del dominio de los 4 documentos cargados (ruido laboral / SRT 85/12)
const DOMAIN_ANCHOR_PREFIXES = [
  "ruid", "sonid", "acustic", "decibel", "db", "laeq", "lcpic", "pico",
  "dosis", "dosimetr", "sonometr", "decibelimetr", "protocol", "instructiv", "85/12",
  "295/03", "srt", "audic", "auditiv", "oido", "acufen", "tts", "audiometr", "ototoxic",
  "frecuenc", "hertz", "hz", "infrason", "ultrason", "pascal", "fraccion", "tabla",
  "limit", "exposic", "integrac", "calibrac", "croqui", "plano", "guardavient",
  "orejer", "tapon", "endoaural", "copa", "barrer", "silenciador", "amortiguador",
  "establ", "intermitent", "impuls", "impact", "movil", "puest", "grill", "anex",
  "validez", "iram", "4074", "iec", "804", "tolueno", "xileno", "plomo", "disulfur",
  "trimetiltin", "monoxid", "rotacion", "sonorid", "logaritmic", "ponderac", "slow",
  "cuit", "razon", "establecimient", "profesional", "firma", "conclusion",
  "recomendacion", "c1/t1", "ciclo", "jornad", "turno", "19587", "24557", "140", "85", "80",
];

function isDomainAnchorToken(token: string): boolean {
  return DOMAIN_ANCHOR_PREFIXES.some((prefix) =>
    prefix.length <= 3 ? token === prefix : token.startsWith(prefix)
  );
}

// Temas explícitamente ajenos a los 4 documentos compartidos (otros protocolos/riesgos o consultas externas)
const EXPLICIT_OUT_OF_SCOPE_PHRASES = [
  "carga de fuego",
  "matafuego",
  "extintor",
  "incendio",
  "puesta a tierra",
  "res 900",
  "resolucion 900",
  "resolucion 84/12",
  "res 84/12",
  "iluminacion",
  "luxometro",
  "ergonomia",
  "res 886",
  "resolucion 886",
  "estres termico",
  "carga termica",
  "radiacion",
];

/**
 * Motor de recuperación documental estricto (solo sobre STRICT_KNOWLEDGE_BASE).
 * Exige coincidencia real de términos de la consulta y anclaje al dominio de los 4 archivos compartidos.
 */
export function retrieveStrictChunks(
  question: string,
  topK = 4
): { matches: RetrievalMatch[]; hasSufficientEvidence: boolean } {
  const normalizedQuestion = normalizeSpanish(question);
  const queryTokens = Array.from(new Set(tokenizeSpanish(question)));

  if (queryTokens.length === 0) {
    return { matches: [], hasSufficientEvidence: false };
  }

  // Detectar si pregunta explícitamente por un número de punto del instructivo (1 a 42)
  const fieldMatch = normalizedQuestion.match(
    /(?:punto|campo|item|referencia|casillero)\s*(?:n[°º]?\s*)?(\d{1,2})\b/
  );
  const explicitFieldNum = fieldMatch ? Number(fieldMatch[1]) : null;

  // Bloqueo preventivo si consulta por otros protocolos/temas ajenos sin mencionar ruido/85-12
  const mentionsNoiseDomain =
    Boolean(explicitFieldNum && explicitFieldNum >= 1 && explicitFieldNum <= 42) ||
    queryTokens.some((t) => isDomainAnchorToken(t));

  const hitsForeignTopic = EXPLICIT_OUT_OF_SCOPE_PHRASES.some((phrase) =>
    normalizedQuestion.includes(phrase)
  );
  if (hitsForeignTopic && !normalizedQuestion.includes("ruido") && !normalizedQuestion.includes("85/12")) {
    return { matches: [], hasSufficientEvidence: false };
  }

  if (!mentionsNoiseDomain) {
    return { matches: [], hasSufficientEvidence: false };
  }

  // Frecuencia de documento (IDF ligero)
  const docCount = STRICT_KNOWLEDGE_BASE.length;
  const docFreq = new Map<string, number>();
  const chunkTokensList = STRICT_KNOWLEDGE_BASE.map((chunk) => {
    const contentTokens = new Set(
      tokenizeSpanish(chunk.content + " " + chunk.section + " " + chunk.sourceDoc)
    );
    const keywordTokens = new Set(chunk.keywords.flatMap((kw) => tokenizeSpanish(kw)));
    const allTokens = new Set([...contentTokens, ...keywordTokens]);
    for (const t of allTokens) {
      docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
    }
    return {
      chunk,
      contentTokens,
      keywordTokens,
      normalizedContent: normalizeSpanish(chunk.content + " " + chunk.section),
      normalizedKeywords: chunk.keywords.map((k) => normalizeSpanish(k)),
    };
  });

  const scored: RetrievalMatch[] = [];

  for (const item of chunkTokensList) {
    let score = 0;
    const matchedTerms = new Set<string>();
    const matchedQueryTokens = new Set<string>();

    // Coincidencia con frases clave literales (ej. "suma de fracciones", "85/12", "140 dbc")
    for (const kw of item.normalizedKeywords) {
      if (kw.length >= 3 && normalizedQuestion.includes(kw)) {
        score += kw.includes(" ") ? 5.5 : 3.0;
        matchedTerms.add(kw);
      }
    }

    // Bonus explícito si preguntó por "punto X" (1..42)
    if (explicitFieldNum && explicitFieldNum >= 1 && explicitFieldNum <= 42) {
      if (
        item.normalizedKeywords.includes(`punto ${explicitFieldNum}`) ||
        item.normalizedContent.includes(`${explicitFieldNum})`)
      ) {
        score += 8;
        matchedTerms.add(`punto ${explicitFieldNum}`);
      }
    }

    // Coincidencia de tokens ponderada por IDF
    for (const token of queryTokens) {
      const df = docFreq.get(token) ?? 0;
      if (df === 0) continue;
      const idf = Math.log(1 + (docCount - df + 0.5) / (df + 0.5));

      if (item.keywordTokens.has(token)) {
        score += 2.2 * idf;
        matchedTerms.add(token);
        matchedQueryTokens.add(token);
      } else if (item.contentTokens.has(token)) {
        score += 1.2 * idf;
        matchedTerms.add(token);
        matchedQueryTokens.add(token);
      }
    }

    if (score > 0) {
      scored.push({
        chunk: item.chunk,
        score,
        matchedTerms: Array.from(matchedTerms),
        matchedQueryTokenCount: matchedQueryTokens.size,
        queryCoverage: matchedQueryTokens.size / queryTokens.length,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const topMatches = scored.slice(0, topK);

  const best = topMatches[0];
  if (!best) {
    return { matches: [], hasSufficientEvidence: false };
  }

  // Umbral estricto:
  // - Para consultas cortas (1-2 tokens), basta 1 token ancla con buen score (>= 2.5)
  // - Para consultas largas (>= 3 tokens), exigir al menos 2 tokens coincidentes o campo explícito
  const minMatchedTokens = queryTokens.length >= 3 && !explicitFieldNum ? 2 : 1;
  const hasSufficientEvidence =
    best.score >= 2.5 &&
    (best.matchedQueryTokenCount >= minMatchedTokens || Boolean(explicitFieldNum)) &&
    (best.queryCoverage >= 0.25 || best.score >= 5.5);

  return {
    matches: hasSufficientEvidence
      ? topMatches.filter((m) => m.score >= Math.max(2.0, best.score * 0.4))
      : [],
    hasSufficientEvidence,
  };
}
