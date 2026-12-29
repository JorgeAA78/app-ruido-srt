import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { getEntitlements, MEMBERSHIP_PRICES_ARS } from "../src/config/plans";
import { OUT_OF_SCOPE_RESPONSE } from "../src/data/knowledgeBase";
import {
  calculateProjectedDose,
  createGuideExampleProtocol,
  evaluateMeasurementPoint,
  evaluateStableNoise,
} from "../src/services/noiseCalculations";
import { askStrictNoiseAgent } from "../src/services/strictAiAgent";
import {
  encodeSubscriptionToken,
  isActiveProSession,
  verifySubscriptionToken,
} from "../src/utils/subscriptionToken";

async function run() {
  console.log("=== 1. Verificación del Motor de Cálculo Acústico (Guía Práctica N° 2 SRT) ===");

  const exampleProtocol = createGuideExampleProtocol();

  // Ejemplo 1 Guía Práctica N° 2 (págs. 6-7):
  // 60m@88 (1/4) + 60m@91 (1/2) + 240m@82 (4/16) + 120m@87->88 (2/4) = 1.5 > 1 => NO CUMPLE
  const pt1 = exampleProtocol.measurements[0];
  const ev1 = evaluateMeasurementPoint(pt1, "tabla_guia_srt");
  assert.equal(ev1.fractionSum, 1.5, `Esperado 1.5, obtenido ${ev1.fractionSum}`);
  assert.equal(ev1.complies, "NO", "Ejemplo 1 debe dar NO CUMPLE");
  console.log("✔ Ejemplo 1 Guía SRT (suma de fracciones):", ev1.fractionFormulaText, "->", ev1.complies);

  // Ejemplo 2 Guía Práctica N° 2 (págs. 7-8):
  // 8 horas a 90 dBA -> fila 91 dBA -> T máx = 2 horas => NO CUMPLE
  const pt2 = exampleProtocol.measurements[1];
  const ev2 = evaluateMeasurementPoint(pt2, "tabla_guia_srt");
  assert.equal(ev2.matchedTableDba, 91, "90 dBA debe ingresar a fila 91 dBA");
  assert.equal(ev2.maxAllowedHours, 2, "Máximo permitido para 91 dBA es 2 h");
  assert.equal(ev2.complies, "NO", "Ejemplo 2 debe dar NO CUMPLE");
  console.log("✔ Ejemplo 2 Guía SRT (8h a 90 dBA):", ev2.matchedTableLabel, "->", ev2.complies);

  // Ejemplo 3: Dosimetría proyectada por proporción de tiempo (38% en 4h -> 76% en 8h => SI)
  const pt3 = exampleProtocol.measurements[2];
  const ev3 = evaluateMeasurementPoint(pt3, "tabla_guia_srt");
  assert.equal(ev3.projectedDosePercent, 76, "Dosis proyectada debe ser 76%");
  assert.equal(ev3.complies, "SI", "76% <= 100% debe dar SI");
  console.log("✔ Dosimetría proyectada:", ev3.doseProjectionFormulaText, "->", ev3.complies);

  // Ejemplo 4: < 80 dBA no computa => SI
  const pt4 = exampleProtocol.measurements[3];
  const ev4 = evaluateMeasurementPoint(pt4, "tabla_guia_srt");
  assert.equal(ev4.complies, "SI", "74 dBA debe dar SI");
  console.log("✔ Exposición < 80 dBA:", ev4.matchedTableLabel, "->", ev4.complies);

  // Caso crítico: LCpico > 140 dBC SIEMPRE es NO CUMPLE
  const ptPeakFail = { ...pt4, lcPeakDbc: 141 };
  const evPeak = evaluateMeasurementPoint(ptPeakFail, "tabla_guia_srt");
  assert.equal(evPeak.peakComplies, false);
  assert.equal(evPeak.complies, "NO", "LCpico 141 dBC debe dar NO CUMPLE");
  console.log("✔ Límite absoluto LCpico > 140 dBC bloqueado correctamente ->", evPeak.complies);

  // Proyección por ciclos
  const cycleDose = calculateProjectedDose({
    mode: "por_ciclos",
    measuredDosePercent: 28,
    measurementDurationHours: null,
    totalExposureHours: null,
    cyclesCount: 4,
  });
  assert.equal(cycleDose.projectedPercent, 112);
  console.log("✔ Proyección por ciclos:", cycleDose.formulaText);

  // Ruido estable (<= 5 dB en ponderación S)
  const stable = evaluateStableNoise([83.5, 85.0, 84.2, 86.1, 84.8]);
  assert.equal(stable.isStable, true);
  assert.equal(stable.rangeDb, 2.6);
  console.log("✔ Ruido estable verificado: rango =", stable.rangeDb, "dB, media =", stable.arithmeticMeanDba, "dBA");

  console.log("\n=== 2. Verificación del Agente de IA Estricto (Solo Fuente Compartida) ===");

  const q1 = await askStrictNoiseAgent("¿Cuánto tiempo de validez tiene el protocolo de medición de ruido?");
  assert.equal(q1.inScope, true);
  assert.match(q1.answer.toLowerCase(), /12|doce/);
  console.log("✔ Consulta en fuente (validez 12 meses): OK · Citas:", q1.citations.length);

  const q2 = await askStrictNoiseAgent("¿Cuál es el nivel pico ponderado C máximo permitido en dBC?");
  assert.equal(q2.inScope, true);
  assert.match(q2.answer, /140/);
  console.log("✔ Consulta en fuente (límite 140 dBC): OK · Citas:", q2.citations.length);

  const q3 = await askStrictNoiseAgent("¿Qué agentes químicos ototóxicos aumentan el daño auditivo?");
  assert.equal(q3.inScope, true);
  assert.match(q3.answer.toLowerCase(), /tolueno/);
  console.log("✔ Consulta en fuente (agentes ototóxicos): OK · Citas:", q3.citations.length);

  const qOut1 = await askStrictNoiseAgent("¿Cuál es la carga de fuego de un depósito de papel y cartón?");
  assert.equal(qOut1.inScope, false, "Carga de fuego debe ser rechazada por estar fuera de fuente");
  assert.equal(qOut1.answer, OUT_OF_SCOPE_RESPONSE);
  console.log("✔ Bloqueo fuera de fuente (carga de fuego): BLOQUEADO CORRECTAMENTE");

  const qOut2 = await askStrictNoiseAgent("¿Quién ganó el mundial de fútbol en Qatar 2022?");
  assert.equal(qOut2.inScope, false, "Pregunta general debe ser rechazada");
  assert.equal(qOut2.answer, OUT_OF_SCOPE_RESPONSE);
  console.log("✔ Bloqueo fuera de fuente (fútbol): BLOQUEADO CORRECTAMENTE");

  console.log("\n=== 3. Verificación del Modelo Freemium, Suscripciones Firmadas y PWA ===");

  const freeEnt = getEntitlements("free");
  const singleEnt = getEntitlements("single_report");
  const proEnt = getEntitlements("pro");
  assert.equal(freeEnt.aiAgentAccess, false, "Plan Gratuito NO debe tener acceso a IA");
  assert.equal(freeEnt.pdfCleanExport, false, "Plan Gratuito lleva marca de agua precisohys");
  assert.equal(singleEnt.aiAgentAccess, false, "Por 1 Informe NO debe habilitar IA");
  assert.equal(singleEnt.pdfCleanExport, true, "Por 1 Informe SÍ habilita PDF limpio sin marca");
  assert.equal(singleEnt.excelExport, true, "Por 1 Informe SÍ habilita Excel");
  assert.equal(proEnt.aiAgentAccess, true, "Plan Pro SÍ debe tener acceso a IA");
  assert.equal(MEMBERSHIP_PRICES_ARS.single_report, 10000);
  assert.equal(MEMBERSHIP_PRICES_ARS.monthly, 20000);
  assert.equal(MEMBERSHIP_PRICES_ARS.annual, 200000);
  console.log("✔ Permisos y precios de las 4 membresías verificados ($0 / $10.000 / $20.000 / $200.000)");

  const proToken = encodeSubscriptionToken({
    plan: "pro",
    status: "active",
    billingCycle: "monthly",
    reportCredits: 0,
    unlockedReports: [],
    provider: "demo",
    subscriberEmail: "test@pro.ar",
    expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    issuedAt: new Date().toISOString(),
  });
  assert.equal(isActiveProSession(verifySubscriptionToken(proToken)), true);

  // Token manipulado debe ser rechazado (cae a plan free)
  const tamperedToken = proToken.slice(0, -4) + "XXXX";
  assert.equal(isActiveProSession(verifySubscriptionToken(tamperedToken)), false);

  // Token vencido debe ser rechazado
  const expiredToken = encodeSubscriptionToken({
    plan: "pro",
    status: "active",
    billingCycle: "monthly",
    reportCredits: 0,
    unlockedReports: [],
    provider: "demo",
    subscriberEmail: "expired@pro.ar",
    expiresAt: new Date(Date.now() - 86_400_000).toISOString(),
    issuedAt: new Date().toISOString(),
  });
  assert.equal(isActiveProSession(verifySubscriptionToken(expiredToken)), false);
  console.log("✔ Seguridad de tokens HMAC-SHA256 (válido, manipulado y vencido): OK");

  for (const rel of [
    "public/sw.js",
    "public/icons/icon-192.png",
    "public/icons/icon-512.png",
    "public/icons/icon-maskable-512.png",
    "public/icons/apple-touch-icon.png",
  ]) {
    assert.equal(fs.existsSync(path.join(process.cwd(), rel)), true, `Falta asset PWA: ${rel}`);
  }
  console.log("✔ Assets PWA (Service Worker + 4 íconos PNG): OK");

  console.log("\n✅ TODAS LAS VERIFICACIONES PASARON CON ÉXITO.");
}

run().catch((err) => {
  console.error("❌ Error en verificación:", err);
  process.exit(1);
});
