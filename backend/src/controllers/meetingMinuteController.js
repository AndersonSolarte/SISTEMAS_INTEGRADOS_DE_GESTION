const crypto = require('crypto');
const { createSigningToken, signingTokenParticipantId, verifySigningToken } = require('../services/meetingMinuteSigningToken');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const { OAuth2Client } = require('google-auth-library');
const { Op } = require('sequelize');
const { sequelize } = require('../config/database');
const {
  DigitalMeetingMinute, DigitalMeetingParticipant, DigitalMeetingSignature,
  DigitalMeetingSchedule, GoogleCalendarConnection, Documento, User,
  PoblacionalMatriculado, PoblacionalCaracterizacion
} = require('../models');
const {
  MEETING_MINUTE_FORMATS,
  getMeetingMinuteFeatureState,
  getMeetingMinuteFormatMeta,
  getMeetingMinuteFormatStates,
  isMeetingMinuteDocument,
  isMeetingMinuteFormatEnabled,
  resolveMeetingMinuteFormatCode,
  setMeetingMinuteFeatureState,
  setMeetingMinuteFormatState
} = require('../config/meetingMinuteConfig');
const { generateActaBuffer } = require('../services/actaExportService');
const { generateMeetingMinutePdf } = require('../services/meetingMinutePdfService');
const { generateCouncilActaBuffer } = require('../services/councilMinuteExportService');
const { generateCouncilMinutePdf } = require('../services/councilMinutePdfService');
const { sendInstitutionalEmail, renderInstitutionalTemplate, escapeHtml } = require('../services/emailService');
const {
  PRIVACY_POLICY_NOTICE, PRIVACY_POLICY_URL, PRIVACY_POLICY_VERSION
} = require('../constants/privacyPolicy');
const { ROLES } = require('../constants/roles');
const { formatPersonName } = require('../utils/formatPersonName');
const {
  getCalendarConfiguration, normalizeAttendees, checkAvailability, findAvailableSlots, saveCalendarEvent, cancelCalendarEvent
} = require('../services/meetingCalendarService');
const {
  getOAuthConfiguration, createAuthorizationUrl, readAuthorizationState,
  exchangeAuthorizationCode, encryptRefreshToken, createConnectedOAuthClient
} = require('../services/meetingCalendarOAuthService');

const PRIVATE_ROOT = path.resolve(process.env.SIAC_MEETING_MINUTE_DIR || path.join(__dirname, '../../uploads/.private/digital-meeting-minutes'));
const SIGNATURE_ROOT = path.join(PRIVATE_ROOT, 'signatures');
const MINUTE_RETENTION_DAYS = Math.max(1, Number.parseInt(process.env.MEETING_MINUTE_RETENTION_DAYS || process.env.MEETING_MINUTE_TRASH_RETENTION_DAYS, 10) || 30);
const MINUTE_RETENTION_MS = MINUTE_RETENTION_DAYS * 24 * 60 * 60 * 1000;
const ensureDir = (dir) => fs.mkdirSync(dir, { recursive: true });
const hash = (value) => crypto.createHash('sha256').update(Buffer.isBuffer(value) ? value : String(value || '')).digest('hex');
const contentHash = (value) => hash(JSON.stringify(value));
const isAdmin = (user) => String(user?.role || '') === 'administrador';
const GENERAL_ADMIN_EMAIL = 'sgc@unicesmag.edu.co';
const isGeneralAdmin = (user) => String(user?.email || '').trim().toLowerCase() === GENERAL_ADMIN_EMAIL;
const isGestionProcesosRole = (user) => String(user?.role || '').trim().toLowerCase() === ROLES.GESTION_PROCESOS;
const resolveStatisticsActionPermissions = (user) => {
  const generalAdmin = isGeneralAdmin(user);
  const gestionProcesos = isGestionProcesosRole(user);
  return {
    can_view_pdf: generalAdmin,
    can_download_pdf: generalAdmin,
    can_resend_pending: generalAdmin || gestionProcesos,
    can_reactivate: generalAdmin || isAdmin(user),
    can_delete_permanently: generalAdmin
  };
};
const clean = (value, max = 8000) => String(value || '').replace(/\u0000/g, '').trim().slice(0, max);
const formatDependencyOfficeLocation = (value) => {
  const dependency = clean(value, 220).replace(/\s+/g, ' ');
  if (!dependency) return '';
  if (/^oficina\b/i.test(dependency)) return dependency;
  return `Oficina de ${dependency}`;
};
const maskAndEncryptIp = (ip = '') => {
  if (!ip) return null;
  const cleanIp = String(ip).replace(/^::ffff:/, '').trim();
  if (cleanIp === '::1' || cleanIp === '127.0.0.1') {
    return '127.***.***.1 (Protegida · Cifrada)';
  }
  const parts = cleanIp.split('.');
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.***.*** (Protegida · Cifrada)`;
  }
  if (cleanIp.includes(':')) {
    const v6 = cleanIp.split(':');
    return `${v6.slice(0, 2).join(':')}:****:**** (Protegida · Cifrada)`;
  }
  return '***.***.***.*** (Protegida · Cifrada)';
};
const cleanRichText = (value) => String(value || '').replace(/\u0000/g, '').trim();
const buildPrivacyPolicyEmailSection = (isExternal) => {
  if (!isExternal) return { html: '', text: '' };
  const paragraphs = PRIVACY_POLICY_NOTICE.split('\n\n').map((paragraph) => `<p style="margin:0 0 12px;line-height:1.65">${escapeHtml(paragraph)}</p>`).join('');
  return {
    html: `<div style="margin:20px 0;padding:18px;border:1px solid #bfdbfe;border-radius:12px;background:#f8fbff"><h3 style="margin:0 0 12px;color:#174ea6">Autorización para el tratamiento de datos personales</h3>${paragraphs}<p style="margin:12px 0"><a href="${PRIVACY_POLICY_URL}" target="_blank" rel="noopener noreferrer">Consultar la política institucional completa</a></p><p style="margin:12px 0 0;font-weight:700">Para continuar, abra el acta y marque la casilla de autorización antes de confirmar su firma.</p></div>`,
    text: `\n\nAUTORIZACIÓN PARA EL TRATAMIENTO DE DATOS PERSONALES\n\n${PRIVACY_POLICY_NOTICE}\n\nPara continuar, abra el acta y marque la casilla de autorización antes de confirmar su firma.`
  };
};
const RICH_TAGS = new Set(['div', 'p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'h2', 'h3', 'blockquote', 'hr', 'a', 'span', 'font', 'table', 'thead', 'tbody', 'tr', 'th', 'td']);
const sanitizeRichText = (value) => cleanRichText(value)
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
  .replace(/<(\/)?([a-z0-9]+)([^>]*)>/gi, (source, closing, rawTag, attributes) => {
    const tag = rawTag.toLowerCase();
    if (!RICH_TAGS.has(tag)) return '';
    if (closing) return tag === 'br' || tag === 'hr' ? '' : `</${tag}>`;
    if (tag === 'br' || tag === 'hr') return `<${tag}>`;
    const alignment = /text-align\s*:\s*(left|center|right|justify)/i.exec(attributes || '')?.[1]?.toLowerCase();
    const color = /(?:color\s*:\s*)(#[0-9a-f]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))/i.exec(attributes || '')?.[1]
      || /\bcolor\s*=\s*["']([^"']+)["']/i.exec(attributes || '')?.[1];
    const fontFamily = /font-family\s*:\s*([^;"']+)/i.exec(attributes || '')?.[1]?.trim()
      || /\bface\s*=\s*["']([^"']+)["']/i.exec(attributes || '')?.[1]?.trim();
    const fontSize = /font-size\s*:\s*(\d{1,2})(px|pt)/i.exec(attributes || '');
    const indent = /margin-left\s*:\s*(\d{1,3})px/i.exec(attributes || '')?.[1];
    const styles = [];
    if (alignment) styles.push(`text-align:${alignment}`);
    if (color && /^(#[0-9a-f]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/i.test(color)) styles.push(`color:${color}`);
    if (fontFamily && /^(Arial|Georgia|Times New Roman|Verdana|sans-serif)$/i.test(fontFamily)) styles.push(`font-family:${fontFamily}`);
    if (fontSize) styles.push(`font-size:${Math.min(32, Math.max(9, Number(fontSize[1])))}${fontSize[2].toLowerCase()}`);
    if (indent) styles.push(`margin-left:${Math.min(200, Number(indent))}px`);
    const style = styles.length ? ` style="${styles.join(';')}"` : '';
    if (tag === 'a') {
      const href = /\bhref\s*=\s*["']([^"']+)["']/i.exec(attributes || '')?.[1] || '';
      if (!/^(https?:\/\/|mailto:)/i.test(href)) return '';
      return `<a href="${href.replace(/["<>]/g, '')}" target="_blank" rel="noopener noreferrer"${style}>`;
    }
    const legacySize = /\bsize\s*=\s*["']?([1-7])["']?/i.exec(attributes || '')?.[1];
    return `<${tag}${style}${tag === 'font' && legacySize ? ` size="${legacySize}"` : ''}>`;
  });
