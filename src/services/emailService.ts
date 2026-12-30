import { getServerEnv } from "@/config/env";

export function buildConfirmSignupEmailHtml(confirmationUrl: string): string {
  return `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
  <div style="max-width: 540px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
    <div style="background-color: #0f172a; padding: 24px 28px; color: #ffffff;">
      <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #22d3ee;">
        Protocolo Oficial · Resolución S.R.T. N° 85/12
      </div>
      <h1 style="margin: 6px 0 0 0; font-size: 20px; font-weight: 700; color: #ffffff;">
        App Ruido Laboral
      </h1>
    </div>

    <div style="padding: 28px;">
      <h2 style="margin: 0 0 12px 0; font-size: 18px; color: #0f172a;">
        Confirmá tu dirección de correo electrónico
      </h2>
      <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #475569;">
        ¡Bienvenido/a a <strong>App Ruido Laboral</strong>! Para activar tu cuenta y comenzar a calcular, guardar y sincronizar en la nube tus Protocolos de Medición de Ruido en el Ambiente Laboral, confirmá tu correo haciendo clic en el botón:
      </p>

      <div style="margin: 26px 0; text-align: center;">
        <a
          href="${confirmationUrl}"
          style="display: inline-block; background-color: #0891b2; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 26px; border-radius: 10px;"
        >
          Confirmar mi correo e ingresar
        </a>
      </div>

      <p style="margin: 0 0 12px 0; font-size: 12px; line-height: 1.5; color: #64748b;">
        Si el botón no funciona, copiá y pegá este enlace en tu navegador:
      </p>
      <p style="margin: 0 0 20px 0; font-size: 11px; word-break: break-all; color: #0e7490;">
        ${confirmationUrl}
      </p>

      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />

      <p style="margin: 0; font-size: 11px; line-height: 1.5; color: #94a3b8;">
        Si no solicitaste crear una cuenta en <strong>App Ruido Laboral</strong>, podés ignorar este correo con seguridad.
      </p>
    </div>
  </div>
</div>`;
}

export function buildResetPasswordEmailHtml(recoveryUrl: string): string {
  return `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
  <div style="max-width: 540px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
    <div style="background-color: #0f172a; padding: 24px 28px; color: #ffffff;">
      <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #22d3ee;">
        Protocolo Oficial · Resolución S.R.T. N° 85/12
      </div>
      <h1 style="margin: 6px 0 0 0; font-size: 20px; font-weight: 700; color: #ffffff;">
        App Ruido Laboral
      </h1>
    </div>

    <div style="padding: 28px;">
      <h2 style="margin: 0 0 12px 0; font-size: 18px; color: #0f172a;">
        Restablecé tu contraseña
      </h2>
      <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: #475569;">
        Recibimos una solicitud para cambiar la contraseña de tu cuenta en <strong>App Ruido Laboral</strong>. Hacé clic en el siguiente botón para elegir una nueva clave de acceso:
      </p>

      <div style="margin: 26px 0; text-align: center;">
        <a
          href="${recoveryUrl}"
          style="display: inline-block; background-color: #0891b2; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 26px; border-radius: 10px;"
        >
          Elegir nueva contraseña
        </a>
      </div>

      <p style="margin: 0 0 12px 0; font-size: 12px; line-height: 1.5; color: #64748b;">
        Si el botón no funciona, copiá y pegá este enlace en tu navegador:
      </p>
      <p style="margin: 0 0 20px 0; font-size: 11px; word-break: break-all; color: #0e7490;">
        ${recoveryUrl}
      </p>

      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />

      <p style="margin: 0; font-size: 11px; line-height: 1.5; color: #94a3b8;">
        Si no solicitaste cambiar tu contraseña, podés ignorar este correo. Tu contraseña actual seguirá funcionando sin cambios.
      </p>
    </div>
  </div>
</div>`;
}

