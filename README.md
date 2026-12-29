# Sistema de Cálculo de Ruido Laboral — Resolución S.R.T. N° 85/12

Aplicación Full Stack (Next.js App Router + React + TypeScript + Tailwind CSS + Supabase) diseñada para profesionales de Higiene y Seguridad en el Trabajo en Argentina, siguiendo el **Anexo de la Resolución S.R.T. N° 85/12**, su **Instructivo oficial (puntos 1 al 42)** y la **Guía Práctica N° 2 de la S.R.T. ("El Ruido en el Ambiente Laboral")**.

## Funcionalidades principales

1. **Protocolo Oficial Completo (Hojas 1/3, 2/3 y 3/3)**:
   - **Hoja 1/3 — Datos (campos 1 al 16)**: Datos del establecimiento, instrumento (Clase/Tipo 2 mín. IRAM 4074 / IEC 804), fechas/horarios, condiciones de trabajo, adjuntos obligatorios (Certificado de calibración y Plano/croquis) y **alerta automática de validez de 12 meses** (Art. 2° Res. S.R.T. N° 85/12).
   - **Hoja 2/3 — Grilla 1 y Motor de Cálculo Acústico (campos 17 al 34)**:
     - Evaluación de **Nivel Sonoro Continuo Equivalente ($L_{\text{Aeq},T_e}$)** contra la **Tabla de Valores Límite** (criterio conservador de la Guía Práctica N° 2 SRT o fórmula continua 3 dB).
     - **Suma de Fracciones multi-período** ($C_1/T_1 + C_2/T_2 + \dots + C_n/T_n \le 1$) con generación automática de la memoria de cálculos para adjuntar (punto 31).
     - **Dosimetría (% de dosis)** con criterio 85 dBA / 8 h y tasa de intercambio 3 dB, incluyendo proyección a jornada total por proporción de tiempo o por cantidad de ciclos.
     - Validación estricta del **nivel pico ponderado C ($L_{\text{Cpico}} \le 140\text{ dBC}$)** y umbral de cómputo ($\ge 80\text{ dBA}$).
     - Alertas normativas automáticas (puesto móvil $\rightarrow$ dosimetría, nota $\Delta$, sonidos $> 120\text{ dB}$, niveles estables $\ge 3\text{ s}$).
   - **Hoja 3/3 — Conclusiones y Recomendaciones (campos 35 al 42)**:
     - Generador de borrador de conclusiones a partir de la Grilla 1.
     - Banco de recomendaciones jerarquizado según la Guía Práctica N° 2 (*1. Fuente $\rightarrow$ 2. Barreras $\rightarrow$ 3. Trabajador*).
   - Ayuda normativa contextual en cada campo `(1)` a `(42)` con el texto literal del Instructivo.

2. **Agente de IA Documental Estricto ("Solo Fuente Oficial")**:
   - Responde **única y exclusivamente** en base a los 4 documentos cargados:
     1. Resolución S.R.T. N° 85/12
     2. Instructivo Oficial (puntos 1 al 42)
     3. Plantilla del Protocolo (Hojas 1/3, 2/3 y 3/3)
     4. Guía Práctica N° 2 S.R.T.
   - Bloquea consultas fuera de fuente sin inventar ni salir del material.
   - Incluye citas literales verificables (documento, sección y página/punto).
   - Funciona de inmediato en **Modo Documental Local Estricto** y se potencia automáticamente con **Gemini API (`temperature: 0`, grounding cerrado)** al definir `GEMINI_API_KEY` en `.env.local`.

3. **Exportación Oficial y Herramientas Rápidas**:
   - **Impresión / PDF Oficial** fiel a las 3 hojas del Anexo + Anexo Memoria de Cálculos.
   - **Excel (`.xlsx`)** con 5 hojas: `DATOS`, `GRILLA 1`, `GRILLA 2`, `MEMORIA CALCULOS` e `INSTRUCTIVO`.
   - **Herramientas Acústicas**: Tabla interactiva de Valores Límite, Calculadora de Proyección de Dosimetría y Verificador de Ruido Estable ($\le 5\text{ dB}$ en ponderación S).

## Modelo Freemium (Plan Gratuito vs. Plan Pro Suscriptor)

- **Plan Gratuito**: Protocolo Res. S.R.T. N° 85/12 completo (hasta 5 puntos por protocolo y 1 expediente guardado), motor de cálculo completo, vista previa/PDF, tabla interactiva, herramientas acústicas y uso como PWA offline.
- **Plan Pro (Suscripción Mensual / Anual)**:
  - **Agente de IA Normativo Estricto** (exclusivo suscriptores Pro, validado en `/api/agent` con HTTP `403` para cuentas gratuitas).
  - Puntos de medición y expedientes ilimitados.
  - Exportación a **Excel oficial (`.xlsx`)** de 5 hojas + Memoria de Cálculos.
  - PDF Oficial limpio sin pie de versión gratuita, adjuntos de calibración/plano y generador automático de Conclusiones.
  - Preparado para cobros reales con **Mercado Pago** (`/api/subscription` + `/api/webhooks/mercadopago`) y con **Modo Prueba Local** para alternar entre Gratis y Pro desde el botón de planes.

## PWA (Desktop, Tablet y Mobile)

- Instalable como app nativa en Windows/Mac/Linux, Android e iOS (`src/app/manifest.ts`, `public/sw.js` e íconos PNG en `public/icons/`).
- Navegación inferior fija tipo app en celulares, barra adaptativa en tablet/desktop y soporte offline en planta.

## Ejecución local

```bash
npm install
npm run verify:engine   # Verifica ejemplos de la Guía Práctica N° 2 y bloqueo del Agente IA
npm run dev             # Abre http://localhost:3000
```

## Configuración opcional (Gemini API y Supabase)

1. Copiá `.env.example` a `.env.local`.
2. Para activar síntesis conversacional estricta con Gemini: completá `GEMINI_API_KEY`.
3. Para persistencia en la nube con Supabase: ejecutá `supabase/schema.sql` en el SQL Editor de tu proyecto Supabase y completá `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