const richPlainText = (value) => sanitizeRichText(value).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim();
const participantIdentity = (participant = {}) => ({
  document: clean(participant.document, 100).toLowerCase(),
  email: clean(participant.email, 254).toLowerCase()
});
const participantMembershipKey = (participant = {}) => {
  if (participant.user_id) return `user:${participant.user_id}`;
  const identity = participantIdentity(participant);
  if (identity.document) return `doc:${identity.document}`;
  if (identity.email) return `email:${identity.email}`;
  return '';
};
const hasSameParticipantMembership = (currentParticipants = [], requestedParticipants = []) => {
  const current = currentParticipants.map(participantMembershipKey).filter(Boolean).sort();
  const requested = requestedParticipants.map(participantMembershipKey).filter(Boolean).sort();
  return current.length === requested.length && current.every((key, index) => key === requested[index]);
};
const formatSentenceCase = (value = '') => {
  const text = clean(value, 500).replace(/\s+/g, ' ').trim();
  if (!text) return '';
  const letters = text.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '');
  if (letters && letters === letters.toLocaleUpperCase('es')) {
    const lower = text.toLocaleLowerCase('es');
    return lower.charAt(0).toLocaleUpperCase('es') + lower.slice(1);
  }
  return text;
};
const participantRoleLabel = (participant = {}) => {
  const role = clean(participant.role_title, 220);
  const organization = clean(participant.organization, 240);
  if (participant.user_id && (!organization || /universidad cesmag/i.test(organization))) {
    return formatSentenceCase(role);
  }
  return [organization, role].map(formatSentenceCase).filter(Boolean).join(' · ');
};
const placeResponsibleFirst = (participants = [], responsible = {}) => {
  const responsiblesList = Array.isArray(responsible) ? responsible : [responsible];
  const respParticipants = responsiblesList.filter(Boolean).map((r) => {
    const responsibleDocument = clean(r.username || r.document, 100);
    const responsibleEmail = clean(r.email, 254).toLowerCase();
    const existing = participants.find((participant) => {
      const key = participantIdentity(participant);
      return (responsibleDocument && key.document === responsibleDocument.toLowerCase())
        || (responsibleEmail && key.email === responsibleEmail);
    });

    return {
      user_id: r.id || r.user_id || existing?.user_id || null,
      document: responsibleDocument || clean(existing?.document, 100),
      // Promover a responsable no crea otra persona ni descarta los datos que
      // el usuario ya habia revisado o editado en el formulario.
      name: clean(existing?.name || r.nombre || r.name, 240),
      email: clean(existing?.email || r.email, 254).toLowerCase(),
      organization: clean(existing?.organization || r.dependencia || r.organization, 240),
      role_title: clean(existing?.role_title || r.cargo || r.role_title, 220),
      status: existing?.status || 'invited'
    };
  });
  const seen = new Set();
  const uniqueResponsibles = [];
  for (const resp of respParticipants) {
    const key = participantIdentity(resp);
    const idStr = key.document ? `doc:${key.document}` : (key.email ? `email:${key.email}` : null);
    if (!idStr || !seen.has(idStr)) {
      if (idStr) seen.add(idStr);
      uniqueResponsibles.push(resp);
    }
  }
  return [
    ...uniqueResponsibles,
    ...participants.filter((participant) => {
      const participantKey = participantIdentity(participant);
      return !uniqueResponsibles.some((resp) => {
        const rKey = participantIdentity(resp);
        return (rKey.document && participantKey.document === rKey.document)
          || (rKey.email && participantKey.email === rKey.email);
      });
    })
  ];
};
const formatDate = (value) => {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : clean(value, 50);
};
const localDateKey = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
const publicFrontend = (req) => clean(req.body?.public_base_url || process.env.PUBLIC_FRONTEND_URL || process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`, 500).replace(/\/$/, '');

const minuteThreadSubject = (minuteCode) => `${minuteCode} · Acta de reunión`;

const minuteRootMessageId = (minuteCode) => {
  const safeCode = String(minuteCode || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  return `<minute.${safeCode}@unicesmag.edu.co>`;
};

const minuteParticipantMessageId = (minuteCode, recipientEmail) => {
  const safeCode = String(minuteCode || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  const safeEmail = String(recipientEmail || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return `<minute.${safeCode}.${safeEmail}@unicesmag.edu.co>`;
};

const resolveMinutePrimaryResponsible = async (minute, { allowCreatorFallback = true } = {}) => {
  const content = minute?.content || {};
  const data = Array.isArray(content.responsables_data) ? content.responsables_data : [];
  const primary = data.find((r) => r.is_primary) || data[0];
  if (primary?.email) {
    return {
      name: formatPersonName(primary.name || primary.nombre || 'Responsable de la reunión'),
      email: clean(primary.email, 254).toLowerCase()
    };
  }
  const doc = primary?.document || content.responsable_document;
  if (doc) {
    const user = await User.findOne({ where: { username: doc }, attributes: ['nombre', 'email'] });
    if (user?.email) {
      return {
        name: formatPersonName(user.nombre),
        email: clean(user.email, 254).toLowerCase()
      };
    }
  }
  if (!allowCreatorFallback) {
    if (!primary && content.responsable_email) {
      return { name: formatPersonName(content.responsable || 'Responsable de la reunión'), email: clean(content.responsable_email, 254).toLowerCase() };
    }
    return null;
  }
  if (minute?.created_by) {
    const creator = await User.findByPk(minute.created_by, { attributes: ['nombre', 'email'] });
    if (creator?.email) {
      return {
        name: formatPersonName(creator.nombre),
        email: clean(creator.email, 254).toLowerCase()
      };
    }
  }
  return null;
};

const resolveMinuteResponsibleEmails = async (minute) => {
  const content = minute?.content || {};
  const data = Array.isArray(content.responsables_data) ? content.responsables_data : [];
  const emails = new Set();
  for (const r of data) {
    if (r.email) emails.add(clean(r.email, 254).toLowerCase());
    else if (r.document) {
      const u = await User.findOne({ where: { username: String(r.document).trim() }, attributes: ['email'] });
      if (u?.email) emails.add(clean(u.email, 254).toLowerCase());
    }
  }
  if (content.responsable_document) {
    const u = await User.findOne({ where: { username: String(content.responsable_document).trim() }, attributes: ['email'] });
    if (u?.email) emails.add(clean(u.email, 254).toLowerCase());
  }
  if (content.responsable_email) {
    emails.add(clean(content.responsable_email, 254).toLowerCase());
  }
  if (minute?.created_by) {
    const creator = await User.findByPk(minute.created_by, { attributes: ['email'] });
    if (creator?.email) emails.add(clean(creator.email, 254).toLowerCase());
  }
  return emails;
};

const isMinuteResponsible = (user, minute) => {
  if (!user || !minute) return false;
  const userId = Number(user.id);
  const userDoc = String(user.username || user.documento || user.cedula || '').trim().toLowerCase();
  const userEmail = clean(user.email, 254).toLowerCase();
  const content = minute.content || {};
  const data = Array.isArray(content.responsables_data) ? content.responsables_data : [];
  const isResp = data.some((r) =>
    (userDoc && r.document && String(r.document).trim().toLowerCase() === userDoc) ||
    (userId && r.user_id && Number(r.user_id) === userId) ||
    (userEmail && r.email && clean(r.email, 254).toLowerCase() === userEmail)
  ) || (userDoc && content.responsable_document && String(content.responsable_document).trim().toLowerCase() === userDoc)
    || (userEmail && content.responsable_email && clean(content.responsable_email, 254).toLowerCase() === userEmail);
  return Boolean(isResp);
};

const isMinutePrimaryResponsible = (user, minute) => {
  if (!user || !minute) return false;
  const userId = Number(user.id);
  const userDoc = String(user.username || user.documento || user.cedula || '').trim().toLowerCase();
  const userEmail = clean(user.email, 254).toLowerCase();
  const content = minute.content || {};
  const data = Array.isArray(content.responsables_data) ? content.responsables_data : [];
  const primary = data.find((responsible) => responsible.is_primary) || data[0];
  if (primary) {
    return Boolean(
      (userDoc && primary.document && String(primary.document).trim().toLowerCase() === userDoc)
      || (userId && primary.user_id && Number(primary.user_id) === userId)
      || (userEmail && primary.email && clean(primary.email, 254).toLowerCase() === userEmail)
    );
  }
  return Boolean(
    (userDoc && content.responsable_document && String(content.responsable_document).trim().toLowerCase() === userDoc)
    || (userEmail && content.responsable_email && clean(content.responsable_email, 254).toLowerCase() === userEmail)
  );
};

const canManageMinuteCalendar = (user, minute) => Boolean(
  user
  && minute
  && (
    isAdmin(user)
    || (minute.created_by && Number(minute.created_by) === Number(user.id))
    || isMinuteResponsible(user, minute)
  )
);

const canAccessMinuteFullSignatures = async (user, minute) => {
  if (!user || !minute) return false;
  if (isAdmin(user)) return true;
  const userId = Number(user.id);
  if (minute.created_by && Number(minute.created_by) === userId) return true;
  return isMinuteResponsible(user, minute);
};

const buildSigningInvitationEmail = ({ participant, minute, signingUrl, responsible }) => {
  const externalPolicy = buildPrivacyPolicyEmailSection(!participant.user_id);
  const meetingDate = formatDate(minute.content?.fecha);
  const dependencia = minute.content?.dependencia || 'Universidad CESMAG';
  const rawObjetivo = Array.isArray(minute.content?.objetivo) ? minute.content.objetivo.join(' ') : (minute.content?.objetivo || '');
  const cleanObjetivo = String(rawObjetivo).replace(/<[^>]+>/g, '').trim();
  const truncatedObjetivo = cleanObjetivo.length > 250 ? `${cleanObjetivo.substring(0, 247)}...` : cleanObjetivo;
  const respNombre = responsible?.name || 'Responsable de la reunión';
  const respEmail = responsible?.email || '';
  const isRevision = Boolean(minute.content?._revision?.requires_resignature);

  const subject = `${minute.code} · Solicitud de firma de acta de reunión`;

  const introHtml = `
    <p style="margin:0 0 10px;font-size:17px;font-weight:800;color:#1e3a8a;letter-spacing:0.3px;">ACTA N° ${escapeHtml(minute.code)}</p>
    <p style="margin:0 0 12px;font-size:15px;color:#334155;">Cordial saludo de paz y bien,</p>
    <p style="margin:0 0 12px;font-size:14px;color:#334155;">Estimado(a) <strong>${escapeHtml(participant.name)}</strong>:</p>
    <p style="margin:0;font-size:14px;color:#334155;line-height:1.6;">${isRevision
      ? `Se incorporaron ajustes al acta de reunión institucional <strong>${escapeHtml(minute.code)}</strong>. Debido a estos cambios, las firmas de la versión anterior fueron invalidadas y es necesario revisar y firmar nuevamente el documento.`
      : `Se convoca a su revisión y firma el acta de reunión institucional <strong>${escapeHtml(minute.code)}</strong>.`}</p>
  `;

  const bodyHtml = `
    <div style="margin:16px 0;padding:16px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;">
      <p style="margin:0 0 10px;font-size:12px;font-weight:800;color:#475569;text-transform:uppercase;letter-spacing:0.5px;">Contexto de la reunión</p>
      <table style="width:100%;border-collapse:collapse;font-size:13.5px;color:#1e293b;">
        <tr>
          <td style="padding:4px 0;width:130px;color:#64748b;"><strong>N° Acta:</strong></td>
          <td style="padding:4px 0;font-weight:700;">${escapeHtml(minute.code)}</td>
        </tr>
        ${meetingDate ? `<tr><td style="padding:4px 0;color:#64748b;"><strong>Fecha:</strong></td><td style="padding:4px 0;">${escapeHtml(meetingDate)}</td></tr>` : ''}
        ${dependencia ? `<tr><td style="padding:4px 0;color:#64748b;"><strong>Dependencia:</strong></td><td style="padding:4px 0;">${escapeHtml(dependencia)}</td></tr>` : ''}
        ${truncatedObjetivo ? `<tr><td style="padding:4px 0;color:#64748b;vertical-align:top;"><strong>Objetivo:</strong></td><td style="padding:4px 0;">${escapeHtml(truncatedObjetivo)}</td></tr>` : ''}
        ${respNombre ? `<tr><td style="padding:4px 0;color:#64748b;"><strong>Responsable:</strong></td><td style="padding:4px 0;">${escapeHtml(respNombre)}${respEmail ? ` (${escapeHtml(respEmail)})` : ''}</td></tr>` : ''}
      </table>
    </div>

    <div style="margin:20px 0;padding:20px;border:1px solid #bfdbfe;border-radius:12px;background:#eff6ff;text-align:center;">
      <p style="margin:0 0 14px;font-size:14px;color:#1e3a8a;line-height:1.5;">Adjuntamos una copia en PDF del acta para su lectura previa. Para revisar y firmar el documento directamente en la plataforma, haga clic en el siguiente botón:</p>
      <p style="margin:0;text-align:center;">
        <a href="${escapeHtml(signingUrl)}" style="display:inline-block;padding:14px 28px;border-radius:8px;background:#1e40af;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;box-shadow:0 2px 4px rgba(0,0,0,0.1);">Revisar y firmar acta</a>
      </p>
      <p style="margin:14px 0 0;font-size:12px;color:#64748b;">Este enlace es individual e intransferible. Por seguridad, solo puede ser firmado por el destinatario registrado (<strong>${escapeHtml(participant.email)}</strong>).</p>
    </div>

    ${respEmail ? `<div style="margin:16px 0;padding:12px 16px;border-left:4px solid #3b82f6;background:#f0f9ff;font-size:13px;color:#1e40af;line-height:1.5;"><p style="margin:0;"><strong>¿Tiene dudas, observaciones o comentarios adicionales?</strong> Responda directamente a este correo electrónico para comunicarse con el/la responsable principal de la reunión: <strong>${escapeHtml(respNombre)}</strong> &lt;${escapeHtml(respEmail)}&gt;.</p></div>` : ''}

    ${externalPolicy.html}
  `;

  const html = renderInstitutionalTemplate({
    title: `Acta de Reunión · ${minute.code}`,
    introHtml,
    bodyHtml
  });

  const text = `ACTA N° ${minute.code}
Cordial saludo de paz y bien,
Estimado(a) ${participant.name}:

${isRevision
    ? `Se incorporaron ajustes al acta de reunión institucional ${minute.code}. Las firmas anteriores fueron invalidadas y se requiere revisar y firmar nuevamente el documento.`
    : `Se convoca a su revisión y firma el acta de reunión institucional ${minute.code}${meetingDate ? ` con fecha ${meetingDate}` : ''}.`}
Dependencia: ${dependencia}
${truncatedObjetivo ? `Objetivo: ${truncatedObjetivo}\n` : ''}Responsable: ${respNombre}${respEmail ? ` (${respEmail})` : ''}

Para revisar y firmar el acta, ingrese al siguiente enlace institucional:
${signingUrl}

Si tiene observaciones, comentarios o dudas, responda directamente a este correo para contactar al/a la responsable principal (${respNombre} - ${respEmail}).${externalPolicy.text}`;

  return { subject, text, html };
};

const sendParticipantInvitations = async ({ minute, baseUrl }) => {
  const expiresAt = minute.token_expires_at && minute.token_expires_at > new Date()
    ? minute.token_expires_at
    : new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);
  if (!minute.token_expires_at || minute.token_expires_at <= new Date()) {
    await minute.update({ token_expires_at: expiresAt });
  }
  const reviewBuffer = await buildSignedMinutePdfBuffer(minute, { hideSignatures: true });
  const reviewAttachment = { filename: `${minute.code}-PARA-REVISION.pdf`, content: reviewBuffer, contentType: 'application/pdf' };
  const signingParticipants = (minute.participants || []).filter((item) => participantRequiresSignature(item, minute));
  const pendingParticipants = signingParticipants.filter((item) => item.status !== 'signed');
  const summary = {
    sent: 0,
    failed: 0,
    pending: pendingParticipants.length,
    skipped_signed: signingParticipants.length - pendingParticipants.length
  };
  const rootId = minuteRootMessageId(minute.code);
  const responsible = await resolveMinutePrimaryResponsible(minute);

  for (const participant of pendingParticipants) {
    const signingKey = participant.signing_token_hash || hash(crypto.randomBytes(32));
    const invitationToken = createSigningToken({
      id: participant.id, minute_id: participant.minute_id, email: participant.email, signing_token_hash: signingKey
    }, expiresAt);
    const signingUrl = `${baseUrl}/firmar-acta-reunion/${invitationToken}`;
    const email = buildSigningInvitationEmail({ participant, minute, signingUrl, responsible });
    const recipientEmail = clean(participant.email, 254).toLowerCase();
    const participantMsgId = minuteParticipantMessageId(minute.code, recipientEmail);
    const isResend = Boolean(participant.invitation_sent_at);
    const safeCode = String(minute.code || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    const safeEmail = recipientEmail.replace(/[^a-z0-9]/g, '');

    const previousToken = {
      signing_token_hash: participant.signing_token_hash,
      signing_token_expires_at: participant.signing_token_expires_at
    };
    try {
      await participant.update({ signing_token_hash: signingKey, signing_token_expires_at: expiresAt });
      const result = await sendInstitutionalEmail({
        to: participant.email,
        ...email,
        replyTo: responsible?.email || undefined,
        subject: isResend ? `Re: ${email.subject}` : email.subject,
        messageId: isResend ? `<minute.${safeCode}.${safeEmail}.resend.${Date.now()}@unicesmag.edu.co>` : participantMsgId,
        inReplyTo: isResend ? participantMsgId : undefined,
        references: isResend ? `${rootId} ${participantMsgId}` : rootId,
        attachments: [reviewAttachment],
        allowExternalRecipients: true
      });
      if (!result.success) throw new Error(result.error || 'El servicio de correo rechazó la invitación.');
      await participant.update({ invitation_sent_at: new Date() });
      summary.sent += 1;
    } catch (error) {
      await participant.update(previousToken).catch(() => {});
      console.error('[digital-meeting-minute] invitation', participant.id, error.message);
      summary.failed += 1;
    }
  }
  return summary;
};

const resolveSigningAccess = async (token) => {
  if (!token) return null;
  const rawToken = String(token).trim();
  let decodedToken = rawToken;
  try {
    decodedToken = decodeURIComponent(rawToken).trim();
  } catch (_) {}

  const tokensToTry = Array.from(new Set([rawToken, decodedToken].filter(Boolean)));
  const now = new Date();

  for (const t of tokensToTry) {
    const personalId = signingTokenParticipantId(t);
    if (personalId) {
      const participant = await DigitalMeetingParticipant.findByPk(personalId);
      if (!verifySigningToken(participant, t)) continue;
      const personalMinute = await DigitalMeetingMinute.findOne({
        where: { id: participant.minute_id, deleted_at: null, status: { [Op.in]: ['signing', 'signed', 'distributed'] } },
        include: [
          { model: DigitalMeetingParticipant, as: 'participants' },
          { model: Documento, as: 'documento', required: false }
        ]
      });
      if (personalMinute) return { minute: personalMinute, invitedParticipant: participant, invitationVerified: true };
      continue;
    }
    const tokenHash = hash(t);
    const minute = await DigitalMeetingMinute.findOne({
      where: {
        public_token_hash: tokenHash,
        status: { [Op.in]: ['signing', 'signed', 'distributed'] },
        [Op.or]: [
          { token_expires_at: null },
          { token_expires_at: { [Op.gt]: now } }
        ]
      },
      include: [
        { model: DigitalMeetingParticipant, as: 'participants' },
        { model: Documento, as: 'documento', required: false }
      ]
    });
    if (minute) return { minute, invitedParticipant: null, invitationVerified: false };
    const invitedParticipant = await DigitalMeetingParticipant.findOne({
      where: {
        signing_token_hash: tokenHash,
        [Op.or]: [
          { signing_token_expires_at: null },
          { signing_token_expires_at: { [Op.gt]: now } }
        ]
      }
    });
    if (invitedParticipant) {
      const invitedMinute = await DigitalMeetingMinute.findOne({
        where: { id: invitedParticipant.minute_id, deleted_at: null, status: { [Op.in]: ['signing', 'signed', 'distributed'] } },
        include: [
          { model: DigitalMeetingParticipant, as: 'participants' },
          { model: Documento, as: 'documento', required: false }
        ]
      });
      if (invitedMinute) return { minute: invitedMinute, invitedParticipant, invitationVerified: true };
    }
  }

  // Fallback de compatibilidad: buscar en historial de tokens o coincidencia directa en content
  for (const t of tokensToTry) {
    const tokenHash = hash(t);
    const activeMinutes = await DigitalMeetingMinute.findAll({
      where: {
        deleted_at: null,
        status: { [Op.in]: ['signing', 'signed', 'distributed'] },
        [Op.or]: [
          { token_expires_at: null },
          { token_expires_at: { [Op.gt]: now } }
        ]
      },
      include: [
        { model: DigitalMeetingParticipant, as: 'participants' },
        { model: Documento, as: 'documento', required: false }
      ]
    });
    for (const m of activeMinutes) {
      const history = Array.isArray(m.content?._token_history) ? m.content._token_history : [];
      if (m.content?._public_token === t || history.includes(tokenHash)) {
        return { minute: m, invitedParticipant: null, invitationVerified: false };
      }
    }
  }

  return null;
};

const parseDataUrl = (value) => {
  const match = String(value || '').match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw Object.assign(new Error('La firma enviada no tiene un formato válido.'), { statusCode: 422 });
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > 2 * 1024 * 1024) throw Object.assign(new Error('La firma supera el tamaño permitido.'), { statusCode: 422 });
  return { extension: match[1] === 'jpeg' ? 'jpg' : 'png', buffer };
};

const fail = (res, error) => res.status(error.statusCode || 500).json({
  success: false,
  message: error.message || 'Error interno',
  ...(error.data ? { data: error.data } : {})
});
const wrap = (fn) => async (req, res) => { try { await fn(req, res); } catch (error) { console.error('[digital-meeting-minute]', error); fail(res, error); } };

const participantInclude = { model: DigitalMeetingParticipant, as: 'participants', separate: true, order: [['created_at', 'ASC']], attributes: ['id', 'minute_id', 'user_id', 'document', 'name', 'email', 'organization', 'role_title', 'status', 'created_at'] };
const includeRelations = [
  participantInclude,
  { model: DigitalMeetingSignature, as: 'signatures', separate: true, order: [['signed_at', 'ASC']] },
  { model: Documento, as: 'documento', required: false }
];

const resolveMinuteHeader = (minute) => {
  const formatMeta = getMeetingMinuteFormatMeta(minute);
  return {
    ...(minute?.content?.header || {}),
    codigo: minute?.documento?.codigo || minute?.content?.header?.codigo || formatMeta.code,
    version: minute?.documento?.version || minute?.content?.header?.version || formatMeta.version || '1',
    fecha: formatDate(minute?.documento?.fecha_creacion || minute?.content?.header?.fecha || formatMeta.dateLabel)
  };
};

const findParticipantCouncilMeta = (participant = {}, metaList = []) => {
  if (!Array.isArray(metaList) || !metaList.length) return {};
  const pDoc = clean(participant.document, 100).toLowerCase();
  const pEmail = clean(participant.email, 254).toLowerCase();
  const pName = clean(participant.name, 240).toLowerCase();
  return metaList.find((item) => {
    const mDoc = clean(item?.document, 100).toLowerCase();
    const mEmail = clean(item?.email, 254).toLowerCase();
    const mName = clean(item?.name, 240).toLowerCase();
    return (pDoc && mDoc && pDoc === mDoc)
      || (pEmail && mEmail && pEmail === mEmail)
      || (!pDoc && !pEmail && pName && mName && pName === mName);
  }) || {};
};

const participantMatchesCouncilMember = (participant = {}, member = {}) => {
  const participantDocument = clean(participant.document, 100).toLowerCase();
  const participantEmail = clean(participant.email, 254).toLowerCase();
  const participantName = clean(participant.name, 240).toLowerCase();
  const memberDocument = clean(member.document, 100).toLowerCase();
  const memberEmail = clean(member.email, 254).toLowerCase();
  const memberName = clean(member.name || member.nombre, 240).toLowerCase();
  return (participantDocument && memberDocument && participantDocument === memberDocument)
    || (participantEmail && memberEmail && participantEmail === memberEmail)
    || (!participantDocument && !participantEmail && participantName && memberName && participantName === memberName);
};

const participantIsCouncilAbsent = (participant = {}, minute = {}) => (
  Array.isArray(minute.content?.ausentes_data)
  && minute.content.ausentes_data.some((member) => participantMatchesCouncilMember(participant, member))
);

const participantRequiresSignature = (participant = {}, minute = {}) => {
  if (resolveMeetingMinuteFormatCode(minute) !== 'COM-GD-FR-012') return true;
  if (participantIsCouncilAbsent(participant, minute)) return false;
  const meta = findParticipantCouncilMeta(participant, minute.content?.participantes_meta);
  return meta.requires_signature !== false;
};

const reconcileMinuteStatus = async (minute, transaction = null) => {
  if (!minute || minute.deleted_at || minute.status !== 'signing') return minute;
  const participants = (minute.participants && minute.participants.length > 0)
    ? minute.participants
    : await DigitalMeetingParticipant.findAll({
        where: { minute_id: minute.id },
        transaction
      });
  const selectedSigners = (participants || []).filter((item) => participantRequiresSignature(item, minute));
  if (selectedSigners.length > 0 && selectedSigners.every((item) => item.status === 'signed')) {
    const finalizedAt = minute.finalized_at || new Date();
    await minute.update({ status: 'signed', finalized_at: finalizedAt }, { transaction });
    if (typeof minute.setDataValue === 'function') {
      minute.setDataValue('status', 'signed');
      minute.setDataValue('finalized_at', finalizedAt);
    } else {
      minute.status = 'signed';
      minute.finalized_at = finalizedAt;
    }
  }
  return minute;
};

const buildSignedMinutePayload = (minute, options = {}) => {
  const formatCode = resolveMeetingMinuteFormatCode(minute);
  const isCouncil = formatCode === 'COM-GD-FR-012';
  const signatures = new Map((minute.signatures || []).map((signature) => [String(signature.participant_id), signature]));
  const participantsMeta = Array.isArray(minute.content?.participantes_meta) ? minute.content.participantes_meta : [];
  return {
    ...minute.content,
    format_code: formatCode,
    fecha: isCouncil ? (minute.content?.fecha || '') : formatDate(minute.content?.fecha),
    header: resolveMinuteHeader(minute),
    participantes: (minute.participants || [])
      .filter((participant) => !isCouncil || !participantIsCouncilAbsent(participant, minute))
      .map((participant) => {
      const signature = signatures.get(String(participant.id));
      const hasSignature = Boolean(signature?.signature_storage_key && fs.existsSync(signature.signature_storage_key));
      const signatureData = hasSignature && !options.hideSignatures
        ? `data:${/\.jpe?g$/i.test(signature.signature_storage_key) ? 'image/jpeg' : 'image/png'};base64,${fs.readFileSync(signature.signature_storage_key).toString('base64')}`
        : '';
      const isSigned = participant.status === 'signed';
      const councilMeta = isCouncil ? findParticipantCouncilMeta(participant, participantsMeta) : {};
      const councilCargo = clean(councilMeta.cargo_acta || participant.role_title || participant.organization, 220);
      return {
        nombre: formatPersonName(participant.name),
        cargo: isCouncil ? councilCargo : participantRoleLabel(participant),
        attendance_type: isCouncil ? clean(councilMeta.attendance_type || 'asistente', 40) : 'asistente',
        member_kind: isCouncil && councilMeta.member_kind === 'invitado' ? 'invitado' : 'miembro',
        requires_signature: isCouncil ? councilMeta.requires_signature !== false : true,
        status: participant.status,
        firma: isSigned ? 'ORIGINAL FIRMADO' : 'Pendiente · QR',
        firma_data_url: signatureData
      };
      })
  };
};

const buildSignedMinuteBuffer = async (minute, options = {}) => {
  const payload = buildSignedMinutePayload(minute, options);
  if (payload.format_code === 'COM-GD-FR-012') {
    return generateCouncilActaBuffer(payload);
  }
  return generateActaBuffer(payload);
};

const buildSignedMinutePdfBuffer = async (minute, options = {}) => {
  const payload = buildSignedMinutePayload(minute, options);
  if (payload.format_code === 'COM-GD-FR-012') {
    return generateCouncilMinutePdf(payload, options);
  }
  return generateMeetingMinutePdf(payload, options);
};

const loadFormatDocumentsCatalog = async () => {
  const docs = await Documento.findAll({
    where: { codigo: { [Op.in]: ['COM-ID-FR-002', 'COM-IF-FR-002', 'COM-GD-FR-012'] } },
    attributes: ['id', 'codigo', 'titulo', 'version', 'fecha_creacion', 'autor'],
    order: [['id', 'DESC']]
  });
  const catalog = {};
  for (const doc of docs) {
    const formatCode = resolveMeetingMinuteFormatCode(doc);
    if (!catalog[formatCode]) {
      catalog[formatCode] = doc.toJSON();
    }
  }
  return catalog;
};

const getConfig = wrap(async (req, res) => {
  const [formatStates, formatDocuments] = await Promise.all([
    getMeetingMinuteFormatStates(),
    loadFormatDocumentsCatalog().catch(() => ({}))
  ]);
  res.json({
    success: true,
    data: {
      enabled: formatStates['COM-ID-FR-002'],
      formats_enabled: formatStates,
      canToggle: isAdmin(req.user),
      formats: Object.values(MEETING_MINUTE_FORMATS),
      format_documents: formatDocuments
    }
  });
});

const updateConfig = wrap(async (req, res) => {
  if (!isAdmin(req.user)) throw Object.assign(new Error('Solo el administrador puede activar o desactivar este formulario.'), { statusCode: 403 });
  const formatCode = resolveMeetingMinuteFormatCode(req.body?.format_code || 'COM-ID-FR-002');
  const enabledValue = Boolean(req.body?.enabled);
  const formatStates = req.body?.format_code
    ? await setMeetingMinuteFormatState(formatCode, enabledValue, req.user.id)
    : { ...(await getMeetingMinuteFormatStates()), 'COM-ID-FR-002': await setMeetingMinuteFeatureState(enabledValue, req.user.id) };
  const meta = getMeetingMinuteFormatMeta(formatCode);
  res.json({
    success: true,
    message: `${meta.code} – ${meta.shortLabel}: formulario ${enabledValue ? 'activado' : 'desactivado'}.`,
    data: { enabled: formatStates['COM-ID-FR-002'], formats_enabled: formatStates, canToggle: true }
  });
});

const lookupParticipant = wrap(async (req, res) => {
  const document = clean(req.query.document, 100);
  if (!document) throw Object.assign(new Error('Digite la cédula del participante.'), { statusCode: 422 });
  const user = await User.findOne({ where: { username: document, estado: 'activo' }, attributes: ['id', 'username', 'nombre', 'email', 'dependencia', 'cargo'] });
  if (!user) throw Object.assign(new Error('No se encontró una persona activa con esa cédula.'), { statusCode: 404 });
  res.json({ success: true, data: { id: user.id, document: user.username, name: formatPersonName(user.nombre), email: user.email, organization: user.dependencia, role_title: user.cargo } });
});

const searchParticipants = wrap(async (req, res) => {
  const query = clean(req.query.query, 100).replace(/\s+/g, ' ');
  if (query.length < 2) {
    throw Object.assign(new Error('Digite al menos dos caracteres del nombre o la cédula.'), { statusCode: 422 });
  }

  const normalizeSearch = (value) => value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const normalizedQuery = normalizeSearch(query);
  const tokens = normalizedQuery.split(' ').filter(Boolean).slice(0, 6);
  const normalizedName = sequelize.fn(
    'translate',
    sequelize.fn('lower', sequelize.col('nombre')),
    'áéíóúüñ',
    'aeiouun'
  );
  const nameTokens = tokens.map((token) => sequelize.where(normalizedName, { [Op.like]: `%${token}%` }));
  const users = await User.findAll({
    where: {
      estado: 'activo',
      [Op.or]: [
        { username: { [Op.iLike]: `%${query}%` } },
        sequelize.where(normalizedName, { [Op.like]: `%${normalizedQuery}%` }),
        { [Op.and]: nameTokens }
      ]
    },
    attributes: ['id', 'username', 'nombre', 'email', 'dependencia', 'cargo'],
    order: [['nombre', 'ASC']],
    limit: 12
  });

  const data = users.map((user) => ({
    id: user.id,
    document: user.username,
    name: formatPersonName(user.nombre),
    email: user.email,
    organization: user.dependencia,
    role_title: user.cargo
  }));
  res.json({ success: true, data });
});

const lookupEnrolledStudent = wrap(async (req, res) => {
  const document = clean(req.query.document, 80);
  const normalizedDocument = document.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  if (!normalizedDocument) {
    throw Object.assign(new Error('Digite la cédula o identificación de la persona.'), { statusCode: 422 });
  }

  const normalizedColumnMatch = (column) => sequelize.where(
    sequelize.fn('lower', sequelize.fn('regexp_replace', sequelize.col(column), '[^a-zA-Z0-9]', '', 'g')),
    normalizedDocument
  );
  const pickSingleEmail = (...values) => {
    for (const value of values) {
      const candidates = String(value || '')
        .split(/[\s,;|/]+/)
        .map((candidate) => candidate.trim().toLowerCase())
        .filter(Boolean);
      const validEmail = candidates.find((candidate) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate));
      if (validEmail) return clean(validEmail, 254);
    }
    return '';
  };
  const institutionalUser = await User.findOne({
    where: { [Op.and]: [normalizedColumnMatch('username'), { estado: 'activo' }] },
    attributes: ['id', 'username', 'nombre', 'email', 'dependencia', 'cargo'],
    raw: true
  });

  const matriculados = await PoblacionalMatriculado.findAll({
    where: normalizedColumnMatch('numero_documento'),
    attributes: [
      'numero_documento', 'codigo_estudiante', 'primer_nombre', 'segundo_nombre',
      'primer_apellido', 'segundo_apellido', 'programa', 'facultad', 'anio', 'semestre'
    ],
    order: [['anio', 'DESC'], ['id', 'DESC']],
    limit: 50,
    raw: true
  });
  const characterization = matriculados.length > 0
    ? await PoblacionalCaracterizacion.findOne({
      where: normalizedColumnMatch('no_identificacion'),
      attributes: ['correo_electronico'],
      order: [['anio', 'DESC'], ['id', 'DESC']],
      raw: true
    })
    : null;
  const institutionalEmail = pickSingleEmail(institutionalUser?.email);
  const studentEmail = pickSingleEmail(institutionalEmail, characterization?.correo_electronico);
  const uniquePrograms = new Map();
  matriculados.forEach((matriculado) => {
    const program = clean(matriculado.programa || matriculado.facultad, 220);
    const studentCode = clean(matriculado.codigo_estudiante, 80);
    const key = (program || studentCode || 'sin-programa').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (uniquePrograms.has(key)) return;
    const name = [
      matriculado.primer_nombre,
      matriculado.segundo_nombre,
      matriculado.primer_apellido,
      matriculado.segundo_apellido
    ].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    uniquePrograms.set(key, {
      document: clean(matriculado.numero_documento, 80) || document,
      name: formatPersonName(name),
      email: studentEmail,
      organization: program,
      role_title: 'Estudiante',
      student_code: studentCode,
      program,
      academic_period: [matriculado.anio, matriculado.semestre].filter(Boolean).join('-')
    });
  });
  const studentOptions = Array.from(uniquePrograms.values());

  if (institutionalUser) {
    return res.json({
      success: true,
      found: true,
      kind: studentOptions.length > 0 ? 'dual' : 'institutional',
      also_student: studentOptions.length > 0,
      student_options: studentOptions,
      data: {
        id: institutionalUser.id,
        document: clean(institutionalUser.username, 80),
        name: formatPersonName(institutionalUser.nombre),
        email: pickSingleEmail(institutionalEmail, characterization?.correo_electronico),
        organization: clean(institutionalUser.dependencia, 240),
        role_title: clean(institutionalUser.cargo, 220)
      }
    });
  }

  if (studentOptions.length === 0) {
    return res.json({ success: true, found: false, data: null });
  }

  return res.json({
    success: true,
    found: true,
    kind: 'student',
    data: studentOptions[0],
    student_options: studentOptions
  });
});

const listMeetingLocations = wrap(async (_req, res) => {
  const users = await User.findAll({
    where: { estado: 'activo', dependencia: { [Op.ne]: null } },
    attributes: ['dependencia'],
    raw: true
  });
  const uniqueLocations = new Map();
  users.forEach((user) => {
    const location = formatDependencyOfficeLocation(user.dependencia);
    if (!location) return;
    const key = location.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (!uniqueLocations.has(key)) uniqueLocations.set(key, location);
  });
  const locations = Array.from(uniqueLocations.values())
    .sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
  res.json({ success: true, data: locations });
});

const { expirationDate, retentionCondition } = require('../services/meetingMinuteRetention');
const minuteExpirationDate = (minute) => expirationDate(minute, MINUTE_RETENTION_MS);
const minuteDaysRemaining = (minute, now = Date.now()) => Math.max(0, Math.ceil((minuteExpirationDate(minute).getTime() - now) / 86400000));
const activeRetentionWhere = (alias) => retentionCondition(sequelize, MINUTE_RETENTION_MS, true, alias);

const startArchiveNotifications = () => {
  const { createArchiveNotifier } = require('../services/meetingMinuteArchiveService');
  const run = createArchiveNotifier({
    sequelize, Minute: DigitalMeetingMinute, Op, retentionMs: MINUTE_RETENTION_MS,
    expiredWhere: () => retentionCondition(sequelize, MINUTE_RETENTION_MS, false),
    includes: [
      { model: DigitalMeetingParticipant, as: 'participants' },
      { model: DigitalMeetingSignature, as: 'signatures' },
      { model: Documento, as: 'documento', required: false }
    ],
    notify: async (minute) => {
      const responsible = await resolveMinutePrimaryResponsible(minute, { allowCreatorFallback: false });
      if (!responsible?.email) throw new Error('El responsable principal no tiene correo registrado.');
      const buffer = await buildSignedMinutePdfBuffer(minute, { hideSignatures: false });
      const text = `Cordial saludo, ${responsible.name}.\n\nEl acta ${minute.code} completó su plazo de vigencia y pasó al archivo histórico. Se adjunta el PDF con el contenido y las firmas disponibles al momento del envío, aunque existan firmas pendientes. Este envío no certifica que todas las personas hayan firmado.\n\nEl documento se remite únicamente al responsable principal para su custodia.`;
      const result = await sendInstitutionalEmail({
        to: responsible.email,
        subject: `${minute.code} · Acta archivada al cumplir ${MINUTE_RETENTION_DAYS} días`,
        text,
        html: renderInstitutionalTemplate({
          title: 'Acta archivada · Copia para el responsable',
          introHtml: `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>`, bodyHtml: ''
        }),
        attachments: [{ filename: `${minute.code}-ARCHIVO.pdf`, content: buffer, contentType: 'application/pdf' }],
        allowExternalRecipients: true
      });
      if (!result?.success || result.suppressed) throw new Error(result?.error || 'El correo no fue entregado al transporte.');
    }
  });
  const check = () => run().catch((error) => console.warn('[meeting-minute] Avisos de archivo:', error.message));
  check();
  const timer = setInterval(check, 60 * 60 * 1000);
  timer.unref?.();
  return timer;
};

const addRetentionMetadata = (minute) => {
  minute.setDataValue('retention', {
    retention_days: MINUTE_RETENTION_DAYS,
    expires_at: minuteExpirationDate(minute),
    days_remaining: minuteDaysRemaining(minute)
  });
  return minute;
};

/* Conservación histórica: desde octubre de 2026 las actas vencidas se ocultan de
 * la vista operativa, pero no se destruyen. Se conserva este bloque comentado
 * únicamente como referencia de la política anterior.
const purgeExpiredMinutes = async () => {
  const expired = await DigitalMeetingMinute.findAll({
    where: { created_at: { [Op.lte]: new Date(Date.now() - MINUTE_RETENTION_MS) } },
    include: [{ model: DigitalMeetingSignature, as: 'signatures', attributes: ['signature_storage_key'] }],
    attributes: ['id', 'code', 'created_at']
  });
  if (!expired.length) return 0;

  const ids = expired.map((minute) => minute.id);
  const signatureFiles = expired.flatMap((minute) => (
    (minute.signatures || []).map((signature) => signature.signature_storage_key).filter(Boolean)
  ));
  await sequelize.transaction(async (transaction) => {
    await DigitalMeetingSignature.destroy({ where: { minute_id: { [Op.in]: ids } }, transaction });
    await DigitalMeetingSchedule.destroy({ where: { minute_id: { [Op.in]: ids } }, transaction });
    await DigitalMeetingParticipant.destroy({ where: { minute_id: { [Op.in]: ids } }, transaction });
    await DigitalMeetingMinute.destroy({ where: { id: { [Op.in]: ids } }, transaction });
  });
  signatureFiles.forEach((file) => {
    try {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    } catch (error) {
      console.warn('[meeting-minute] No fue posible retirar una firma vencida:', error.message);
    }
  });
  console.log(`[meeting-minute] Se eliminaron definitivamente ${expired.length} acta(s) con más de ${MINUTE_RETENTION_DAYS} días.`);
  return expired.length;
};

purgeExpiredMinutes().catch((error) => console.warn('[meeting-minute] initial retention cleanup error:', error.message));
const retentionCleanupTimer = setInterval(
  () => purgeExpiredMinutes().catch((error) => console.warn('[meeting-minute] scheduled retention cleanup error:', error.message)),
  60 * 60 * 1000
);
retentionCleanupTimer.unref?.();
*/

const listMinutes = wrap(async (req, res) => {
  const userId = Number(req.user.id);
  const userDoc = String(req.user.username || req.user.documento || req.user.cedula || '').trim();
  const userEmail = clean(req.user.email, 254).toLowerCase();
  const orConditions = [{ created_by: userId }];
  if (userDoc) orConditions.push(sequelize.literal(`content::text ILIKE '%${userDoc.replace(/'/g, "''")}%'`));
  if (userEmail) orConditions.push(sequelize.literal(`content::text ILIKE '%${userEmail.replace(/'/g, "''")}%'`));
  const where = {
    deleted_at: null,
    [Op.and]: activeRetentionWhere(),
    [Op.or]: orConditions
  };

  const rows = await DigitalMeetingMinute.findAll({
    where,
    include: [
      participantInclude,
      { model: Documento, as: 'documento', required: false },
      { model: User, as: 'creator', attributes: ['id', 'nombre', 'username', 'email'] }
    ],
    order: [['created_at', 'DESC']],
    limit: 200
  });

  const formatStates = await getMeetingMinuteFormatStates();
  const ownedRows = rows.filter((row) => (
    formatStates[resolveMeetingMinuteFormatCode(row)]
    && (Number(row.created_by) === userId || isMinuteResponsible(req.user, row))
  ));
  await Promise.all(ownedRows.map((row) => reconcileMinuteStatus(row)));
  res.json({ success: true, data: ownedRows.map(addRetentionMetadata) });
});