export function buildPurchaseConfirmationEmailHtml(params: {
  subscriberName: string;
  planLabel: string;
  amountArs: number;
  paymentId: string;
  expiresAtDisplay: string;
  includesAi: boolean;
  isRecurring?: boolean;
  appUrl: string;
}): string {
  const formattedAmount = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(params.amountArs);

  return `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
  <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
    <div style="background-color: #0f172a; padding: 24px 28px; color: #ffffff;">
      <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #22d3ee;">
        Preciso H&amp;S · Protocolo Res. S.R.T. N° 85/12
      </div>
      <h1 style="margin: 6px 0 0 0; font-size: 20px; font-weight: 700; color: #ffffff;">
        ¡Gracias por tu suscripción en App Ruido Laboral!
      </h1>
    </div>

    <div style="padding: 28px;">
      <p style="margin: 0 0 14px 0; font-size: 14px; line-height: 1.6; color: #334155;">
        Hola <strong>${params.subscriberName || "Profesional"}</strong>, tu pago fue acreditado correctamente por <strong>Mercado Pago</strong> y tu membresía ya está activa.
      </p>

      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin: 18px 0;">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #334155;">
          <tr>
            <td style="padding: 5px 0; color: #64748b;">Membresía activada:</td>
            <td style="padding: 5px 0; text-align: right; font-weight: 700; color: #0f172a;">${params.planLabel}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;">Monto abonado:</td>
            <td style="padding: 5px 0; text-align: right; font-weight: 700; color: #059669;">${formattedAmount}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;">Operación Mercado Pago:</td>
            <td style="padding: 5px 0; text-align: right; font-family: monospace;">#${params.paymentId}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b;">Vigencia hasta:</td>
            <td style="padding: 5px 0; text-align: right; font-weight: 700;">${params.expiresAtDisplay}</td>
          </tr>
        </table>
      </div>

      <p style="margin: 0 0 10px 0; font-size: 13px; font-weight: 700; color: #0f172a;">
        Qué tenés habilitado ahora:
      </p>
      <ul style="margin: 0 0 22px 0; padding-left: 18px; font-size: 13px; line-height: 1.7; color: #475569;">
        <li>PDF Oficial de 3 hojas <strong>limpio sin marca de agua</strong> + Memoria de Cálculos.</li>
        <li>Exportación a <strong>Excel oficial (.xlsx)</strong> de 5 hojas.</li>
        <li>Puntos de medición ilimitados, adjuntos y borrador automático de Conclusiones.</li>
        ${
          params.includesAi
            ? "<li><strong>Agente de IA Normativo Estricto</strong> desbloqueado (solo Res. S.R.T. N° 85/12 y Guía Práctica N° 2, con citas exactas).</li>"
            : ""
        }
        ${
          params.isRecurring
            ? "<li><strong>Renovación automática mensual activa</strong> en Mercado Pago. Podés cancelar la renovación en cualquier momento desde la app o desde tu cuenta de Mercado Pago.</li>"
            : ""
        }
      </ul>

      <div style="margin: 24px 0; text-align: center;">
        <a
          href="${params.appUrl}"
          style="display: inline-block; background-color: #0891b2; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 700; padding: 13px 26px; border-radius: 10px;"
        >
          Ingresar a App Ruido Laboral
        </a>
      </div>

      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="margin: 0; font-size: 11px; color: #94a3b8;">
        App Ruido Laboral · Preciso H&amp;S. Todos los derechos reservados.
      </p>
    </div>
  </div>
</div>`;
}