const listMyMinutes = wrap(async (req, res) => {
  const userId = Number(req.user.id);
  const userDoc = String(req.user.username || req.user.documento || req.user.cedula || '').trim();
  const userEmail = clean(req.user.email, 254).toLowerCase();
  const orConditions = [{ created_by: userId }];
  if (userDoc) orConditions.push(sequelize.literal(`content::text ILIKE '%${userDoc.replace(/'/g, "''")}%'`));
  if (userEmail) orConditions.push(sequelize.literal(`content::text ILIKE '%${userEmail.replace(/'/g, "''")}%'`));

  const rows = await DigitalMeetingMinute.findAll({
    where: {
      [Op.and]: [
        { [Op.or]: orConditions },
        { [Op.and]: activeRetentionWhere() },
        { deleted_at: null }
      ]
    },
    include: [
      participantInclude,
      { model: Documento, as: 'documento', required: false },
      { model: User, as: 'creator', attributes: ['id', 'nombre', 'username', 'email'] }
    ],
    order: [['updated_at', 'DESC']],
    limit: 300
  });

  const formatStates = await getMeetingMinuteFormatStates();
  const ownedRows = rows.filter((row) => (
    formatStates[resolveMeetingMinuteFormatCode(row)]
    && (Number(row.created_by) === userId || isMinuteResponsible(req.user, row))
  ));
  await Promise.all(ownedRows.map((row) => reconcileMinuteStatus(row)));
  res.json({
    success: true,
    data: ownedRows.map(addRetentionMetadata),
    meta: { retention_days: MINUTE_RETENTION_DAYS }
  });
});

/* Implementación anterior limitada a los 30 días operativos.
const getStatisticsLegacy = wrap(async (_req, res) => {
  const rows = await DigitalMeetingMinute.findAll({
    where: { [Op.and]: activeRetentionWhere() },
    include: [
      participantInclude,
      { model: User, as: 'creator', attributes: ['id', 'nombre'] }
    ],
    order: [['created_at', 'DESC']]
  });

  const activeRows = rows.filter((row) => !row.deleted_at);
  const byStatus = { draft: 0, signing: 0, signed: 0, distributed: 0 };
  activeRows.forEach((row) => {
    if (Object.prototype.hasOwnProperty.call(byStatus, row.status)) byStatus[row.status] += 1;
  });

  const participants = activeRows.flatMap((row) => row.participants || []);
  const signedParticipants = participants.filter((participant) => participant.status === 'signed').length;
  const trendMap = new Map();
  for (let offset = MINUTE_RETENTION_DAYS - 1; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - offset);
    const key = localDateKey(date);
    trendMap.set(key, { date: key, total: 0 });
  }
  rows.forEach((row) => {
    const key = localDateKey(row.created_at);
    if (trendMap.has(key)) trendMap.get(key).total += 1;
  });

  const dependencyMap = new Map();
  activeRows.forEach((row) => {
    const dependency = clean(row.content?.dependencia, 220) || 'Sin dependencia';
    dependencyMap.set(dependency, (dependencyMap.get(dependency) || 0) + 1);
  });
  const byDependency = Array.from(dependencyMap.entries())
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);

  res.json({
    success: true,
    data: {
      retention_days: MINUTE_RETENTION_DAYS,
      summary: {
        total: rows.length,
        active: activeRows.length,
        deleted: rows.length - activeRows.length,
        draft: byStatus.draft,
        signing: byStatus.signing,
        signed: byStatus.signed,
        distributed: byStatus.distributed,
        completed: byStatus.signed + byStatus.distributed,
        participants: participants.length,
        signed_participants: signedParticipants,
        pending_participants: participants.length - signedParticipants,
        signature_progress: participants.length ? Math.round((signedParticipants / participants.length) * 100) : 0
      },
      by_status: [
        { status: 'draft', label: 'Borrador', total: byStatus.draft },
        { status: 'signing', label: 'En firmas', total: byStatus.signing },
        { status: 'signed', label: 'Firmadas', total: byStatus.signed },
        { status: 'distributed', label: 'Enviadas', total: byStatus.distributed },
        { status: 'deleted', label: 'Eliminadas', total: rows.length - activeRows.length }
      ],
      trend: Array.from(trendMap.values()),
      by_dependency: byDependency,
      recent: rows.slice(0, 12).map((row) => ({
        id: row.id,
        code: row.code,
        title: clean(row.content?.titulo, 120) || 'Acta sin título',
        meeting_date: clean(row.content?.fecha, 50),
        created_at: row.created_at,
        status: row.deleted_at ? 'deleted' : row.status,
        creator: formatPersonName(row.creator?.nombre || ''),
        participants: (row.participants || []).length,
        signed_participants: (row.participants || []).filter((participant) => participant.status === 'signed').length
      }))
    }
  });
});

*/
const normalizePersonMatchKey = (value = '') => clean(value, 240)
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/\s+/g, ' ')
  .toLowerCase();

const stripResponsibleDecoration = (value = '') => String(value || '')
  .split(/\r?\n/)[0]
  .replace(/^[\s•*-]+/, '')
  .replace(/\s*\([^)]*\)\s*$/, '')
  .trim();

const resolveArchiveResponsibleInfo = (row = {}) => {
  const content = row.content || {};
  const creatorName = formatPersonName(clean(row.creator?.nombre, 240));
  const creatorDocument = clean(row.creator?.username, 100);
  const creatorKey = normalizePersonMatchKey(creatorName);

  const rawResponsables = Array.isArray(content.responsables_data) ? content.responsables_data : [];
  let responsables = rawResponsables
    .filter((item) => item && (item.name || item.nombre || item.document || item.username))
    .map((item, index) => {
      const name = formatPersonName(clean(item.name || item.nombre, 240));
      let document = clean(item.document || item.username, 100);
      if (!document && creatorDocument && name && normalizePersonMatchKey(name) === creatorKey) {
        document = creatorDocument;
      }
      return {
        name,
        document,
        role_title: clean(item.role_title || item.cargo, 220),
        organization: clean(item.organization || item.dependencia, 220),
        is_primary: index === 0 ? Boolean(item.is_primary !== false) : Boolean(item.is_primary)
      };
    });

  if (!responsables.length && (content.responsable_document || content.responsables)) {
    const fallbackName = formatPersonName(stripResponsibleDecoration(content.responsables));
    let fallbackDocument = clean(content.responsable_document, 100);
    if (!fallbackDocument && creatorDocument && fallbackName && normalizePersonMatchKey(fallbackName) === creatorKey) {
      fallbackDocument = creatorDocument;
    }
    if (fallbackName || fallbackDocument) {
      responsables = [{
        name: fallbackName || creatorName,
        document: fallbackDocument,
        role_title: clean(content.responsable_role, 220),
        organization: clean(content.dependencia, 220),
        is_primary: true
      }];
    }
  } else {
    responsables = responsables.map((item) => {
      if (!item.document && creatorDocument && item.name && normalizePersonMatchKey(item.name) === creatorKey) {
        return { ...item, document: creatorDocument };
      }
      return item;
    });
  }

  if (!responsables.length && (creatorName || creatorDocument)) {
    responsables = [{
      name: creatorName,
      document: creatorDocument,
      role_title: '',
      organization: clean(row.creator?.dependencia, 220),
      is_primary: true
    }];
  }

  const primary = responsables.find((item) => item.is_primary) || responsables[0] || null;
  const responsibleName = primary?.name || creatorName || '';
  const responsibleDocument = primary?.document || clean(content.responsable_document, 100) || creatorDocument || '';
  const dependency = clean(content.dependencia || primary?.organization || row.creator?.dependencia, 220) || 'Sin dependencia';

  return {
    creator: responsibleName,
    creator_name: creatorName,
    creator_document: creatorDocument,
    responsible_name: responsibleName,
    responsible_document: responsibleDocument,
    responsables,
    dependency
  };
};