export function buildAdminNewSaleEmailHtml(params: {
  subscriberName: string;
  subscriberEmail: string;
  subscriberPhone: string;
  subscriberDniCuit: string;
  planLabel: string;
  amountArs: number;
  paymentId: string;
  expiresAtDisplay: string;
}): string {
  const formattedAmount = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(params.amountArs);

  return `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: #f8fafc; padding: 24px 16px; color: #0f172a;">
  <div style="max-width: 560px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden;">
    <div style="background-color: #059669; padding: 18px 24px; color: #ffffff;">
      <h1 style="margin: 0; font-size: 18px;">Nueva venta aprobada · App Ruido Laboral</h1>
    </div>
    <div style="padding: 22px; font-size: 13px; line-height: 1.6; color: #334155;">
      <p style="margin: 0 0 12px 0;">Se acreditó un nuevo pago en <strong>Mercado Pago</strong> y la membresía ya fue activada automáticamente en Supabase:</p>
      <table style="width: 100%; border-collapse: collapse;">
        <tr><td style="padding: 4px 0; color: #64748b;">Membresía:</td><td style="text-align: right; font-weight: 700;">${params.planLabel}</td></tr>
        <tr><td style="padding: 4px 0; color: #64748b;">Monto:</td><td style="text-align: right; font-weight: 700; color: #059669;">${formattedAmount}</td></tr>
        <tr><td style="padding: 4px 0; color: #64748b;">Nombre y Apellido:</td><td style="text-align: right;">${params.subscriberName || "—"}</td></tr>
        <tr><td style="padding: 4px 0; color: #64748b;">Email:</td><td style="text-align: right;">${params.subscriberEmail || "—"}</td></tr>
        <tr><td style="padding: 4px 0; color: #64748b;">Teléfono:</td><td style="text-align: right;">${params.subscriberPhone || "—"}</td></tr>
        <tr><td style="padding: 4px 0; color: #64748b;">DNI / C.U.I.T.:</td><td style="text-align: right;">${params.subscriberDniCuit || "—"}</td></tr>
        <tr><td style="padding: 4px 0; color: #64748b;">Pago MP ID:</td><td style="text-align: right; font-family: monospace;">#${params.paymentId}</td></tr>
        <tr><td style="padding: 4px 0; color: #64748b;">Vigente hasta:</td><td style="text-align: right;">${params.expiresAtDisplay}</td></tr>
      </table>
    </div>
  </div>
</div>`;
}

export function buildCancellationEmailHtml(params: {
  subscriberName: string;
  expiresAtDisplay: string;
  appUrl: string;
}): string {
  return `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
  <div style="max-width: 540px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
    <div style="background-color: #0f172a; padding: 24px 28px; color: #ffffff;">
      <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #22d3ee;">
        Preciso H&amp;S · App Ruido Laboral
      </div>
      <h1 style="margin: 6px 0 0 0; font-size: 20px; font-weight: 700; color: #ffffff;">
        Renovación automática cancelada
      </h1>
    </div>
    <div style="padding: 28px; font-size: 14px; line-height: 1.6; color: #334155;">
      <p style="margin: 0 0 14px 0;">
        Hola <strong>${params.subscriberName || "Profesional"}</strong>, confirmamos que se canceló el débito automático mensual de tu suscripción en <strong>Mercado Pago</strong>.
      </p>
      <p style="margin: 0 0 18px 0;">
        No se realizarán nuevos cobros. Vas a seguir teniendo acceso completo a tus funciones Pro hasta el <strong>${params.expiresAtDisplay}</strong>.
      </p>
      <div style="margin: 22px 0; text-align: center;">
        <a
          href="${params.appUrl}"
          style="display: inline-block; background-color: #0891b2; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 700; padding: 12px 24px; border-radius: 10px;"
        >
          Volver a App Ruido Laboral
        </a>
      </div>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="margin: 0; font-size: 11px; color: #94a3b8;">
        App Ruido Laboral · Preciso H&amp;S. Todos los derechos reservados.
      </p>
    </div>
  </div>
</div>`;
}

export async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ id: string }> {
  const { resendApiKey, resendFromEmail } = getServerEnv();
  if (!resendApiKey) {
    throw new Error("RESEND_API_KEY no está configurada.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: resendFromEmail,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Resend HTTP ${response.status}: ${errText.slice(0, 240)}`);
  }

  return (await response.json()) as { id: string };
}