const getStatistics = wrap(async (req, res) => {
  const rows = await DigitalMeetingMinute.findAll({
    include: [
      participantInclude,
      { model: User, as: 'creator', attributes: ['id', 'nombre', 'username', 'dependencia'] }
    ],
    order: [['created_at', 'DESC']]
  });
  await Promise.all(rows.map((row) => reconcileMinuteStatus(row)));

  const availableYears = [...new Set(rows
    .map((row) => Number(localDateKey(row.created_at).slice(0, 4)))
    .filter(Boolean))].sort((a, b) => b - a);
  const requestedYear = Number.parseInt(req.query.year, 10);
  const selectedYear = Number.isInteger(requestedYear) && requestedYear >= 2000 && requestedYear <= 2200
    ? requestedYear
    : null;
  const filteredRows = selectedYear
    ? rows.filter((row) => Number(localDateKey(row.created_at).slice(0, 4)) === selectedYear)
    : rows;
  const retainedRows = filteredRows.filter((row) => !row.deleted_at);
  const operationalRows = retainedRows.filter((row) => minuteExpirationDate(row).getTime() > Date.now());
  const archivedRows = filteredRows.filter((row) => row.deleted_at || minuteExpirationDate(row).getTime() <= Date.now());
  const byStatus = { draft: 0, signing: 0, signed: 0, distributed: 0 };
  retainedRows.forEach((row) => {
    if (Object.prototype.hasOwnProperty.call(byStatus, row.status)) byStatus[row.status] += 1;
  });

  const participants = retainedRows.flatMap((row) => row.participants || []);
  const signedParticipants = participants.filter((participant) => participant.status === 'signed').length;
  const trendMap = new Map();
  if (selectedYear) {
    for (let month = 1; month <= 12; month += 1) {
      const key = `${selectedYear}-${String(month).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(new Date(selectedYear, month - 1, 1));
      trendMap.set(key, { key, label, total: 0 });
    }
  } else {
    [...availableYears].reverse().forEach((year) => {
      trendMap.set(String(year), { key: String(year), label: String(year), total: 0 });
    });
  }
  filteredRows.forEach((row) => {
    const dateKey = localDateKey(row.created_at);
    const key = selectedYear ? dateKey.slice(0, 7) : dateKey.slice(0, 4);
    if (trendMap.has(key)) trendMap.get(key).total += 1;
  });

  const dependencyMap = new Map();
  retainedRows.forEach((row) => {
    const dependency = clean(row.content?.dependencia, 220) || 'Sin dependencia';
    dependencyMap.set(dependency, (dependencyMap.get(dependency) || 0) + 1);
  });
  const byDependency = Array.from(dependencyMap.entries())
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);

  const toArchiveRow = (row) => {
    const isExpired = minuteExpirationDate(row).getTime() <= Date.now();
    const responsibleInfo = resolveArchiveResponsibleInfo(row);
    const signingParticipants = (row.participants || []).filter((participant) => participantRequiresSignature(participant, row));
    const signedCount = signingParticipants.filter((participant) => participant.status === 'signed').length;
    const pendingCount = Math.max(0, signingParticipants.length - signedCount);
    return {
      id: row.id,
      code: row.code,
      title: clean(row.content?.titulo, 120) || 'Acta sin título',
      meeting_date: clean(row.content?.fecha, 50),
      created_at: row.created_at,
      status: row.status,
      lifecycle: row.deleted_at ? 'deleted' : (isExpired ? 'archived' : 'operational'),
      retention: {
        expires_at: minuteExpirationDate(row),
        reactivated_at: row.content?._reactivation?.activated_at || null
      },
      creator: responsibleInfo.creator,
      creator_name: responsibleInfo.creator_name,
      creator_document: responsibleInfo.creator_document,
      responsible_name: responsibleInfo.responsible_name,
      responsible_document: responsibleInfo.responsible_document,
      responsables: responsibleInfo.responsables,
      dependency: responsibleInfo.dependency,
      participants: signingParticipants.length,
      signed_participants: signedCount,
      pending_participants: pendingCount,
      archive_location: 'Base de datos SIAC · Plantilla COM-IF-FR-002'
    };
  };

  res.json({
    success: true,
    data: {
      retention_days: MINUTE_RETENTION_DAYS,
      available_years: availableYears,
      selected_year: selectedYear,
      permissions: resolveStatisticsActionPermissions(req.user),
      summary: {
        total: filteredRows.length,
        active: operationalRows.length,
        archived: archivedRows.length,
        deleted: filteredRows.length - retainedRows.length,
        draft: byStatus.draft,
        signing: byStatus.signing,
        signed: byStatus.signed,
        distributed: byStatus.distributed,
        completed: byStatus.signed + byStatus.distributed,
        participants: participants.length,
        signed_participants: signedParticipants,
        pending_participants: participants.length - signedParticipants,
        signature_progress: participants.length ? Math.round((signedParticipants / participants.length) * 100) : 0
      },
      by_status: [
        { status: 'draft', label: 'Borrador', total: byStatus.draft },
        { status: 'signing', label: 'En firmas', total: byStatus.signing },
        { status: 'signed', label: 'Firmadas', total: byStatus.signed },
        { status: 'distributed', label: 'Enviadas', total: byStatus.distributed },
        { status: 'deleted', label: 'Retiradas', total: filteredRows.length - retainedRows.length }
      ],
      trend: Array.from(trendMap.values()),
      by_dependency: byDependency,
      archive: filteredRows.map(toArchiveRow),
      recent: filteredRows.slice(0, 12).map(toArchiveRow)
    }
  });
});

const downloadArchivedPdf = wrap(async (req, res) => {
  if (!isGeneralAdmin(req.user)) {
    throw Object.assign(new Error('Solo el administrador general puede visualizar o descargar actas desde este módulo.'), { statusCode: 403 });
  }
  const minute = await DigitalMeetingMinute.findByPk(req.params.id, {
    include: [
      { model: DigitalMeetingParticipant, as: 'participants' },
      { model: DigitalMeetingSignature, as: 'signatures' },
      { model: Documento, as: 'documento', required: false }
    ]
  });
  if (!minute) throw Object.assign(new Error('El acta no existe en el archivo histórico.'), { statusCode: 404 });
  const buffer = await buildSignedMinutePdfBuffer(minute, { hideSignatures: false });
  const safeCode = clean(minute.code, 80).replace(/[^a-z0-9_-]/gi, '-');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${safeCode}.pdf"`);
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.send(buffer);
});

const resendArchivedPendingInvitations = wrap(async (req, res) => {
  if (!isGeneralAdmin(req.user) && !isGestionProcesosRole(req.user)) {
    throw Object.assign(new Error('Solo el administrador general o el rol Gestión por Procesos pueden enviar firmas a pendientes desde este módulo.'), { statusCode: 403 });
  }
  const minute = await DigitalMeetingMinute.findByPk(req.params.id, {
    include: [
      { model: DigitalMeetingParticipant, as: 'participants' },
      { model: DigitalMeetingSignature, as: 'signatures' },
      { model: Documento, as: 'documento', required: false }
    ]
  });
  if (!minute) throw Object.assign(new Error('El acta no existe en el archivo histórico.'), { statusCode: 404 });

  await reconcileMinuteStatus(minute);
  if (minute.deleted_at) {
    throw Object.assign(new Error('No se pueden enviar firmas a pendientes de un acta retirada.'), { statusCode: 409 });
  }
  if (minute.status !== 'signing') {
    throw Object.assign(new Error('Solo se pueden enviar firmas a pendientes en actas que se encuentren en estado «En firmas».'), { statusCode: 409 });
  }

  const signingParticipants = (minute.participants || []).filter((item) => participantRequiresSignature(item, minute));
  const pendingParticipants = signingParticipants.filter((item) => item.status !== 'signed');
  if (!pendingParticipants.length) {
    throw Object.assign(new Error('No hay participantes pendientes de firma en esta acta.'), { statusCode: 409 });
  }

  for (const participant of pendingParticipants) {
    if (!clean(participant.email, 254)) {
      const matchedUser = participant.user_id
        ? await User.findByPk(participant.user_id, { attributes: ['email'] })
        : (participant.document
          ? await User.findOne({ where: { username: clean(participant.document, 100) }, attributes: ['email'] })
          : null);
      if (matchedUser?.email) {
        await participant.update({ email: clean(matchedUser.email, 254).toLowerCase() });
      }
    }
  }

  const currentContent = { ...(minute.content || {}) };
  const token = clean(currentContent._public_token, 200) || crypto.randomBytes(32).toString('base64url');
  const updatedContent = { ...currentContent, _public_token: token };
  const expiresAt = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);

  await minute.update({
    status: 'signing',
    published_at: minute.published_at || new Date(),
    public_token_hash: minute.public_token_hash || hash(token),
    token_expires_at: expiresAt,
    content: updatedContent,
    updated_by: req.user.id
  });

  if (minuteExpirationDate(minute).getTime() <= Date.now()) {
    await minute.update({ content: { ...minute.content, _reactivation: {
      activated_at: new Date().toISOString(), activated_by: req.user.id,
      expires_at: new Date(Date.now() + 30 * 86400000).toISOString()
    } }, archive_notified_at: null });
  }

  const invitations = await sendParticipantInvitations({ minute, baseUrl: publicFrontend(req) });
  if (!invitations.sent && invitations.failed) {
    throw Object.assign(new Error('No fue posible enviar las invitaciones. Verifique el servicio de correo.'), { statusCode: 503 });
  }

  const signedNotice = invitations.skipped_signed
    ? ` ${invitations.skipped_signed} participante(s) que ya firmaron no recibieron otro correo.`
    : '';
  const message = invitations.failed
    ? `Se enviaron ${invitations.sent} invitación(es) a pendientes; ${invitations.failed} no pudieron enviarse.${signedNotice}`
    : `Se enviaron ${invitations.sent} invitación(es) únicamente a los participantes pendientes de firma.${signedNotice}`;

  res.json({ success: true, message, data: invitations });
});

const reactivateArchivedMinute = wrap(async (req, res) => {
  if (!isAdmin(req.user) && !isGeneralAdmin(req.user)) {
    throw Object.assign(new Error('Solo el administrador puede reactivar actas.'), { statusCode: 403 });
  }
  const { minute, responsible } = await sequelize.transaction(async (transaction) => {
    const row = await DigitalMeetingMinute.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!row) throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });
    if (!row.deleted_at && minuteExpirationDate(row).getTime() > Date.now()) {
      throw Object.assign(new Error('El acta ya se encuentra activa.'), { statusCode: 409 });
    }
    const responsible = await resolveMinutePrimaryResponsible(row, { allowCreatorFallback: false });
    if (!responsible) throw Object.assign(new Error('El acta no tiene responsable principal asignado.'), { statusCode: 409 });
    const now = new Date();
    await row.update({ deleted_at: null, updated_by: req.user.id, archive_notified_at: null,
      content: { ...row.content, _reactivation: {
        activated_at: now.toISOString(), activated_by: req.user.id,
        expires_at: new Date(now.getTime() + 30 * 86400000).toISOString(),
        history: [...(row.content?._reactivation?.history || []), ...(row.content?._reactivation ? [{
          activated_at: row.content._reactivation.activated_at, activated_by: row.content._reactivation.activated_by,
          expires_at: row.content._reactivation.expires_at
        }] : [])]
      } }
    }, { transaction });
    return { minute: row, responsible };
  });
  let notificationSent = false;
  try {
    const title = clean(minute.content?.titulo, 160);
    const reference = `${minute.code}${title ? ` · ${title}` : ''}`;
    const expiresAt = minuteExpirationDate(minute).toLocaleDateString('es-CO', { timeZone: 'America/Bogota' });
    const text = `Cordial saludo, ${responsible.name}.\n\nEn atención a su solicitud, el acta ${reference} se encuentra disponible nuevamente en SIAC por 30 días, hasta el ${expiresAt}.\n\nPara gestionarla, ingrese al formato de actas y seleccione «Mis actas». Allí podrá abrirla, editarla y enviarla nuevamente a firmas mediante las opciones habituales. Si edita un acta que ya fue enviada a firmas, las firmas anteriores se invalidarán y deberá solicitarse una nueva firma.\n\nCordialmente,\nAdministración SIAC`;
    const result = await sendInstitutionalEmail({
      to: responsible.email,
      subject: `${minute.code} · Acta disponible nuevamente en atención a su solicitud`,
      text,
      html: renderInstitutionalTemplate({
        title: 'Acta reactivada · Disponible por 30 días',
        introHtml: `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>`, bodyHtml: ''
      }),
      allowExternalRecipients: true
    });
    notificationSent = Boolean(result?.success && !result.suppressed);
  } catch (error) {
    console.warn('[meeting-minute] Correo de reactivación:', minute.id, error.message);
  }
  const message = notificationSent
    ? `Acta ${minute.code} reactivada por 30 días. Se envió el correo de disponibilidad al responsable.`
    : `Acta ${minute.code} reactivada por 30 días y disponible en Mis actas. No fue posible enviar el correo al responsable; verifique el servicio de correo.`;
  res.json({ success: true, message, notification_sent: notificationSent, data: addRetentionMetadata(minute) });
});

const permanentlyDeleteArchivedMinute = wrap(async (req, res) => {
  if (!isGeneralAdmin(req.user)) {
    throw Object.assign(new Error('Solo el administrador general puede eliminar registros definitivamente.'), { statusCode: 403 });
  }
  const minute = await DigitalMeetingMinute.findByPk(req.params.id, {
    include: [{ model: DigitalMeetingSignature, as: 'signatures', attributes: ['signature_storage_key'] }]
  });
  if (!minute) throw Object.assign(new Error('El acta no existe en el archivo histórico.'), { statusCode: 404 });

  const signatureFiles = (minute.signatures || [])
    .map((signature) => signature.signature_storage_key)
    .filter(Boolean);

  await sequelize.transaction(async (transaction) => {
    await DigitalMeetingSignature.destroy({ where: { minute_id: minute.id }, transaction });
    await DigitalMeetingSchedule.destroy({ where: { minute_id: minute.id }, transaction });
    await DigitalMeetingParticipant.destroy({ where: { minute_id: minute.id }, transaction });
    await DigitalMeetingMinute.destroy({ where: { id: minute.id }, transaction });
  });

  signatureFiles.forEach((file) => {
    try {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    } catch (error) {
      console.warn('[meeting-minute] No fue posible eliminar archivo de firma:', error.message);
    }
  });

  res.json({
    success: true,
    message: `Acta ${minute.code} eliminada definitivamente de la base de datos.`,
    data: { id: minute.id, code: minute.code }
  });
});

const getMinute = wrap(async (req, res) => {
  const row = await DigitalMeetingMinute.findByPk(req.params.id, { include: includeRelations });
  if (!row || row.deleted_at) {
    throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });
  }
  await reconcileMinuteStatus(row);
  const formatCode = resolveMeetingMinuteFormatCode(row);
  if (!(await isMeetingMinuteFormatEnabled(formatCode))) {
    throw Object.assign(new Error(`El formulario ${formatCode} no está habilitado por el administrador.`), { statusCode: 403 });
  }
  const authorized = await canAccessMinuteFullSignatures(req.user, row);
  if (!authorized) throw Object.assign(new Error('No tiene permiso para consultar esta acta.'), { statusCode: 403 });
  for (const signature of row.signatures || []) {
    if (signature.signature_storage_key && fs.existsSync(signature.signature_storage_key)) {
      const mime = /\.jpe?g$/i.test(signature.signature_storage_key) ? 'image/jpeg' : 'image/png';
      signature.setDataValue('signature_preview', `data:${mime};base64,${fs.readFileSync(signature.signature_storage_key).toString('base64')}`);
    }
    signature.setDataValue('signature_storage_key', null);
    signature.setDataValue('ip_address', null);
    signature.setDataValue('user_agent', null);
  }
  res.json({ success: true, data: row });
});

const deleteMinute = wrap(async (req, res) => {
  const minute = await DigitalMeetingMinute.findByPk(req.params.id);
  if (!minute || minute.deleted_at) throw Object.assign(new Error('Acta no encontrada o ya fue eliminada.'), { statusCode: 404 });

  const userId = Number(req.user.id);
  const isCreator = minute.created_by && Number(minute.created_by) === userId;
  const isPrimaryResp = isMinutePrimaryResponsible(req.user, minute);
  const isUserAdmin = isAdmin(req.user);

  if (!isCreator && !isPrimaryResp && !isUserAdmin) {
    throw Object.assign(new Error('Solo el creador o el responsable principal pueden eliminar esta acta. Los corresponsables no tienen permiso de eliminación.'), { statusCode: 403 });
  }

  await minute.update({ deleted_at: new Date(), updated_by: req.user.id });

  res.json({
    success: true,
    message: `Acta ${minute.code} retirada de la vista operativa y conservada en el archivo histórico.`,
    data: { id: minute.id }
  });
});

const restoreMinute = wrap(async (req, res) => {
  const minute = await DigitalMeetingMinute.findByPk(req.params.id);
  if (!minute) throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });
  if (!minute.deleted_at) throw Object.assign(new Error('El acta no se encuentra eliminada.'), { statusCode: 409 });
  if (minuteExpirationDate(minute).getTime() <= Date.now()) {
    throw Object.assign(new Error(`El plazo de conservación de ${MINUTE_RETENTION_DAYS} días ya finalizó.`), { statusCode: 410 });
  }
  if (!canManageMinuteCalendar(req.user, minute)) {
    throw Object.assign(new Error('No tiene permiso para restaurar esta acta.'), { statusCode: 403 });
  }
  await minute.update({ deleted_at: null, updated_by: req.user.id });
  res.json({
    success: true,
    message: `Acta ${minute.code} restaurada correctamente.`,
    data: { id: minute.id }
  });
});

const restoreAllMinutes = wrap(async (req, res) => {
  if (!isAdmin(req.user)) throw Object.assign(new Error('Solo el administrador puede restaurar todas las actas.'), { statusCode: 403 });
  const [restored] = await DigitalMeetingMinute.update(
    { deleted_at: null },
    { where: { deleted_at: { [Op.ne]: null }, [Op.and]: activeRetentionWhere('digital_meeting_minutes') } }
  );
  res.json({
    success: true,
    message: `Se restauraron exitosamente ${restored} acta(s).`,
    data: { restored }
  });
});

const sanitizeCouncilMemberList = (list = []) => {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => ({
      id: clean(item?.id, 80) || undefined,
      user_id: Number.isFinite(Number(item?.user_id)) ? Number(item.user_id) : undefined,
      document: clean(item?.document, 100),
      nombre: formatPersonName(clean(item?.nombre || item?.name, 240)),
      cargo: clean(item?.cargo || item?.role_title, 220),
      organization: clean(item?.organization || item?.dependencia, 240),
      email: clean(item?.email, 254).toLowerCase(),
      member_kind: item?.member_kind === 'invitado' || item?.attendance_type === 'invitado' ? 'invitado' : 'miembro',
      requires_signature: item?.requires_signature === true,
      attendance_invitation_id: clean(item?.attendance_invitation_id, 80) || undefined,
      attendance_invitation_sent_at: clean(item?.attendance_invitation_sent_at, 80) || undefined
    }))
    .filter((item) => item.nombre || item.cargo || item.document);
};

const mergeCouncilAttendanceInvitationState = (requested = [], existing = []) => {
  if (!Array.isArray(requested)) return [];
  const safeExisting = Array.isArray(existing) ? existing : [];
  return requested.map((item) => {
    const document = clean(item?.document, 100).toLowerCase();
    const email = clean(item?.email, 254).toLowerCase();
    const name = clean(item?.name || item?.nombre, 240).toLowerCase();
    const previous = safeExisting.find((candidate) => (
      (document && clean(candidate?.document, 100).toLowerCase() === document)
      || (email && clean(candidate?.email, 254).toLowerCase() === email)
      || (!document && !email && name && clean(candidate?.name || candidate?.nombre, 240).toLowerCase() === name)
    ));
    return previous ? {
      ...item,
      attendance_invitation_id: item?.attendance_invitation_id || previous.attendance_invitation_id,
      attendance_invitation_sent_at: item?.attendance_invitation_sent_at || previous.attendance_invitation_sent_at
    } : item;
  });
};

const sanitizeParticipantsCouncilMeta = (metaList = [], participantsList = []) => {
  const source = Array.isArray(metaList) && metaList.length ? metaList : participantsList;
  if (!Array.isArray(source)) return [];
  return source
    .map((item) => ({
      document: clean(item?.document, 100).toLowerCase(),
      email: clean(item?.email, 254).toLowerCase(),
      name: formatPersonName(clean(item?.name || item?.nombre, 240)),
      attendance_type: ['asistente', 'invitado'].includes(String(item?.attendance_type || '').toLowerCase().trim())
        ? String(item.attendance_type).toLowerCase().trim()
        : 'asistente',
      cargo_acta: clean(item?.cargo_acta || item?.role_title || item?.cargo, 220),
      member_kind: item?.member_kind === 'invitado' || item?.attendance_type === 'invitado' ? 'invitado' : 'miembro',
      requires_signature: item?.requires_signature !== false
    }))
    .filter((item) => item.document || item.email || item.name);
};

const normalizeContent = (body, document, existingContent = {}) => {
  const formatCode = resolveMeetingMinuteFormatCode(document || body?.format_code || existingContent?.format_code);
  const isCouncil = formatCode === 'COM-GD-FR-012';
  const baseHeader = {
    codigo: document.codigo || formatCode || 'COM-ID-FR-002',
    version: document.version || '1',
    fecha: formatDate(document.fecha_creacion)
  };

  if (!isCouncil) {
    return {
      format_code: 'COM-ID-FR-002',
      header: baseHeader,
      titulo: clean(body.titulo, 120),
      responsables: clean(body.responsables, 1500),
      responsable_document: clean(body.responsable_document, 100),
      responsable_role: clean(body.responsable_role, 220),
      responsables_data: Array.isArray(body.responsables_data) ? body.responsables_data : null,
      dependencia: clean(body.dependencia, 500),
      lugar: clean(body.lugar, 500),
      fecha: clean(body.fecha, 50),
      horario: clean(body.horario, 100),
      objetivo: [sanitizeRichText(body.objetivo)],
      desarrollo: [sanitizeRichText(body.desarrollo)],
      conclusiones: [sanitizeRichText(body.conclusiones)],
      _public_token: body._public_token || existingContent?._public_token || null,
      _token_history: Array.isArray(existingContent?._token_history) ? existingContent._token_history : [],
      _revision: existingContent?._revision || null
    };
  }

  const nombreConsejo = clean(
    body.nombre_consejo !== undefined ? body.nombre_consejo : (body.dependencia || existingContent?.nombre_consejo),
    500
  );
  const numeroActa = clean(
    body.numero_acta !== undefined ? body.numero_acta : existingContent?.numero_acta,
    60
  );
  const ciudad = clean(
    body.ciudad !== undefined ? body.ciudad : (existingContent?.ciudad || 'San Juan de Pasto'),
    160
  ) || 'San Juan de Pasto';
  const fechaTexto = clean(
    body.fecha_texto !== undefined ? body.fecha_texto : existingContent?.fecha_texto,
    200
  );
  const ordenDelDiaHtml = sanitizeRichText(
    body.orden_del_dia !== undefined ? body.orden_del_dia : body.objetivo
  );
  const desarrolloHtml = sanitizeRichText(body.desarrollo);
  const compromisosHtml = sanitizeRichText(
    body.compromisos !== undefined ? body.compromisos : body.conclusiones
  );
  const anexo = clean(
    body.anexo !== undefined ? body.anexo : existingContent?.anexo,
    500
  );
  const computedTitle = clean(body.titulo, 160)
    || [nombreConsejo, numeroActa ? `Acta ${numeroActa}` : ''].filter(Boolean).join(' · ').slice(0, 160);
  const councilInvitations = sanitizeCouncilMemberList(mergeCouncilAttendanceInvitationState(
    body.invitados_sin_firma_data !== undefined
      ? body.invitados_sin_firma_data
      : existingContent?.invitados_sin_firma_data,
    [...(existingContent?.invitados_sin_firma_data || []), ...(existingContent?.ausentes_data || [])]
  )).filter((item) => item.member_kind === 'invitado');

  return {
    format_code: 'COM-GD-FR-012',
    header: baseHeader,
    titulo: computedTitle,
    nombre_consejo: nombreConsejo,
    numero_acta: numeroActa,
    quorum_minimo: clean(
      body.quorum_minimo !== undefined ? body.quorum_minimo : existingContent?.quorum_minimo,
      4
    ),
    ciudad,
    fecha_texto: fechaTexto,
    responsables: clean(body.responsables, 1500),
    responsable_document: clean(body.responsable_document, 100),
    responsable_role: clean(body.responsable_role, 220),
    responsables_data: Array.isArray(body.responsables_data) ? body.responsables_data : null,
    dependencia: nombreConsejo || clean(body.dependencia, 500),
    lugar: clean(body.lugar, 500),
    fecha: clean(body.fecha, 50),
    horario: clean(body.horario, 100),
    orden_del_dia: [ordenDelDiaHtml],
    objetivo: [ordenDelDiaHtml],
    desarrollo: [desarrolloHtml],
    compromisos: [compromisosHtml],
    conclusiones: [compromisosHtml],
    anexo,
    participantes_meta: sanitizeParticipantsCouncilMeta(
      body.participantes_meta,
      Array.isArray(body.participants) ? body.participants : existingContent?.participantes_meta
    ),
    invitados_sin_firma_data: councilInvitations,
    ausentes_data: body.ausentes_data !== undefined
      ? sanitizeCouncilMemberList(mergeCouncilAttendanceInvitationState(
        body.ausentes_data,
        [...(existingContent?.invitados_sin_firma_data || []), ...(existingContent?.ausentes_data || [])]
      ))
      : sanitizeCouncilMemberList(existingContent?.ausentes_data),
    _attendance_confirmations: Array.isArray(existingContent?._attendance_confirmations)
      ? existingContent._attendance_confirmations
      : [],
    _public_token: body._public_token || existingContent?._public_token || null,
    _token_history: Array.isArray(existingContent?._token_history) ? existingContent._token_history : [],
    _revision: existingContent?._revision || null
  };
};

const resolveCouncilMinuteYear = (value, fallbackValue = null) => {
  const directMatch = String(value || '').trim().match(/^(\d{4})/);
  if (directMatch) {
    const directYear = Number.parseInt(directMatch[1], 10);
    if (directYear >= 1900 && directYear <= 9999) return directYear;
  }

  const parsed = value ? new Date(value) : null;
  if (parsed && !Number.isNaN(parsed.getTime())) return parsed.getFullYear();

  const fallback = fallbackValue ? new Date(fallbackValue) : new Date();
  return Number.isNaN(fallback.getTime()) ? new Date().getFullYear() : fallback.getFullYear();
};

const calculateNextCouncilMinuteNumber = (minutes = [], year = new Date().getFullYear()) => {
  const highestNumber = minutes.reduce((highest, minute) => {
    const content = minute?.content || {};
    if (resolveMeetingMinuteFormatCode(minute) !== 'COM-GD-FR-012') return highest;
    const minuteYear = resolveCouncilMinuteYear(content.fecha, minute?.created_at);
    if (minuteYear !== Number(year)) return highest;
    const numberMatch = String(content.numero_acta || '').trim().match(/^\d+/);
    const currentNumber = numberMatch ? Number.parseInt(numberMatch[0], 10) : 0;
    return Number.isFinite(currentNumber) ? Math.max(highest, currentNumber) : highest;
  }, 0);

  return String(highestNumber + 1).padStart(2, '0');
};

const findNextCouncilMinuteNumber = async (year, { transaction = null, lock = false } = {}) => {
  const normalizedYear = resolveCouncilMinuteYear(`${year}-01-01`);
  if (lock && transaction) {
    // El bloqueo transaccional por formato y ano evita que dos usuarios reciban
    // el mismo consecutivo cuando guardan actas al mismo tiempo.
    await sequelize.query('SELECT pg_advisory_xact_lock(hashtext(:lock_key))', {
      replacements: { lock_key: `meeting-minute:COM-GD-FR-012:${normalizedYear}` },
      transaction
    });
  }
  const minutes = await DigitalMeetingMinute.findAll({
    attributes: ['content', 'created_at'],
    transaction
  });
  return calculateNextCouncilMinuteNumber(minutes, normalizedYear);
};

const getNextCouncilMinuteNumber = wrap(async (req, res) => {
  const year = resolveCouncilMinuteYear(req.query.year);
  const numeroActa = await findNextCouncilMinuteNumber(year);
  res.json({
    success: true,
    data: {
      format_code: 'COM-GD-FR-012',
      year,
      numero_acta: numeroActa
    }
  });
});

const saveDraft = wrap(async (req, res) => {
  const requestedFormatCode = req.body.format_code
    ? resolveMeetingMinuteFormatCode(req.body.format_code)
    : null;
  let document = req.body.documento_id ? await Documento.findByPk(req.body.documento_id) : null;
  const documentFormatCode = document && isMeetingMinuteDocument(document)
    ? resolveMeetingMinuteFormatCode(document)
    : null;
  // `format_code` representa la selección visible del usuario y es la fuente
  // autoritativa. Un documento_id atrasado nunca debe cambiar el tipo de acta.
  if (requestedFormatCode && documentFormatCode !== requestedFormatCode) {
    const formatMeta = getMeetingMinuteFormatMeta(requestedFormatCode);
    document = await Documento.findOne({
      where: { codigo: { [Op.in]: formatMeta.codes } },
      order: [['id', 'DESC']]
    });
  }
  if (!document || !isMeetingMinuteDocument(document)) {
    throw Object.assign(new Error('El formato seleccionado no corresponde a un formato de acta sistematizado válido.'), { statusCode: 422 });
  }
  const formatCode = resolveMeetingMinuteFormatCode(document);
  if (!(await isMeetingMinuteFormatEnabled(formatCode))) {
    throw Object.assign(new Error(`El formulario ${formatCode} no está habilitado por el administrador.`), { statusCode: 403 });
  }
  const isCouncil = formatCode === 'COM-GD-FR-012';
  const rawResponsablesData = Array.isArray(req.body.responsables_data) && req.body.responsables_data.length > 0
    ? req.body.responsables_data
    : null;
  const requestedPrimaryDoc = clean(req.body.responsable_document || rawResponsablesData?.find((r) => r.is_primary)?.document || rawResponsablesData?.[0]?.document, 100);
  // En las actas de Consejo/Comité nuevas, quien crea el acta es siempre el
  // responsable principal. Los demás responsables se registran como revisores.
  const primaryDoc = clean(isCouncil && !req.body.id
    ? (req.user.username || req.user.documento || req.user.cedula)
    : requestedPrimaryDoc, 100);
  const responsibleUser = primaryDoc
    ? await User.findOne({ where: { username: primaryDoc, estado: 'activo' }, attributes: ['id', 'username', 'nombre', 'email', 'dependencia', 'cargo'] })
    : null;
  if (primaryDoc && !responsibleUser) throw Object.assign(new Error('El responsable seleccionado ya no está disponible en SIAC.'), { statusCode: 422 });

  const allResponsables = responsibleUser ? [{
    id: responsibleUser.id,
    user_id: responsibleUser.id,
    username: responsibleUser.username,
    document: responsibleUser.username,
    nombre: responsibleUser.nombre,
    name: responsibleUser.nombre,
    email: responsibleUser.email,
    dependencia: responsibleUser.dependencia,
    organization: responsibleUser.dependencia,
    cargo: responsibleUser.cargo,
    role_title: responsibleUser.cargo,
    is_primary: true
  }] : [];

  if (responsibleUser && rawResponsablesData && rawResponsablesData.length > 1) {
    for (const coResp of rawResponsablesData) {
      const coDoc = clean(coResp.document, 100);
      if (coDoc && coDoc !== responsibleUser.username && !allResponsables.some((r) => r.document === coDoc)) {
        const u = await User.findOne({ where: { username: coDoc, estado: 'activo' }, attributes: ['id', 'username', 'nombre', 'email', 'dependencia', 'cargo'] });
        if (u) {
          allResponsables.push({
            id: u.id,
            user_id: u.id,
            username: u.username,
            document: u.username,
            nombre: u.nombre,
            name: u.nombre,
            email: u.email,
            dependencia: u.dependencia,
            organization: u.dependencia,
            cargo: u.cargo,
            role_title: u.cargo,
            is_primary: false
          });
        } else {
          allResponsables.push({
            id: coResp.user_id || null,
            user_id: coResp.user_id || null,
            username: coDoc,
            document: coDoc,
            nombre: clean(coResp.name || coResp.nombre, 240),
            name: clean(coResp.name || coResp.nombre, 240),
            email: clean(coResp.email, 254),
            dependencia: clean(coResp.organization || coResp.dependencia, 240),
            organization: clean(coResp.organization || coResp.dependencia, 240),
            cargo: clean(coResp.role_title || coResp.cargo, 220),
            role_title: clean(coResp.role_title || coResp.cargo, 220),
            is_primary: false
          });
        }
      }
    }
  }

  // En COM-GD-FR-012 la responsabilidad editorial y la asistencia son conceptos
  // independientes. Un responsable solo aparece como asistente si fue convocado
  // expresamente en la lista inicial.
  const submittedParticipants = Array.isArray(req.body.participants) ? req.body.participants : [];
  const requestedParticipants = isCouncil
    ? (() => {
        const roster = [...submittedParticipants];
        const rosterKeys = new Set(roster.map((item) => (
          participantMembershipKey(item)
          || `name:${clean(item.name || item.nombre, 240).toLowerCase()}`
        )));
        (Array.isArray(req.body.invitados_sin_firma_data) ? req.body.invitados_sin_firma_data : [])
          .filter((item) => item.member_kind !== 'invitado')
          .forEach((item) => {
            const key = participantMembershipKey(item) || `name:${clean(item.name || item.nombre, 240).toLowerCase()}`;
            if (!rosterKeys.has(key)) {
              roster.push({
                ...item,
                name: clean(item.name || item.nombre, 240),
                member_kind: 'miembro',
                attendance_type: 'asistente',
                requires_signature: item.requires_signature === true,
                role_title: clean(item.role_title || item.cargo, 220),
                cargo_acta: clean(item.cargo_acta || item.role_title || item.cargo, 220),
                status: item.status || 'invited'
              });
              rosterKeys.add(key);
            }
          });
        return roster;
      })()
    : placeResponsibleFirst(submittedParticipants, allResponsables);
  const participants = await Promise.all(requestedParticipants.map(async (participant) => {
    const participantDocument = clean(participant.document, 100);
    const normalizedDocument = participantDocument.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    if (!normalizedDocument) return participant;

    const institutionalUser = await User.findOne({
      where: {
        [Op.and]: [
          sequelize.where(
            sequelize.fn('lower', sequelize.fn('regexp_replace', sequelize.col('username'), '[^a-zA-Z0-9]', '', 'g')),
            normalizedDocument
          ),
          { estado: 'activo' }
        ]
      },
      attributes: ['id', 'username', 'nombre', 'email', 'dependencia', 'cargo'],
      raw: true
    });
    if (!institutionalUser) return participant;

    return {
      ...participant,
      user_id: institutionalUser.id,
      document: institutionalUser.username,
      name: formatPersonName(clean(participant.name, 240) || institutionalUser.nombre),
      email: (clean(participant.email, 254) || clean(institutionalUser.email, 254)).toLowerCase(),
      organization: clean(participant.organization, 240) || clean(institutionalUser.dependencia, 240),
      role_title: clean(participant.role_title, 220) || clean(institutionalUser.cargo, 220),
      external: false
    };
  }));
  const hasDraftData = Boolean(
    primaryDoc ||
    clean(req.body.titulo, 120) ||
    clean(req.body.nombre_consejo, 500) ||
    clean(req.body.numero_acta, 60) ||
    clean(req.body.dependencia, 500) ||
    clean(req.body.lugar, 500) ||
    clean(req.body.fecha, 50) ||
    clean(req.body.horario, 100) ||
    richPlainText(req.body.objetivo) ||
    richPlainText(req.body.orden_del_dia) ||
    richPlainText(req.body.desarrollo) ||
    richPlainText(req.body.conclusiones) ||
    richPlainText(req.body.compromisos) ||
    clean(req.body.anexo, 500) ||
    (Array.isArray(req.body.ausentes_data) && req.body.ausentes_data.length > 0) ||
    (Array.isArray(req.body.invitados_sin_firma_data) && req.body.invitados_sin_firma_data.length > 0) ||
    participants.length
  );
  if (!hasDraftData) throw Object.assign(new Error('Diligencie al menos un campo para guardar el borrador.'), { statusCode: 422 });
  // El borrador admite contenido parcial. Las reglas de obligatoriedad se
  // verifican de forma autoritativa al publicar el acta para firmas.
  if (participants.some((participant) => (
    !clean(participant.name, 240)
    || (!isCouncil && !clean(participant.email, 254))
  ))) throw Object.assign(new Error(isCouncil
    ? 'Todas las personas registradas deben tener nombre.'
    : 'Todos los participantes deben tener nombre y correo.'), { statusCode: 422 });
  const participantKeys = participants.map((participant) => {
    const documentKey = clean(participant.document, 100).replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    return documentKey || clean(participant.email, 254).toLowerCase();
  }).filter(Boolean);
  if (new Set(participantKeys).size !== participantKeys.length) throw Object.assign(new Error('Hay participantes repetidos en el acta.'), { statusCode: 422 });

  const minute = await sequelize.transaction(async (transaction) => {
    let row = req.body.id ? await DigitalMeetingMinute.findByPk(req.body.id, { transaction }) : null;
    let isRevisionDraft = false;
    if (row) {
      const storedFormatCode = resolveMeetingMinuteFormatCode(row);
      if (storedFormatCode !== formatCode) {
        throw Object.assign(new Error('El formato de un acta guardada no puede cambiarse. Cree una nueva acta en el formato seleccionado.'), { statusCode: 409 });
      }
      if (row.status !== 'draft') {
        throw Object.assign(new Error('Para modificar un acta enviada a firmas debe usar la opción “Editar acta”. Las firmas anteriores deberán renovarse.'), { statusCode: 409 });
      }
      isRevisionDraft = Boolean(row.content?._revision?.requires_resignature);
      const authorized = isRevisionDraft
        ? isMinuteResponsible(req.user, row)
        : await canAccessMinuteFullSignatures(req.user, row);
      if (!authorized) throw Object.assign(new Error('No tiene permiso para editar esta acta.'), { statusCode: 403 });
    }
    const normalizedRequest = { ...req.body };
    if (isCouncil) {
      const requestedYear = resolveCouncilMinuteYear(req.body.fecha);
      const storedYear = row
        ? resolveCouncilMinuteYear(row.content?.fecha, row.created_at)
        : null;
      normalizedRequest.numero_acta = row?.content?.numero_acta && storedYear === requestedYear
        ? row.content.numero_acta
        : await findNextCouncilMinuteNumber(requestedYear, { transaction, lock: true });
    }
    const content = normalizeContent({
      ...normalizedRequest,
      participants,
      responsables: isRevisionDraft
        ? row.content?.responsables
        : (clean(req.body.responsables, 1500) || (responsibleUser ? formatPersonName(responsibleUser.nombre) : '')),
      responsable_document: isRevisionDraft ? row.content?.responsable_document : (responsibleUser?.username || ''),
      responsable_role: isRevisionDraft ? row.content?.responsable_role : (responsibleUser?.cargo || ''),
      responsables_data: isRevisionDraft ? row.content?.responsables_data : allResponsables.map((r) => ({
        user_id: r.id || null,
        document: r.username || r.document,
        name: formatPersonName(r.nombre || r.name),
        email: r.email,
        organization: r.dependencia || r.organization,
        role_title: r.cargo || r.role_title,
        is_primary: Boolean(r.is_primary)
      })),
      dependencia: isCouncil
        ? (clean(req.body.nombre_consejo || req.body.dependencia, 500) || responsibleUser?.dependencia || '')
        : (clean(req.body.dependencia, 500) || responsibleUser?.dependencia || '')
    }, document, row?.content || {});
    content._reactivation = row?.content?._reactivation || null;
    if (!row) {
      const formatMeta = getMeetingMinuteFormatMeta(document);
      const prefix = formatMeta.consecutivePrefix || 'ACTA';
      const code = `${prefix}-${new Date().getFullYear()}-${Date.now().toString().slice(-9)}`;
      row = await DigitalMeetingMinute.create({ documento_id: document.id, code, content, content_hash: contentHash(content), created_by: req.user.id, updated_by: req.user.id }, { transaction });
      for (const participant of participants) {
        await DigitalMeetingParticipant.create({
          minute_id: row.id,
          user_id: participant.user_id || null,
          document: clean(participant.document, 100) || null,
          name: formatPersonName(clean(participant.name, 240)),
          email: clean(participant.email, 254).toLowerCase() || null,
          organization: clean(participant.organization, 240) || null,
          role_title: clean(participant.role_title, 220) || null
        }, { transaction });
      }
    } else if (row.status === 'draft') {
      if (isRevisionDraft) {
        const existingParticipants = await DigitalMeetingParticipant.findAll({ where: { minute_id: row.id }, transaction });
        if (!hasSameParticipantMembership(existingParticipants, participants)) {
          throw Object.assign(new Error('Después de enviar el acta a firmas no se pueden agregar, eliminar ni reemplazar responsables o participantes. Solo puede ajustar el contenido del acta.'), { statusCode: 409 });
        }
        await row.update({ content, content_hash: contentHash(content), updated_by: req.user.id }, { transaction });
        return row;
      }
      await row.update({ documento_id: document.id, content, content_hash: contentHash(content), updated_by: req.user.id }, { transaction });
      const isCollaborativeAutosave = req.body.autosave === true;
      const participantsChanged = req.body.participants_changed === true;

      if (!isCollaborativeAutosave) {
        await DigitalMeetingParticipant.destroy({ where: { minute_id: row.id }, transaction });
        for (const participant of participants) {
          await DigitalMeetingParticipant.create({
            minute_id: row.id,
            user_id: participant.user_id || null,
            document: clean(participant.document, 100) || null,
            name: formatPersonName(clean(participant.name, 240)),
            email: clean(participant.email, 254).toLowerCase() || null,
            organization: clean(participant.organization, 240) || null,
            role_title: clean(participant.role_title, 220) || null
          }, { transaction });
        }
      } else if (participantsChanged) {
        // El autoguardado colaborativo aplica cambios incrementales: nunca elimina
        // participantes de otro editor solo porque su pantalla tenia una copia anterior.
        const removalKeys = new Set(
          (Array.isArray(req.body.removed_participant_keys) ? req.body.removed_participant_keys : [])
            .map((key) => clean(key, 320).toLowerCase())
            .filter(Boolean)
        );
        let existingParticipants = await DigitalMeetingParticipant.findAll({ where: { minute_id: row.id }, transaction });
        const idsToRemove = existingParticipants
          .filter((participant) => {
            const idKey = participant.id ? `id:${String(participant.id).trim().toLowerCase()}` : '';
            const docKey = participant.document ? `doc:${String(participant.document).trim().toLowerCase()}` : '';
            const emailKey = participant.email ? `email:${String(participant.email).trim().toLowerCase()}` : '';
            return (idKey && removalKeys.has(idKey)) || (docKey && removalKeys.has(docKey)) || (emailKey && removalKeys.has(emailKey));
          })
          .map((participant) => participant.id);
        if (idsToRemove.length) {
          await DigitalMeetingParticipant.destroy({ where: { id: { [Op.in]: idsToRemove } }, transaction });
          existingParticipants = existingParticipants.filter((participant) => !idsToRemove.includes(participant.id));
        }

        for (const participant of participants) {
          const pDoc = clean(participant.document, 100).toLowerCase();
          const pEmail = clean(participant.email, 254).toLowerCase();
          const existing = existingParticipants.find((current) =>
            (pDoc && String(current.document || '').trim().toLowerCase() === pDoc) ||
            (pEmail && String(current.email || '').trim().toLowerCase() === pEmail)
          );
          const values = {
            user_id: participant.user_id || null,
            document: pDoc || null,
            name: formatPersonName(clean(participant.name, 240)),
            email: pEmail || null,
            organization: clean(participant.organization, 240) || null,
            role_title: clean(participant.role_title, 220) || null
          };
          if (existing) {
            await existing.update(values, { transaction });
          } else {
            const created = await DigitalMeetingParticipant.create({ minute_id: row.id, ...values }, { transaction });
            existingParticipants.push(created);
          }
        }
      }
    }
    return row;
  });
  const result = await DigitalMeetingMinute.findByPk(minute.id, { include: includeRelations });
  res.status(req.body.id ? 200 : 201).json({ success: true, message: minute.status === 'draft' ? 'Borrador del acta guardado.' : 'Cambios del acta guardados exitosamente.', data: result });
});

const attendanceTokenParts = (value = '') => {
  const [minuteId, secret] = String(value || '').trim().split('.', 2);
  return minuteId && secret ? { minuteId, secret, tokenHash: hash(secret) } : null;
};

const buildAttendanceInvitationEmail = ({ member, minute, confirmationUrl }) => {
  const name = formatPersonName(member.nombre || member.name || 'Participante');
  const council = clean(minute.content?.nombre_consejo || minute.content?.dependencia, 300);
  const subject = `${minute.code} · Confirmación de asistencia`;
  const bodyHtml = `
    <p style="margin:0 0 12px;font-size:15px;color:#334155;">Estimado(a) <strong>${escapeHtml(name)}</strong>:</p>
    <p style="margin:0 0 16px;font-size:14px;color:#334155;line-height:1.6;">Ha sido convocado(a) a ${council ? `<strong>${escapeHtml(council)}</strong>` : 'una reunión institucional'}. Si asistirá, pulse una sola vez el siguiente botón.</p>
    <div style="margin:18px 0;padding:20px;border:1px solid #bfdbfe;border-radius:12px;background:#eff6ff;text-align:center;">
      <a href="${escapeHtml(confirmationUrl)}" style="display:inline-block;padding:14px 36px;border-radius:8px;background:#15803d;color:#fff;text-decoration:none;font-weight:900;font-size:16px;">PRESENTE</a>
      <p style="margin:14px 0 0;font-size:12px;color:#64748b;">El enlace es personal. Al pulsarlo se registrará inmediatamente como asistente; esto no implica que deba firmar el acta.</p>
    </div>`;
  return {
    subject,
    html: renderInstitutionalTemplate({ title: 'Confirmación de asistencia', introHtml: '', bodyHtml }),
    text: `Estimado(a) ${name}:\n\nSi asistirá a ${council || 'la reunión institucional'}, confirme con un solo clic en PRESENTE:\n${confirmationUrl}\n\nAl abrir el enlace se registrará inmediatamente como asistente. Esto no implica firmar el acta.`
  };
};

const sendAttendanceInvitations = wrap(async (req, res) => {
  const minute = await DigitalMeetingMinute.findByPk(req.params.id, { include: [participantInclude] });
  if (!minute || minute.deleted_at) throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });
  if (resolveMeetingMinuteFormatCode(minute) !== 'COM-GD-FR-012') throw Object.assign(new Error('La confirmación de asistencia aplica al formato de Consejos y Comités.'), { statusCode: 422 });
  if (minute.status !== 'draft') throw Object.assign(new Error('Las confirmaciones de asistencia se envían mientras el acta está en borrador.'), { statusCode: 409 });
  if (!(await canAccessMinuteFullSignatures(req.user, minute))) throw Object.assign(new Error('No tiene permiso para enviar estas confirmaciones.'), { statusCode: 403 });

  const content = { ...(minute.content || {}) };
  const pending = Array.isArray(content.invitados_sin_firma_data)
    ? content.invitados_sin_firma_data.filter((item) => item.member_kind === 'invitado').map((item) => ({ ...item }))
    : [];
  if (!pending.length) throw Object.assign(new Error('No hay invitados para notificar.'), { statusCode: 422 });
  const confirmations = Array.isArray(content._attendance_confirmations) ? [...content._attendance_confirmations] : [];
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const responsible = await resolveMinutePrimaryResponsible(minute);
  const summary = { sent: 0, failed: 0, skipped_without_email: 0 };

  for (let index = 0; index < pending.length; index += 1) {
    const member = pending[index];
    const email = clean(member.email, 254).toLowerCase();
    if (!email) {
      summary.skipped_without_email += 1;
      continue;
    }
    const invitationId = clean(member.attendance_invitation_id, 80) || crypto.randomUUID();
    const secret = crypto.randomBytes(32).toString('base64url');
    const tokenHash = hash(secret);
    const confirmationUrl = `${publicFrontend(req)}/confirmar-asistencia-acta/${minute.id}.${secret}`;
    const emailContent = buildAttendanceInvitationEmail({ member, minute, confirmationUrl });
    try {
      const result = await sendInstitutionalEmail({
        to: email,
        ...emailContent,
        replyTo: responsible?.email || undefined,
        allowExternalRecipients: true
      });
      if (!result.success) throw new Error(result.error || 'El servicio de correo rechazó la invitación.');
      pending[index] = { ...member, attendance_invitation_id: invitationId, attendance_invitation_sent_at: new Date().toISOString() };
      const previousIndex = confirmations.findIndex((item) => item.id === invitationId);
      const record = {
        id: invitationId,
        token_hash: tokenHash,
        expires_at: expiresAt.toISOString(),
        email,
        name: formatPersonName(member.nombre || member.name || ''),
        status: 'pending',
        sent_at: new Date().toISOString()
      };
      if (previousIndex >= 0) confirmations[previousIndex] = record;
      else confirmations.push(record);
      summary.sent += 1;
    } catch (error) {
      console.error('[digital-meeting-minute] attendance invitation', minute.id, email, error.message);
      summary.failed += 1;
    }
  }

  await minute.update({ content: { ...content, invitados_sin_firma_data: pending, _attendance_confirmations: confirmations } });
  if (!summary.sent && summary.failed) throw Object.assign(new Error('No fue posible enviar las confirmaciones de asistencia.'), { statusCode: 503 });
  res.json({
    success: true,
    message: `Se enviaron ${summary.sent} confirmación(es) de asistencia.${summary.skipped_without_email ? ` ${summary.skipped_without_email} registro(s) no tienen correo.` : ''}`,
    data: summary
  });
});

const resolveAttendanceInvitation = async (rawToken, transaction = null) => {
  const parts = attendanceTokenParts(rawToken);
  if (!parts) return null;
  const minute = await DigitalMeetingMinute.findOne({
    where: { id: parts.minuteId, deleted_at: null },
    ...(transaction ? { transaction, lock: transaction.LOCK.UPDATE } : {})
  });
  if (!minute || resolveMeetingMinuteFormatCode(minute) !== 'COM-GD-FR-012') return null;
  const confirmations = Array.isArray(minute.content?._attendance_confirmations) ? minute.content._attendance_confirmations : [];
  const confirmation = confirmations.find((item) => item.token_hash === parts.tokenHash);
  return confirmation ? { minute, confirmation, confirmations } : null;
};

const getAttendanceInvitation = wrap(async (req, res) => {
  const access = await resolveAttendanceInvitation(req.params.token);
  if (!access) throw Object.assign(new Error('La invitación de asistencia no es válida.'), { statusCode: 404 });
  const expired = new Date(access.confirmation.expires_at) <= new Date();
  res.json({
    success: true,
    data: {
      code: access.minute.code,
      name: access.confirmation.name,
      council: access.minute.content?.nombre_consejo || access.minute.content?.dependencia || '',
      date: access.minute.content?.fecha || '',
      time: access.minute.content?.horario || '',
      place: access.minute.content?.lugar || '',
      status: access.confirmation.status,
      expired
    }
  });
});

const confirmAttendance = wrap(async (req, res) => {
  const result = await sequelize.transaction(async (transaction) => {
    const access = await resolveAttendanceInvitation(req.params.token, transaction);
    if (!access) throw Object.assign(new Error('La invitación de asistencia no es válida.'), { statusCode: 404 });
    if (access.confirmation.status === 'present') return { alreadyConfirmed: true, name: access.confirmation.name };
    if (new Date(access.confirmation.expires_at) <= new Date()) throw Object.assign(new Error('La invitación de asistencia venció.'), { statusCode: 410 });
    if (access.minute.status !== 'draft') throw Object.assign(new Error('La confirmación de asistencia ya fue cerrada.'), { statusCode: 409 });

    const content = { ...(access.minute.content || {}) };
    const pending = Array.isArray(content.invitados_sin_firma_data) ? [...content.invitados_sin_firma_data] : [];
    const absent = Array.isArray(content.ausentes_data) ? [...content.ausentes_data] : [];
    let source = 'pending';
    let memberIndex = pending.findIndex((item) => item.attendance_invitation_id === access.confirmation.id);
    let member = memberIndex >= 0 ? pending[memberIndex] : null;
    if (!member) {
      source = 'absent';
      memberIndex = absent.findIndex((item) => item.attendance_invitation_id === access.confirmation.id);
      member = memberIndex >= 0 ? absent[memberIndex] : null;
    }
    if (!member) throw Object.assign(new Error('La persona ya no está incluida en la convocatoria.'), { statusCode: 409 });

    const participant = await DigitalMeetingParticipant.create({
      minute_id: access.minute.id,
      user_id: member.user_id || null,
      document: clean(member.document, 100) || null,
      name: formatPersonName(member.nombre || member.name || access.confirmation.name),
      email: clean(member.email || access.confirmation.email, 254).toLowerCase() || null,
      organization: clean(member.organization, 240) || null,
      role_title: clean(member.cargo || member.role_title, 220) || null,
      status: 'invited'
    }, { transaction });
    if (source === 'pending') pending.splice(memberIndex, 1);
    else absent.splice(memberIndex, 1);
    const meta = Array.isArray(content.participantes_meta) ? [...content.participantes_meta] : [];
    meta.push({
      document: clean(member.document, 100).toLowerCase(),
      email: clean(member.email || access.confirmation.email, 254).toLowerCase(),
      name: participant.name,
      cargo_acta: clean(member.cargo || member.role_title, 220),
      attendance_type: 'asistente',
      member_kind: member.member_kind === 'invitado' ? 'invitado' : 'miembro',
      requires_signature: false
    });
    const confirmations = access.confirmations.map((item) => item.id === access.confirmation.id
      ? { ...item, status: 'present', confirmed_at: new Date().toISOString(), participant_id: participant.id }
      : item);
    await access.minute.update({
      content: {
        ...content,
        invitados_sin_firma_data: pending,
        ausentes_data: absent,
        participantes_meta: meta,
        _attendance_confirmations: confirmations
      }
    }, { transaction });
    return { alreadyConfirmed: false, name: participant.name };
  });
  res.json({ success: true, message: result.alreadyConfirmed ? 'Su asistencia ya estaba confirmada.' : 'Su asistencia fue confirmada correctamente.', data: result });
});

const publish = wrap(async (req, res) => {
  const minute = await DigitalMeetingMinute.findByPk(req.params.id, { include: [{ model: DigitalMeetingParticipant, as: 'participants' }, { model: DigitalMeetingSignature, as: 'signatures' }, { model: Documento, as: 'documento', required: false }] });
  if (!minute || minute.deleted_at) throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });
  const isRevision = Boolean(minute.content?._revision?.requires_resignature);
  const authorized = isRevision
    ? isMinuteResponsible(req.user, minute)
    : await canAccessMinuteFullSignatures(req.user, minute);
  if (!authorized) throw Object.assign(new Error('No tiene permiso para publicar esta acta.'), { statusCode: 403 });
  if (minute.status !== 'draft') throw Object.assign(new Error('El acta debe estar en borrador antes de enviarse a firmas.'), { statusCode: 409 });
  const content = minute.content || {};
  const formatCode = resolveMeetingMinuteFormatCode(minute);
  const isCouncil = formatCode === 'COM-GD-FR-012';
  const signingParticipants = (minute.participants || []).filter((participant) => participantRequiresSignature(participant, minute));
  const responsibleData = Array.isArray(content.responsables_data) ? content.responsables_data : [];
  const requiredContentMissing = isCouncil
    ? (
      !clean(content.responsables, 1500) ||
      !clean(content.responsable_document, 100) ||
      !responsibleData.length ||
      !clean(content.nombre_consejo || content.dependencia, 500) ||
      !clean(content.numero_acta, 60) ||
      !clean(content.lugar, 500) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(clean(content.fecha, 50)) ||
      !/^\d{2}:\d{2}\s*-\s*\d{2}:\d{2}$/.test(clean(content.horario, 100)) ||
      !richPlainText(Array.isArray(content.orden_del_dia || content.objetivo) ? (content.orden_del_dia || content.objetivo).join(' ') : (content.orden_del_dia || content.objetivo)) ||
      !richPlainText(Array.isArray(content.desarrollo) ? content.desarrollo.join(' ') : content.desarrollo) ||
      !richPlainText(Array.isArray(content.compromisos || content.conclusiones) ? (content.compromisos || content.conclusiones).join(' ') : (content.compromisos || content.conclusiones))
    )
    : (
      !clean(content.responsables, 1500) ||
      !clean(content.responsable_document, 100) ||
      !responsibleData.length ||
      !clean(content.titulo, 120) ||
      !clean(content.dependencia, 500) ||
      !clean(content.lugar, 500) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(clean(content.fecha, 50)) ||
      !/^\d{2}:\d{2}\s*-\s*\d{2}:\d{2}$/.test(clean(content.horario, 100)) ||
      !richPlainText(Array.isArray(content.objetivo) ? content.objetivo.join(' ') : content.objetivo) ||
      !richPlainText(Array.isArray(content.desarrollo) ? content.desarrollo.join(' ') : content.desarrollo) ||
      !richPlainText(Array.isArray(content.conclusiones) ? content.conclusiones.join(' ') : content.conclusiones)
    );
  if (requiredContentMissing) {
    throw Object.assign(new Error('Complete todos los campos obligatorios del acta antes de enviarla para firmas.'), { statusCode: 422 });
  }
  if (!signingParticipants.length || (!isCouncil && signingParticipants.length < 2)) {
    throw Object.assign(new Error(isCouncil
      ? 'Seleccione al menos una persona que deba firmar el acta.'
      : 'Debe agregar al menos un participante firmante aparte del responsable.'), { statusCode: 422 });
  }
  if (signingParticipants.some((participant) => !clean(participant.name, 240) || !clean(participant.email, 254))) {
    throw Object.assign(new Error('Todos los participantes deben tener nombre y correo para habilitar las firmas.'), { statusCode: 422 });
  }
  const token = crypto.randomBytes(32).toString('base64url');
  const updatedContent = {
    ...(minute.content || {}),
    _public_token: token,
    _revision: isRevision ? { ...(minute.content._revision || {}), republished_at: new Date().toISOString() } : null
  };
  await minute.update({ status: 'signing', public_token_hash: hash(token), token_expires_at: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), published_at: new Date(), content_hash: contentHash(minute.content), content: updatedContent });
  const signingUrl = `${publicFrontend(req)}/firmar-acta-reunion/${token}`;
  const qr_data_url = await QRCode.toDataURL(signingUrl, { errorCorrectionLevel: 'M', margin: 1, width: 360 });
  const invitations = await sendParticipantInvitations({ minute, baseUrl: publicFrontend(req) });
  const message = invitations.failed
    ? `Acta habilitada. Se enviaron ${invitations.sent} invitaciones y ${invitations.failed} requieren reenvío.`
    : isRevision
      ? `Los ajustes fueron enviados en el mismo hilo y se solicitaron nuevamente ${invitations.sent} firma(s).`
      : `Acta habilitada y ${invitations.sent} invitación(es) enviada(s) por correo.`;
  res.json({ success: true, message, data: { minute: { id: minute.id, code: minute.code, status: minute.status, version: minute.version }, signing_url: signingUrl, qr_data_url, invitations } });
});

const getSigningAccess = wrap(async (req, res) => {
  const minute = await DigitalMeetingMinute.findByPk(req.params.id);
  if (!minute || minute.deleted_at) throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });
  const authorized = await canAccessMinuteFullSignatures(req.user, minute);
  if (!authorized) throw Object.assign(new Error('No tiene permiso para consultar el acceso de esta acta.'), { statusCode: 403 });
  if (minute.status !== 'signing') throw Object.assign(new Error('El acceso solo está disponible mientras el acta se encuentra en firmas.'), { statusCode: 409 });

  const forceRegenerate = req.body?.regenerate === true || req.query?.regenerate === 'true';
  const existingToken = minute.content?._public_token;
  const isTokenValid = existingToken &&
    minute.public_token_hash &&
    hash(existingToken) === minute.public_token_hash &&
    minute.token_expires_at &&
    new Date(minute.token_expires_at) > new Date();

  let token = existingToken;
  if (!isTokenValid || forceRegenerate) {
    token = crypto.randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);
    const existingHistory = Array.isArray(minute.content?._token_history) ? minute.content._token_history : [];
    const updatedHistory = minute.public_token_hash && !existingHistory.includes(minute.public_token_hash)
      ? [...existingHistory, minute.public_token_hash].slice(-10)
      : existingHistory;
    const updatedContent = { ...(minute.content || {}), _public_token: token, _token_history: updatedHistory };
    await minute.update({
      public_token_hash: hash(token),
      token_expires_at: expiresAt,
      content: updatedContent
    });
  }
  const signingUrl = `${publicFrontend(req)}/firmar-acta-reunion/${token}`;
  const qr_data_url = await QRCode.toDataURL(signingUrl, { errorCorrectionLevel: 'M', margin: 1, width: 360 });
  res.json({
    success: true,
    message: forceRegenerate ? 'Se regeneró el acceso QR vigente. El QR general anterior queda reemplazado.' : 'Acceso QR vigente obtenido.',
    data: { signing_url: signingUrl, qr_data_url }
  });
});

const reopenForEditing = wrap(async (req, res) => {
  const minute = await DigitalMeetingMinute.findByPk(req.params.id);
  if (!minute || minute.deleted_at) throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });
  if (!isMinuteResponsible(req.user, minute)) {
    throw Object.assign(new Error('Solo el responsable principal o un corresponsable pueden ajustar un acta enviada a firmas.'), { statusCode: 403 });
  }
  if (!['signing', 'signed'].includes(minute.status)) {
    throw Object.assign(new Error('Solo un acta enviada a firmas puede regresar a borrador para ajustes.'), { statusCode: 409 });
  }
  const signatures = await DigitalMeetingSignature.findAll({ where: { minute_id: minute.id }, attributes: ['signature_storage_key'] });
  await sequelize.transaction(async (transaction) => {
    const currentContent = minute.content || {};
    const previousRevision = currentContent._revision || {};
    const updatedContent = {
      ...currentContent,
      _public_token: null,
      _token_history: [],
      _revision: {
        cycle: Number(previousRevision.cycle || 0) + 1,
        requires_resignature: true,
        reopened_at: new Date().toISOString(),
        reopened_by: req.user.id,
        previous_status: minute.status,
        previous_content_hash: minute.content_hash || null
      }
    };
    await DigitalMeetingSignature.destroy({ where: { minute_id: minute.id }, transaction });
    await minute.update({
      status: 'draft',
      version: Number(minute.version || 1) + 1,
      public_token_hash: null,
      token_expires_at: null,
      published_at: null,
      finalized_at: null,
      content: updatedContent,
      content_hash: contentHash(updatedContent),
      updated_by: req.user.id
    }, { transaction });
    await DigitalMeetingParticipant.update({
      status: 'invited',
      otp_hash: null,
      otp_expires_at: null,
      otp_attempts: 0,
      email_verified_at: null,
      signing_token_hash: null,
      signing_token_expires_at: null
    }, { where: { minute_id: minute.id }, transaction });
  });
  signatures.forEach((signature) => {
    const storagePath = path.resolve(String(signature.signature_storage_key || ''));
    const signatureRoot = path.resolve(SIGNATURE_ROOT);
    if (storagePath.startsWith(`${signatureRoot}${path.sep}`) && fs.existsSync(storagePath)) {
      try { fs.unlinkSync(storagePath); } catch (_) {}
    }
  });
  res.json({
    success: true,
    message: 'El acta regresó a borrador. Las firmas y enlaces anteriores fueron invalidados; después de los ajustes deberá enviarse nuevamente a firma.',
    data: { id: minute.id, status: 'draft', requires_resignature: true }
  });
});

const resendInvitations = wrap(async (req, res) => {
  const minute = await DigitalMeetingMinute.findByPk(req.params.id, { include: [{ model: DigitalMeetingParticipant, as: 'participants' }, { model: Documento, as: 'documento', required: false }] });
  if (!minute || minute.deleted_at) throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });
  const authorized = await canAccessMinuteFullSignatures(req.user, minute);
  if (!authorized) throw Object.assign(new Error('No tiene permiso para reenviar estas invitaciones.'), { statusCode: 403 });
  if (minute.status !== 'signing') throw Object.assign(new Error('Solo se pueden reenviar invitaciones de un acta que está en firmas.'), { statusCode: 409 });
  const invitations = await sendParticipantInvitations({ minute, baseUrl: publicFrontend(req) });
  if (!invitations.sent && invitations.failed) throw Object.assign(new Error('No fue posible enviar las invitaciones. Verifique el servicio de correo.'), { statusCode: 503 });
  const signedNotice = invitations.skipped_signed
    ? ` ${invitations.skipped_signed} participante(s) que ya firmaron no recibieron otro correo.`
    : '';
  const message = !invitations.pending
    ? 'Todos los participantes ya firmaron. No fue necesario reenviar invitaciones.'
    : invitations.failed
      ? `Se reenviaron ${invitations.sent} invitaciones pendientes; ${invitations.failed} no pudieron enviarse.${signedNotice}`
      : `Se reenviaron ${invitations.sent} invitación(es) únicamente a quienes siguen pendientes.${signedNotice}`;
  res.json({ success: true, message, data: invitations });
});

const publicMinute = wrap(async (req, res) => {
  const access = await resolveSigningAccess(req.params.token);
  if (!access) throw Object.assign(new Error('El enlace de firma no es válido o venció. Puede recuperar sus actas pendientes verificando su correo.'), { statusCode: 404, data: { recovery_available: true } });
  const { minute, invitedParticipant, invitationVerified } = access;
  await reconcileMinuteStatus(minute);
  const alreadySigned = Boolean(invitationVerified && invitedParticipant?.status === 'signed');
  // El QR general nunca expone una lista seleccionable. Google confirma la
  // propiedad del correo y el servidor lo compara con el registrado en el acta.
  const available = invitationVerified ? [invitedParticipant] : [];

  let signatureInfo = null;
  if (alreadySigned && invitedParticipant) {
    const signatureRow = await DigitalMeetingSignature.findOne({
      where: { minute_id: minute.id, participant_id: invitedParticipant.id }
    });
    if (signatureRow) {
      let preview = null;
      if (signatureRow.signature_storage_key && fs.existsSync(signatureRow.signature_storage_key)) {
        try {
          preview = `data:image/png;base64,${fs.readFileSync(signatureRow.signature_storage_key).toString('base64')}`;
        } catch (_) {}
      }
      signatureInfo = {
        signed_at: signatureRow.signed_at,
        signature_preview: preview,
        ip_address: maskAndEncryptIp(signatureRow.ip_address),
        user_agent: signatureRow.user_agent ? 'Dispositivo verificado institucionalmente' : null,
        signature_hash: signatureRow.signature_hash
      };
    }
  }

  res.json({
    success: true,
    data: {
      id: minute.id,
      code: minute.code,
      version: minute.version,
      status: minute.status,
      format_code: resolveMeetingMinuteFormatCode(minute),
      content: invitationVerified ? { ...(minute.content || {}), format_code: resolveMeetingMinuteFormatCode(minute), header: resolveMinuteHeader(minute) } : null,
      invitation_verified: invitationVerified,
      requires_identity_verification: !invitationVerified,
      invited_participant_id: invitedParticipant?.id || null,
      already_signed: alreadySigned,
      participant: invitedParticipant ? {
        id: invitedParticipant.id,
        name: invitedParticipant.name,
        role_title: invitedParticipant.role_title,
        organization: invitedParticipant.organization,
        email: invitedParticipant.email,
        external: !invitedParticipant.user_id,
        status: invitedParticipant.status
      } : null,
      signature_info: signatureInfo,
      preview_participants: (invitationVerified ? minute.participants : []).map((p) => {
        const councilMeta = findParticipantCouncilMeta(p, minute.content?.participantes_meta);
        return {
          id: p.id,
          name: p.name,
          role_title: p.role_title,
          organization: p.organization,
          attendance_type: councilMeta.attendance_type || 'asistente',
          member_kind: councilMeta.member_kind === 'invitado' ? 'invitado' : 'miembro',
          requires_signature: councilMeta.requires_signature !== false,
          cargo_acta: councilMeta.cargo_acta || p.role_title || '',
          external: !p.user_id,
          status: p.status
        };
      }),
      participants: available.map((p) => ({
        id: p.id,
        name: p.name,
        role_title: p.role_title,
        organization: p.organization,
        external: !p.user_id,
        email_hint: p.email ? `${p.email.slice(0, 2)}***@${p.email.split('@')[1]}` : ''
      }))
    }
  });
});

const googleSigningAccess = wrap(async (req, res) => {
  const access = await resolveSigningAccess(req.params.token);
  let minute = access?.minute;
  if (access?.invitationVerified) throw Object.assign(new Error('El acceso de firma no es válido.'), { statusCode: 404 });

  const googleClientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
  const credential = clean(req.body.credential, 8192);
  if (!googleClientId) throw Object.assign(new Error('La verificación con Google no está configurada.'), { statusCode: 503 });
  if (!credential) throw Object.assign(new Error('Google no proporcionó una credencial válida.'), { statusCode: 400 });

  let googlePayload;
  try {
    const ticket = await new OAuth2Client(googleClientId).verifyIdToken({ idToken: credential, audience: googleClientId });
    googlePayload = ticket.getPayload() || {};
  } catch (_) {
    throw Object.assign(new Error('No fue posible validar la cuenta con Google.'), { statusCode: 401 });
  }

  const googleEmail = clean(googlePayload.email, 254).toLowerCase();
  if (!googleEmail || googlePayload.email_verified !== true) {
    throw Object.assign(new Error('Google no confirmó el correo de la cuenta.'), { statusCode: 401 });
  }

  // Un enlace antiguo puede haber perdido su hash por un reenvio previo.
  // Google acredita el correo; el token desconocido no concede acceso alguno.
  if (!minute) {
    const candidates = await DigitalMeetingMinute.findAll({
      where: { status: 'signing', deleted_at: null },
      include: [{
        model: DigitalMeetingParticipant, as: 'participants', required: true,
        where: {
          [Op.and]: [sequelize.where(sequelize.fn('lower', sequelize.fn('trim', sequelize.col('participants.email'))), googleEmail)],
          status: { [Op.ne]: 'signed' }
        }
      }],
      order: [['published_at', 'DESC']]
    });
    const pending = candidates.filter((candidate) => candidate.status === 'signing' && !candidate.deleted_at && candidate.participants.some((person) =>
      clean(person.email, 254).toLowerCase() === googleEmail
      && person.status !== 'signed' && participantRequiresSignature(person, candidate)
    ));
    const requestedId = clean(req.body.minute_id, 80);
    if (requestedId) minute = pending.find((candidate) => candidate.id === requestedId);
    else if (pending.length === 1) [minute] = pending;
    else if (pending.length > 1) {
      return res.json({ success: true, data: { recovery_choices: pending.map((candidate) => ({
        id: candidate.id, code: candidate.code, fecha: candidate.content?.fecha || null,
        title: clean(candidate.content?.titulo || candidate.content?.nombre_consejo, 250)
      })) } });
    }
    if (!minute) throw Object.assign(new Error('No hay actas pendientes de firma disponibles para este correo. Use el mismo correo registrado por el responsable.'), { statusCode: 403 });
  }

  const participant = minute.participants.find((item) => clean(item.email, 254).toLowerCase() === googleEmail);
  if (!participant) {
    throw Object.assign(new Error(`La cuenta ${googleEmail} no coincide con el correo de ningún participante registrado en esta acta. Continúe con la cuenta correcta o solicite al responsable que actualice el correo.`), { statusCode: 403 });
  }
  if (!participantRequiresSignature(participant, minute)) {
    throw Object.assign(new Error('Usted figura como asistente, pero no fue seleccionado para firmar esta acta.'), { statusCode: 403 });
  }
  if (participant.status === 'signed') throw Object.assign(new Error('Usted ya firmó este documento anteriormente.'), { statusCode: 409 });

  if (!participant.signing_token_hash) {
    await participant.update({ signing_token_hash: hash(crypto.randomBytes(32)) });
  }
  const personalToken = createSigningToken(participant, new Date(Date.now() + 30 * 60 * 1000));
  await participant.update({ email_verified_at: new Date() });
  const signingUrl = `${publicFrontend(req)}/firmar-acta-reunion/${personalToken}`;
  res.json({
    success: true,
    message: 'Correo validado con Google. Abriendo únicamente su registro.',
    data: { signing_url: signingUrl }
  });
});

const sign = wrap(async (req, res) => {
  const access = await resolveSigningAccess(req.params.token);
  const minute = access?.minute;
  if (!minute) throw Object.assign(new Error('El enlace de firma no es válido o venció.'), { statusCode: 404 });
  if (!access.invitationVerified || !access.invitedParticipant) {
    throw Object.assign(new Error('Por seguridad, verifique con Google el mismo correo registrado en el acta.'), { statusCode: 403 });
  }
  const participant = access.invitedParticipant;
  if (!participantRequiresSignature(participant, minute)) {
    throw Object.assign(new Error('Esta persona no fue seleccionada como firmante del acta.'), { statusCode: 403 });
  }
  if (participant.status === 'signed') throw Object.assign(new Error('Usted ya firmó este documento anteriormente.'), { statusCode: 409 });
  if (!participant.user_id && req.body.privacy_accepted !== true) throw Object.assign(new Error('Debe aceptar la autorización de tratamiento de datos personales para firmar.'), { statusCode: 422 });
  const parsed = parseDataUrl(req.body.signature_data);
  ensureDir(SIGNATURE_ROOT);
  const storage = path.join(SIGNATURE_ROOT, `${minute.id}-${participant.id}-${Date.now()}.${parsed.extension}`);
  fs.writeFileSync(storage, parsed.buffer, { flag: 'wx' });
  const signedAt = new Date();
  const clientIp = clean(req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || req.socket?.remoteAddress, 80);
  await DigitalMeetingSignature.create({ minute_id: minute.id, participant_id: participant.id, signer_name: participant.name, signer_email: participant.email, signature_storage_key: storage, signature_hash: hash(parsed.buffer), content_hash: minute.content_hash, signed_at: signedAt, privacy_accepted_at: !participant.user_id ? signedAt : null, privacy_policy_version: !participant.user_id ? PRIVACY_POLICY_VERSION : null, ip_address: clientIp, user_agent: clean(req.headers['user-agent'], 500) });
  await participant.update({ status: 'signed', email_verified_at: new Date(), otp_hash: null, otp_expires_at: null });
  const freshParticipants = await DigitalMeetingParticipant.findAll({ where: { minute_id: minute.id } });
  minute.participants = freshParticipants;
  if (typeof minute.setDataValue === 'function') {
    minute.setDataValue('participants', freshParticipants);
  }
  await reconcileMinuteStatus(minute);
  res.json({ success: true, message: 'Firma registrada y vinculada al acta.', data: { id: participant.id } });
});

const downloadWord = wrap(async (req, res) => {
  const minute = await DigitalMeetingMinute.findByPk(req.params.id, { include: [{ model: DigitalMeetingParticipant, as: 'participants' }, { model: DigitalMeetingSignature, as: 'signatures' }, { model: Documento, as: 'documento', required: false }] });
  if (!minute || minute.deleted_at) throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });
  const isAuthorized = await canAccessMinuteFullSignatures(req.user, minute);
  if (!isAuthorized) throw Object.assign(new Error('No tiene permiso para descargar esta acta.'), { statusCode: 403 });
  const isCopy = req.query.tipo === 'copia' || req.query.copia === 'true';
  const buffer = await buildSignedMinuteBuffer(minute, { hideSignatures: isCopy });
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  res.setHeader('Content-Disposition', `attachment; filename="${minute.code}${isCopy ? '-COPIA' : ''}.docx"`);
  res.send(buffer);
});

const downloadPdf = wrap(async (req, res) => {
  const minute = await DigitalMeetingMinute.findByPk(req.params.id, { include: [{ model: DigitalMeetingParticipant, as: 'participants' }, { model: DigitalMeetingSignature, as: 'signatures' }, { model: Documento, as: 'documento', required: false }] });
  if (!minute || minute.deleted_at) throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });
  const isAuthorized = await canAccessMinuteFullSignatures(req.user, minute);
  if (!isAuthorized) throw Object.assign(new Error('No tiene permiso para descargar esta acta.'), { statusCode: 403 });
  const isCopy = req.query.tipo === 'copia' || req.query.copia === 'true';
  const buffer = await buildSignedMinutePdfBuffer(minute, { hideSignatures: isCopy });
  const rawTitle = minute.content?.titulo || '';
  const cleanTitle = String(rawTitle).replace(/[/\\?%*:|"<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  const datePart = String(minute.content?.fecha || minute.code || 'REUNION').replace(/[/\\?%*:|"<>\x00-\x1f\x7f]/g, '-');
  // HTTP's quoted filename must contain printable ASCII, including when
  // titles pasted from Word contain curly quotes, dashes or emoji.
  const safeAsciiTitle = cleanTitle.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '').trim();
  const titlePartAscii = safeAsciiTitle ? ` - ${safeAsciiTitle}` : '';
  const titlePartUtf8 = cleanTitle ? ` - ${cleanTitle}` : '';
  const copySuffix = isCopy ? ' - COPIA' : '';
  const asciiFilename = `ACTA-${datePart}${titlePartAscii}${copySuffix}.pdf`.replace(/[^\x20-\x7e]/g, '');
  const encodedFilename = encodeURIComponent(`ACTA-${datePart}${titlePartUtf8}${copySuffix}.pdf`);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodedFilename}`);
  res.send(buffer);
});

const sendFinalMinute = wrap(async (req, res) => {
  const minute = await DigitalMeetingMinute.findByPk(req.params.id, { include: [{ model: DigitalMeetingParticipant, as: 'participants' }, { model: DigitalMeetingSignature, as: 'signatures' }, { model: Documento, as: 'documento', required: false }] });
  if (!minute || minute.deleted_at) throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });
  const isAuthorized = await canAccessMinuteFullSignatures(req.user, minute);
  if (!isAuthorized) throw Object.assign(new Error('Solo el responsable de la reunión o el creador del acta pueden enviarla.'), { statusCode: 403 });
  const signingParticipants = (minute.participants || []).filter((participant) => participantRequiresSignature(participant, minute));
  if (!signingParticipants.length || signingParticipants.some((participant) => participant.status !== 'signed')) {
    throw Object.assign(new Error('El acta solo puede enviarse cuando todas las personas hayan firmado.'), { statusCode: 422 });
  }

  const responsible = await resolveMinutePrimaryResponsible(minute);
  const responsibleEmails = await resolveMinuteResponsibleEmails(minute);
  const respNombre = responsible?.name || 'Responsable de la reunión';
  const respEmail = responsible?.email || '';

  const recipients = [...new Set(minute.participants.map((participant) => clean(participant.email, 254).toLowerCase()).filter(Boolean))];
  for (const rEmail of responsibleEmails) {
    if (rEmail && !recipients.includes(rEmail)) {
      recipients.push(rEmail);
    }
  }
  if (!recipients.length) throw Object.assign(new Error('El acta no tiene correos de participantes para el envío.'), { statusCode: 422 });

  // 1. Original PDF con firmas gráficas completas para custodia y archivo del responsable
  const originalBuffer = await buildSignedMinutePdfBuffer(minute, { hideSignatures: false });
  // 2. Copia oficial donde en la columna Firma aparece 'ORIGINAL FIRMADO' sin exponer los trazos de firma
  const copyBuffer = await buildSignedMinutePdfBuffer(minute, { hideSignatures: true });

  const meetingDate = formatDate(minute.content?.fecha);
  const dependencia = minute.content?.dependencia || 'Universidad CESMAG';

  const originalAttachment = { filename: `${minute.code}-ORIGINAL.pdf`, content: originalBuffer, contentType: 'application/pdf' };
  const copyAttachment = { filename: `${minute.code}.pdf`, content: copyBuffer, contentType: 'application/pdf' };

  const buildHtmlForRecipient = (isResponsibleRecipient) => {
    const introHtml = `
      <p style="margin:0 0 10px;font-size:17px;font-weight:800;color:#1e3a8a;letter-spacing:0.3px;">ACTA N° ${escapeHtml(minute.code)}</p>
      <p style="margin:0 0 12px;font-size:15px;color:#334155;">Cordial saludo de paz y bien,</p>
      <p style="margin:0 0 14px;font-size:14px;color:#334155;">El proceso de revisión y firma del acta de reunión institucional <strong>${escapeHtml(minute.code)}</strong> ha finalizado satisfactoriamente.</p>
    `;

    const bodyHtml = `
      <div style="margin:16px 0;padding:16px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;">
        <p style="margin:0 0 10px;font-size:12px;font-weight:800;color:#475569;text-transform:uppercase;letter-spacing:0.5px;">Información del documento final</p>
        <table style="width:100%;border-collapse:collapse;font-size:13.5px;color:#1e293b;">
          <tr>
            <td style="padding:4px 0;width:130px;color:#64748b;"><strong>N° Acta:</strong></td>
            <td style="padding:4px 0;font-weight:700;">${escapeHtml(minute.code)}</td>
          </tr>
          ${meetingDate ? `<tr><td style="padding:4px 0;color:#64748b;"><strong>Fecha:</strong></td><td style="padding:4px 0;">${escapeHtml(meetingDate)}</td></tr>` : ''}
          ${dependencia ? `<tr><td style="padding:4px 0;color:#64748b;"><strong>Dependencia:</strong></td><td style="padding:4px 0;">${escapeHtml(dependencia)}</td></tr>` : ''}
          ${respNombre ? `<tr><td style="padding:4px 0;color:#64748b;"><strong>Responsable:</strong></td><td style="padding:4px 0;">${escapeHtml(respNombre)}${respEmail ? ` (${escapeHtml(respEmail)})` : ''}</td></tr>` : ''}
        </table>
      </div>

      <div style="margin:20px 0;padding:18px;border:1px solid #bbf7d0;border-radius:12px;background:#f0fdf4;">
        <p style="margin:0 0 6px;font-size:14px;color:#166534;font-weight:700;">✓ Documento formalmente firmado por todos los convocados</p>
        <p style="margin:0;font-size:13px;color:#15803d;line-height:1.5;">${
          isResponsibleRecipient
            ? 'Se adjunta a este mensaje el documento <strong>ORIGINAL</strong> en formato PDF con las firmas gráficas de los participantes para su custodia y archivo institucional.'
            : 'Se adjunta a este mensaje la copia oficial en formato PDF debidamente certificada con la constancia <strong>ORIGINAL FIRMADO</strong>.'
        }</p>
      </div>

      ${respEmail ? `<div style="margin:16px 0;padding:12px 16px;border-left:4px solid #3b82f6;background:#f0f9ff;font-size:13px;color:#1e40af;line-height:1.5;"><p style="margin:0;"><strong>¿Requiere aclaraciones o comentarios posteriores?</strong> Puede responder directamente a este mensaje para comunicarse con el/la responsable principal: <strong>${escapeHtml(respNombre)}</strong> &lt;${escapeHtml(respEmail)}&gt;.</p></div>` : ''}
    `;

    return renderInstitutionalTemplate({
      title: `Acta de Reunión Firmada · ${minute.code}${isResponsibleRecipient ? ' (Original)' : ''}`,
      introHtml,
      bodyHtml
    });
  };

  const rootId = minuteRootMessageId(minute.code);
  const safeCode = String(minute.code || '').toLowerCase().replace(/[^a-z0-9-]/g, '');

  const results = [];
  for (const recipient of recipients) {
    const isResponsibleRecipient = responsibleEmails.has(recipient);
    const attachmentForRecipient = isResponsibleRecipient ? originalAttachment : copyAttachment;
    const html = buildHtmlForRecipient(isResponsibleRecipient);
    const participantMsgId = minuteParticipantMessageId(minute.code, recipient);
    const safeEmail = recipient.replace(/[^a-z0-9]/g, '');
    const finalMsgId = `<minute.${safeCode}.${safeEmail}.final.${Date.now()}@unicesmag.edu.co>`;
    try {
      const result = await sendInstitutionalEmail({
        to: recipient,
        replyTo: responsible?.email || undefined,
        subject: `Re: ${minute.code} · Solicitud de firma de acta de reunión`,
        messageId: finalMsgId,
        inReplyTo: participantMsgId,
        references: `${rootId} ${participantMsgId}`,
        text: `ACTA N° ${minute.code}\nCordial saludo de paz y bien,\n\nEl proceso de firma del acta institucional ${minute.code} con fecha ${meetingDate} ha finalizado satisfactoriamente por todos los participantes convocados. Se adjunta ${isResponsibleRecipient ? 'el documento original con las firmas para su custodia' : 'la copia oficial con la constancia ORIGINAL FIRMADO'}.\n\nResponsable: ${respNombre}${respEmail ? ` (${respEmail})` : ''}\nSi tiene comentarios o aclaraciones adicionales, responda directamente a este correo.`,
        html,
        attachments: [attachmentForRecipient],
        allowExternalRecipients: true
      });
      results.push({ recipient, success: Boolean(result.success), error: result.error || '' });
    } catch (error) {
      results.push({ recipient, success: false, error: error.message });
    }
  }
  const failed = results.filter((result) => !result.success);
  if (failed.length) throw Object.assign(new Error(`No fue posible enviar el acta a ${failed.length} destinatario(s). Intente nuevamente.`), { statusCode: 502 });
  const sentAt = new Date();
  await minute.update({ status: 'distributed', distributed_at: sentAt, distribution_count: Number(minute.distribution_count || 0) + 1 });
  res.json({ success: true, message: `Acta firmada enviada a ${recipients.length} participante(s).`, data: { status: 'distributed', distributed_at: sentAt, recipients: recipients.length } });
});

const loadMinuteForCalendar = async (req) => {
  const minute = await DigitalMeetingMinute.findByPk(req.params.id);
  if (!minute || minute.deleted_at) throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });
  if (!canManageMinuteCalendar(req.user, minute)) {
    throw Object.assign(new Error('Solo el creador, los responsables del acta o un administrador pueden programar la siguiente reunión.'), { statusCode: 403 });
  }
  const organizer = {
    name: formatPersonName(req.user.nombre || 'Organizador de la reunión'),
    email: clean(req.user.email, 254).toLowerCase()
  };
  if (!organizer?.email) {
    throw Object.assign(new Error('Su usuario no tiene un correo institucional registrado para organizar la reunión.'), { statusCode: 422 });
  }
  return { minute, organizer };
};

const loadCalendarConnection = async (userId, organizerEmail) => {
  const connection = await GoogleCalendarConnection.findOne({ where: { user_id: userId } });
  const expectedEmail = clean(organizerEmail, 254).toLowerCase();
  const connected = Boolean(
    connection
    && connection.status === 'connected'
    && clean(connection.google_email, 254).toLowerCase() === expectedEmail
  );
  return { connection, connected };
};

const publicCalendarConnection = (connection, connected) => ({
  connected,
  email: connected ? connection.google_email : null,
  connected_at: connected ? connection.connected_at : null,
  last_used_at: connected ? connection.last_used_at : null
});

const startCalendarConnection = wrap(async (req, res) => {
  const { organizer } = await loadMinuteForCalendar(req);
  const configuration = getOAuthConfiguration();
  if (!configuration.configured) {
    throw Object.assign(new Error(configuration.message), { statusCode: 503 });
  }
  const url = createAuthorizationUrl({ userId: req.user.id, expectedEmail: organizer.email });
  res.json({ success: true, data: { url, expected_email: organizer.email } });
});

const disconnectCalendar = wrap(async (req, res) => {
  const { organizer } = await loadMinuteForCalendar(req);
  const { connection } = await loadCalendarConnection(req.user.id, organizer.email);
  if (connection) await connection.destroy();
  res.json({ success: true, message: 'La cuenta de Google Calendar fue desconectada.' });
});

const calendarOAuthCallback = async (req, res) => {
  const nonce = crypto.randomBytes(18).toString('base64');
  const frontendOrigin = (() => {
    try {
      return new URL(process.env.PUBLIC_APP_URL || process.env.PUBLIC_FRONTEND_URL || process.env.FRONTEND_URL || 'http://localhost:3000').origin;
    } catch (_) {
      return 'http://localhost:3000';
    }
  })();
  const respond = (success, message) => {
    const safeMessage = escapeHtml(message);
    const safeFrontendOrigin = escapeHtml(frontendOrigin);
    const eventPayload = JSON.stringify({ type: 'siac-calendar-oauth', success }).replace(/</g, '\\u003c');
    const pageTitle = success ? 'Calendar conectado' : 'No fue posible conectar Calendar';
    const pageDescription = success
      ? 'La autorización se completó correctamente. Ya puede programar y consultar reuniones desde SIAC.'
      : 'No se pudo completar la autorización. Regrese a SIAC e inténtelo nuevamente.';
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('Content-Security-Policy', `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'`);
    return res.status(success ? 200 : 400).send(`<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${pageTitle} | SIAC</title>
  <style>
    :root{color-scheme:light;--blue:#2563eb;--blue-dark:#173c8f;--surface:#fff;--text:#16233b;--muted:#64748b;--line:#dbe7f7;--success:#10b981;--success-soft:#ecfdf5;--error:#ef4444;--error-soft:#fff1f2}
    *{box-sizing:border-box}
    html,body{min-height:100%;margin:0}
    body{display:grid;place-items:center;padding:24px;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--text);background:radial-gradient(circle at top left,#dbeafe 0,transparent 42%),linear-gradient(145deg,#f8fbff 0%,#eef4ff 100%)}
    .shell{width:min(100%,560px);overflow:hidden;border:1px solid rgba(148,163,184,.28);border-radius:28px;background:var(--surface);box-shadow:0 28px 70px rgba(30,64,175,.18)}
    .brand{display:flex;align-items:center;gap:12px;padding:20px 24px;color:#fff;background:linear-gradient(120deg,var(--blue-dark),#315fe4)}
    .brand-mark{display:grid;place-items:center;width:40px;height:40px;border-radius:13px;background:rgba(255,255,255,.16);font-weight:800}
    .brand strong{display:block;font-size:17px}.brand span{display:block;margin-top:2px;font-size:12px;opacity:.82}
    .content{padding:38px 34px 32px;text-align:center}
    .status-icon{display:grid;place-items:center;width:76px;height:76px;margin:0 auto 22px;border-radius:50%;font-size:38px;font-weight:800;color:${success ? '#047857' : '#b91c1c'};background:${success ? 'var(--success-soft)' : 'var(--error-soft)'};box-shadow:0 0 0 10px ${success ? 'rgba(16,185,129,.08)' : 'rgba(239,68,68,.08)'} }
    h1{margin:0;font-size:28px;line-height:1.2;letter-spacing:-.025em}
    .description{max-width:440px;margin:12px auto 24px;color:var(--muted);font-size:15px;line-height:1.6}
    .account{display:flex;align-items:center;justify-content:center;gap:10px;padding:14px 16px;border:1px solid ${success ? '#a7f3d0' : '#fecdd3'};border-radius:14px;color:${success ? '#047857' : '#b91c1c'};background:${success ? 'var(--success-soft)' : 'var(--error-soft)'};font-size:14px;font-weight:700;overflow-wrap:anywhere}
    .actions{display:grid;gap:12px;margin-top:26px}
    button,a{display:flex;align-items:center;justify-content:center;min-height:48px;padding:12px 20px;border-radius:14px;font:inherit;font-weight:750;text-decoration:none;cursor:pointer}
    button{border:0;color:#fff;background:linear-gradient(120deg,var(--blue),#4f46e5);box-shadow:0 10px 24px rgba(37,99,235,.22)}
    button:hover{filter:brightness(1.04)}
    a{border:1px solid var(--line);color:var(--blue);background:#fff}
    .hint{margin:18px 0 0;color:var(--muted);font-size:12px;line-height:1.5}
    @media(max-width:520px){body{padding:14px}.shell{border-radius:22px}.content{padding:32px 22px 26px}h1{font-size:24px}}
  </style>
</head>
<body>
  <main class="shell" aria-labelledby="result-title">
    <header class="brand"><div class="brand-mark">S</div><div><strong>SIAC</strong><span>Sistema Integrado de Aseguramiento de la Calidad</span></div></header>
    <section class="content">
      <div class="status-icon" aria-hidden="true">${success ? '&#10003;' : '!'}</div>
      <h1 id="result-title">${pageTitle}</h1>
      <p class="description">${pageDescription}</p>
      <div class="account">${safeMessage}</div>
      <div class="actions">
        <button id="return-button" type="button">Volver a SIAC</button>
        <a href="${safeFrontendOrigin}">Abrir SIAC en esta ventana</a>
      </div>
      <p class="hint" id="close-hint">${success ? 'Esta ventana se cerrará automáticamente en 5 segundos.' : 'Puede cerrar esta ventana después de regresar a SIAC.'}</p>
    </section>
  </main>
  <script nonce="${nonce}">
    (function(){
      var payload=${eventPayload};
      var target=${JSON.stringify(frontendOrigin)};
      var button=document.getElementById('return-button');
      var hint=document.getElementById('close-hint');
      if(window.opener){window.opener.postMessage(payload,target);}
      function returnToSiac(){
        if(window.opener){window.opener.focus();window.close();}
        setTimeout(function(){if(!window.closed){window.location.replace(target);}},180);
      }
      button.addEventListener('click',returnToSiac);
      ${success ? `var seconds=5;var timer=setInterval(function(){seconds-=1;if(seconds<=0){clearInterval(timer);returnToSiac();return;}hint.textContent='Esta ventana se cerrará automáticamente en '+seconds+' segundo'+(seconds===1?'':'s')+'.';},1000);` : ''}
    }());
  </script>
</body>
</html>`);
  };

  try {
    if (req.query.error) return respond(false, 'Google no autorizó el acceso solicitado.');
    const state = readAuthorizationState(req.query.state);
    const user = await User.findByPk(state.user_id);
    if (!user || user.estado !== 'activo') return respond(false, 'El usuario de SIAC ya no está activo.');
    const expectedEmail = clean(state.expected_email, 254).toLowerCase();
    if (clean(user.email, 254).toLowerCase() !== expectedEmail) {
      return respond(false, 'El correo del usuario cambió. Inicie nuevamente la conexión desde el acta.');
    }
    const authorization = await exchangeAuthorizationCode(req.query.code);
    if (!authorization.verified || authorization.email !== expectedEmail) {
      return respond(false, `Debe autorizar exactamente la cuenta ${expectedEmail}.`);
    }
    const existing = await GoogleCalendarConnection.findOne({ where: { user_id: user.id } });
    // Una conexión marcada como revocada nunca debe "reconectarse" reutilizando
    // el mismo refresh token que Google ya rechazó. En ese caso exigimos que el
    // nuevo consentimiento entregue credenciales permanentes nuevas.
    const reusableExistingToken = existing?.status === 'connected'
      ? existing.refresh_token_encrypted
      : null;
    const encryptedToken = authorization.tokens.refresh_token
      ? encryptRefreshToken(authorization.tokens.refresh_token)
      : reusableExistingToken;
    if (!encryptedToken) return respond(false, 'Google no entregó una autorización permanente. Intente conectar nuevamente.');
    const values = {
      google_email: authorization.email,
      refresh_token_encrypted: encryptedToken,
      scopes: String(authorization.tokens.scope || '').split(/\s+/).filter(Boolean),
      status: 'connected',
      connected_at: new Date(),
      last_error: null
    };
    if (existing) await existing.update(values);
    else await GoogleCalendarConnection.create({ ...values, user_id: user.id });
    return respond(true, `La cuenta ${authorization.email} quedó conectada.`);
  } catch (error) {
    console.error('[meeting-calendar-oauth]', error);
    return respond(false, error.message || 'La autorización de Google Calendar no pudo completarse.');
  }
};

const getCalendarSchedule = wrap(async (req, res) => {
  const { minute, organizer } = await loadMinuteForCalendar(req);
  const schedule = await DigitalMeetingSchedule.findOne({ where: { minute_id: minute.id } });
  const { connection, connected } = await loadCalendarConnection(req.user.id, organizer.email);
  res.json({
    success: true,
    data: {
      configuration: getCalendarConfiguration(),
      organizer,
      connection: publicCalendarConnection(connection, connected),
      schedule: schedule ? schedule.toJSON() : null
    }
  });
});

const listUpcomingCalendarSchedules = wrap(async (req, res) => {
  const organizerEmail = clean(req.user?.email, 254).toLowerCase();
  const schedules = await DigitalMeetingSchedule.findAll({
    where: {
      organizer_email: organizerEmail,
      created_by: req.user.id,
      status: 'scheduled',
      end_at: { [Op.gte]: new Date() }
    },
    include: [{
      model: DigitalMeetingMinute,
      as: 'minute',
      required: true,
      attributes: ['id', 'code', 'content', 'deleted_at'],
      where: { deleted_at: null }
    }],
    order: [['start_at', 'ASC']],
    limit: 50
  });
  res.json({
    success: true,
    data: schedules.map((schedule) => ({
      ...schedule.toJSON(),
      minute: {
        id: schedule.minute.id,
        code: schedule.minute.code,
        title: clean(schedule.minute.content?.titulo || schedule.summary, 240)
      }
    }))
  });
});

const isCalendarAuthorizationError = (error) => {
  const code = error?.code;
  const status = Number(error?.response?.status || error?.status || 0);
  const detail = [
    error?.message,
    error?.response?.data?.error,
    error?.response?.data?.error_description
  ].filter(Boolean).join(' ');
  return Number(code) === 401
    || status === 401
    || ['unauthorized_client', 'access_denied', 'invalid_grant'].includes(code)
    || /unauthorized|forbidden|invalid_grant|token has been expired or revoked/i.test(detail);
};

const prepareCalendarError = (error) => {
  if (isCalendarAuthorizationError(error)) {
    error.statusCode = 409;
    error.code = 'CALENDAR_AUTH_REVOKED';
    error.message = 'Google Calendar rechazó o revocó la autorización. Vuelva a conectar la cuenta desde el acta y luego programe la reunión.';
    error.data = { ...(error.data || {}), connection_invalid: true };
    return error;
  }
  if (error.statusCode) return error;
  if (['CALENDAR_NOT_CONFIGURED', 'CALENDAR_OAUTH_NOT_CONFIGURED'].includes(error.code)) error.statusCode = 503;
  else if (error.code === 'CALENDAR_NOT_CONNECTED') error.statusCode = 409;
  else if (['INVALID_CALENDAR_RANGE', 'INVALID_CALENDAR_ORGANIZER'].includes(error.code)) error.statusCode = 422;
  else {
    error.statusCode = 502;
  }
  return error;
};

const persistCalendarConnectionError = async (connection, error) => {
  const prepared = prepareCalendarError(error);
  if (prepared.data?.connection_invalid && connection) {
    await connection.update({
      status: 'revoked',
      last_error: clean(prepared.message, 2000),
      last_used_at: new Date()
    }).catch(() => {});
  }
  return prepared;
};

const calendarAvailability = wrap(async (req, res) => {
  const { minute, organizer } = await loadMinuteForCalendar(req);
  const attendees = normalizeAttendees(req.body.attendees);
  let connection = null;
  try {
    const existing = await DigitalMeetingSchedule.findOne({ where: { minute_id: minute.id } });
    const loadedConnection = await loadCalendarConnection(req.user.id, organizer.email);
    connection = loadedConnection.connection;
    const { connected } = loadedConnection;
    if (!connected) throw Object.assign(new Error('Conecte su cuenta institucional de Google Calendar antes de consultar disponibilidad.'), { code: 'CALENDAR_NOT_CONNECTED' });
    const authClient = createConnectedOAuthClient(connection);
    const availability = await checkAvailability({
      organizerEmail: organizer.email,
      organizerName: organizer.name,
      attendees,
      startAt: req.body.start_at,
      endAt: req.body.end_at,
      ignoreBusyRange: existing?.google_event_id && existing.status !== 'cancelled'
        ? { startAt: existing.start_at, endAt: existing.end_at }
        : null,
      authClient
    });
    await connection.update({ last_used_at: new Date(), last_error: null });
    res.json({ success: true, data: { organizer, availability } });
  } catch (error) {
    throw await persistCalendarConnectionError(connection, error);
  }
});

const calendarSuggestions = wrap(async (req, res) => {
  const { minute, organizer } = await loadMinuteForCalendar(req);
  const { connection, connected } = await loadCalendarConnection(req.user.id, organizer.email);
  if (!connected) throw Object.assign(new Error('Conecte su cuenta institucional de Google Calendar antes de buscar horarios.'), { statusCode: 409 });
  try {
    const existing = await DigitalMeetingSchedule.findOne({ where: { minute_id: minute.id } });
    const suggestions = await findAvailableSlots({
      organizerEmail: organizer.email,
      organizerName: organizer.name,
      attendees: normalizeAttendees(req.body.attendees),
      startAt: req.body.start_at,
      endAt: req.body.end_at,
      days: req.body.days,
      ignoreBusyRange: existing?.google_event_id && existing.status !== 'cancelled'
        ? { startAt: existing.start_at, endAt: existing.end_at }
        : null,
      authClient: createConnectedOAuthClient(connection)
    });
    await connection.update({ last_used_at: new Date(), last_error: null });
    res.json({ success: true, data: suggestions });
  } catch (error) {
    throw await persistCalendarConnectionError(connection, error);
  }
});

const saveCalendarSchedule = wrap(async (req, res) => {
  const { minute, organizer } = await loadMinuteForCalendar(req);
  const summary = clean(req.body.summary, 240);
  const attendees = normalizeAttendees(req.body.attendees);
  if (!summary) throw Object.assign(new Error('Digite el título de la siguiente reunión.'), { statusCode: 422 });
  const requestedStart = new Date(req.body.start_at);
  if (Number.isNaN(requestedStart.getTime()) || requestedStart <= new Date()) {
    throw Object.assign(new Error('La siguiente reunión debe programarse en una fecha y hora futuras.'), { statusCode: 422 });
  }
  const existing = await DigitalMeetingSchedule.findOne({ where: { minute_id: minute.id } });
  const isUpdatingExistingEvent = Boolean(existing?.google_event_id && existing.status !== 'cancelled');
  const { connection, connected } = await loadCalendarConnection(req.user.id, organizer.email);
  if (!connected) throw Object.assign(new Error('Conecte su cuenta institucional de Google Calendar antes de programar la reunión.'), { statusCode: 409 });
  const authClient = createConnectedOAuthClient(connection);
  let availability;
  try {
    availability = await checkAvailability({
      organizerEmail: organizer.email,
      organizerName: organizer.name,
      attendees,
      startAt: req.body.start_at,
      endAt: req.body.end_at,
      ignoreBusyRange: isUpdatingExistingEvent
        ? { startAt: existing.start_at, endAt: existing.end_at }
        : null,
      authClient
    });
  } catch (error) {
    throw await persistCalendarConnectionError(connection, error);
  }
  const busyPeople = availability.filter((person) => person.status === 'busy');
  if (busyPeople.length && req.body.force !== true) {
    const error = Object.assign(new Error('Algunos participantes están ocupados en este horario.'), {
      statusCode: 409,
      data: { availability }
    });
    throw error;
  }

  try {
    const event = await saveCalendarEvent({
      organizerEmail: organizer.email,
      minuteId: minute.id,
      minuteCode: minute.code,
      eventId: isUpdatingExistingEvent ? existing.google_event_id : null,
      summary,
      description: clean(req.body.description || `Seguimiento del acta ${minute.code}.`, 4000),
      location: clean(req.body.location, 500),
      startAt: req.body.start_at,
      endAt: req.body.end_at,
      attendees,
      authClient
    });
    await connection.update({ last_used_at: new Date(), last_error: null });
    const values = {
      organizer_email: organizer.email,
      summary,
      description: clean(req.body.description || `Seguimiento del acta ${minute.code}.`, 4000),
      location: clean(req.body.location, 500),
      start_at: new Date(req.body.start_at),
      end_at: new Date(req.body.end_at),
      timezone: getCalendarConfiguration().timezone,
      attendees,
      google_event_id: event.id,
      google_event_url: event.htmlLink || null,
      status: 'scheduled',
      last_error: null,
      updated_by: req.user.id
    };
    const schedule = existing
      ? await existing.update(values)
      : await DigitalMeetingSchedule.create({ ...values, minute_id: minute.id, created_by: req.user.id });
    res.json({
      success: true,
      message: isUpdatingExistingEvent ? 'La siguiente reunión fue actualizada en Google Calendar.' : 'La siguiente reunión fue programada en Google Calendar.',
      data: { schedule: schedule.toJSON(), availability }
    });
  } catch (error) {
    const prepared = await persistCalendarConnectionError(connection, error);
    // Si se estaba editando una reunión ya creada, el evento anterior sigue
    // vigente en Google aunque la actualización falle. No debemos ocultarlo ni
    // marcarlo como inexistente.
    if (existing) await existing.update({
      status: existing.google_event_id && existing.status !== 'cancelled' ? 'scheduled' : 'error',
      last_error: clean(prepared.message, 2000),
      updated_by: req.user.id
    }).catch(() => {});
    if (prepared.statusCode === 502) prepared.message = `Google Calendar no pudo programar la reunión: ${prepared.message}`;
    throw prepared;
  }
});

const cancelCalendarSchedule = wrap(async (req, res) => {
  const { minute, organizer } = await loadMinuteForCalendar(req);
  const schedule = await DigitalMeetingSchedule.findOne({ where: { minute_id: minute.id } });
  if (!schedule || schedule.status === 'cancelled') {
    throw Object.assign(new Error('Esta reunión ya no está programada.'), { statusCode: 404 });
  }
  const { connection, connected } = await loadCalendarConnection(req.user.id, organizer.email);
  if (!connected) {
    throw Object.assign(new Error('Conecte su cuenta de Google Calendar antes de cancelar la reunión.'), { statusCode: 409 });
  }
  try {
    await cancelCalendarEvent({
      eventId: schedule.google_event_id,
      authClient: createConnectedOAuthClient(connection)
    });
    await schedule.update({ status: 'cancelled', last_error: null, updated_by: req.user.id });
    await connection.update({ last_used_at: new Date(), last_error: null });
    res.json({
      success: true,
      message: 'La reunión fue cancelada en Google Calendar y se notificó a los invitados.',
      data: { id: schedule.id, minute_id: minute.id, status: 'cancelled' }
    });
  } catch (error) {
    await schedule.update({ last_error: clean(error.message, 2000), updated_by: req.user.id }).catch(() => {});
    throw await persistCalendarConnectionError(connection, error);
  }
});

const updateComments = wrap(async (req, res) => {
  const minute = await DigitalMeetingMinute.findByPk(req.params.id, {
    include: [{ model: DigitalMeetingParticipant, as: 'participants' }]
  });
  if (!minute || minute.deleted_at) throw Object.assign(new Error('Acta no encontrada.'), { statusCode: 404 });

  const authorized = await canAccessMinuteFullSignatures(req.user, minute);
  if (!authorized) {
    throw Object.assign(new Error('Solo el responsable de la reunión o el creador del acta pueden registrar comentarios adicionales.'), { statusCode: 403 });
  }

  const rawComments = req.body.comentarios_adicionales;
  const sanitized = Array.isArray(rawComments)
    ? rawComments.map(sanitizeRichText)
    : (rawComments ? [sanitizeRichText(rawComments)] : []);

  minute.content = {
    ...content,
    comentarios_adicionales: sanitized
  };
  minute.changed('content', true);
  await minute.save();

  res.json({
    success: true,
    message: 'Comentarios adicionales guardados correctamente.',
    data: { comentarios_adicionales: minute.content.comentarios_adicionales }
  });
});

module.exports = {
  startArchiveNotifications,
  calendarAvailability,
  calendarSuggestions,
  calendarOAuthCallback,
  confirmAttendance,
  deleteMinute,
  downloadArchivedPdf,
  downloadPdf,
  downloadWord,
  getConfig,
  getCalendarSchedule,
  getAttendanceInvitation,
  listUpcomingCalendarSchedules,
  googleSigningAccess,
  getMinute,
  getNextCouncilMinuteNumber,
  getSigningAccess,
  getStatistics,
  listMeetingLocations,
  listMyMinutes,
  listMinutes,
  lookupEnrolledStudent,
  lookupParticipant,
  searchParticipants,
  reactivateArchivedMinute,
  permanentlyDeleteArchivedMinute,
  publicMinute,
  publish,
  reopenForEditing,
  resendArchivedPendingInvitations,
  resendInvitations,
  restoreAllMinutes,
  restoreMinute,
  saveDraft,
  sendAttendanceInvitations,
  saveCalendarSchedule,
  cancelCalendarSchedule,
  startCalendarConnection,
  disconnectCalendar,
  sendFinalMinute,
  sign,
  updateComments,
  updateConfig,
  _internals: {
    GENERAL_ADMIN_EMAIL,
    buildPrivacyPolicyEmailSection,
    buildSigningInvitationEmail,
    calculateNextCouncilMinuteNumber,
    canManageMinuteCalendar,
    formatDependencyOfficeLocation,
    hasSameParticipantMembership,
    isGeneralAdmin,
    isGestionProcesosRole,
    isMinutePrimaryResponsible,
    isMinuteResponsible,
    minuteThreadSubject,
    minuteRootMessageId,
    minuteParticipantMessageId,
    participantRoleLabel,
    participantIsCouncilAbsent,
    participantRequiresSignature,
    placeResponsibleFirst,
    reconcileMinuteStatus,
    resolveArchiveResponsibleInfo,
    resolveStatisticsActionPermissions,
    resolveSigningAccess,
    resolveCouncilMinuteYear,
    sanitizeRichText
  }
};
