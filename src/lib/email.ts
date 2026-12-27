import { appUrl } from "@/lib/app-url";
import { campusFor } from "@/lib/campuses";

interface SendEmailArgs {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string;
  attachments?: { filename: string; content: Buffer }[];
}

const DEFAULT_SUPPORT_SENDER = "CollegeEvent Team <support@collegeevent.in>";
const DEFAULT_TICKETS_SENDER = "CollegeEvent <tickets@collegeevent.in>";
const DEFAULT_EVENTS_SENDER = "CollegeEvent Events <events@collegeevent.in>";
const DEFAULT_PARTNERSHIPS_SENDER = "CollegeEvent Partnerships <partnerships@collegeevent.in>";

/** Official CollegeEvent transactional sender identities (overridable via env vars). */
export function getEmailSenders() {
  return {
    support: process.env.SUPPORT_EMAIL_FROM || DEFAULT_SUPPORT_SENDER,
    tickets: process.env.TICKETS_EMAIL_FROM || process.env.EMAIL_FROM || DEFAULT_TICKETS_SENDER,
    events: process.env.EVENTS_EMAIL_FROM || DEFAULT_EVENTS_SENDER,
    partnerships: process.env.PARTNERSHIPS_EMAIL_FROM || DEFAULT_PARTNERSHIPS_SENDER,
  };
}

/** Rejects personal Gmail addresses from Reply-To so all replies route to official CollegeEvent inboxes. */
export function resolveReplyTo(customReplyTo?: string): string {
  const candidate = (customReplyTo || process.env.EMAIL_REPLY_TO || "").trim();
  if (!candidate || /@gmail\.com\b/i.test(candidate)) {
    return DEFAULT_SUPPORT_SENDER;
  }
  return candidate;
}

/** "CollegeEvent <tickets@collegeevent.in>" or a bare address -> Brevo's { name, email } sender. */
function parseSender(from: string) {
  const m = from.match(/^\s*(?:"?([^"<]*?)"?\s*)?<([^>]+)>\s*$/);
  return m ? { name: m[1]?.trim() || "CollegeEvent", email: m[2].trim() } : { name: "CollegeEvent", email: from.trim() };
}

/**
 * Sends one transactional email through Brevo (https://developers.brevo.com/reference/sendtransacemail).
 * Needs BREVO_API_KEY and EMAIL_FROM (a sender/domain verified in Brevo); EMAIL_REPLY_TO is optional.
 * Never throws: callers get { success } so a mail problem can't break registration or sign-up.
 */
export async function sendEmail({ to, subject, html, text, from: customFrom, replyTo: customReplyTo, attachments }: SendEmailArgs) {
  const apiKey = process.env.BREVO_API_KEY;
  const from = customFrom || process.env.EMAIL_FROM || DEFAULT_SUPPORT_SENDER;
  const replyTo = resolveReplyTo(customReplyTo);

  if (!apiKey || !from) {
    console.warn(`⚠️ Email skipped (set BREVO_API_KEY and EMAIL_FROM). To: ${to} | Subject: ${subject}`);
    return { success: false, error: "Email is not configured" };
  }

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: parseSender(from),
        replyTo: parseSender(replyTo),
        to: [{ email: to }],
        subject,
        htmlContent: html,
        ...(text ? { textContent: text } : {}),
        ...(attachments?.length ? { attachment: attachments.map((a) => ({ name: a.filename, content: a.content.toString("base64") })) } : {}),
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`Brevo API error: ${res.status} - ${errText}`);
      return { success: false, error: errText };
    }
    return { success: true, data: await res.json() };
  } catch (error) {
    console.error("Brevo delivery failed:", error);
    return { success: false, error };
  }
}

/** Logo chip: white rounded square so a dark logo stays visible on any background (Outlook ignores object-fit, so size by height). */
const logoChip = (src: string, alt: string) =>
  `<span style="display:inline-block;background:#FFFFFF;border:1px solid #E2E6F3;border-radius:10px;padding:4px 6px;vertical-align:middle;margin-right:10px;line-height:0;"><img src="${src}" alt="${alt}" height="30" style="height:30px;width:auto;max-width:64px;border:0;"></span>`;

/**
 * Brand header: [institute logo] Institute name x [CollegeEvent logo] CollegeEvent.
 * No college given (or unknown logo) still reads well: only ours, or initials in place of the institute logo.
 * tone "dark" is for the dark email backdrop (white text), "light" for the paper card.
 */
function brandHeader(college: string | null | undefined, tone: "dark" | "light") {
  const campus = campusFor(college);
  const name = (campus?.name ?? college ?? "").trim();
  const ink = tone === "dark" ? "#FFFFFF" : "#0A1024";
  const word = tone === "dark" ? "#FFFFFF" : "#DC2229";
  let inst = "";
  if (name) {
    const initials = name.split(/\s+/).filter((w) => /^[a-z]/i.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "CE";
    const mark = campus?.logo
      ? logoChip(`${appUrl}${campus.logo}`, esc(name))
      : `<span style="display:inline-block;width:38px;height:38px;line-height:38px;background:#FFFFFF;border:1px solid #E2E6F3;border-radius:10px;color:#DC2229;font-weight:700;font-size:14px;text-align:center;vertical-align:middle;margin-right:10px;">${esc(initials)}</span>`;
    inst = `${mark}<span style="vertical-align:middle;color:${ink};">${esc(name)}</span><span style="vertical-align:middle;color:#DC2229;margin:0 12px;font-weight:700;">&times;</span>`;
  }
  return `${inst}${logoChip(`${appUrl}/logo-mark.png`, "CollegeEvent")}<span style="vertical-align:middle;color:${word};">CollegeEvent</span>`;
}

const emailWrapper = (title: string, content: string, college?: string | null) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      background-color: #0A0A0A;
      color: #FFFFFF;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: 0;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    .card {
      background-color: #F3F5FB;
      border-radius: 20px;
      padding: 36px 28px;
      text-align: center;
    }
    .logo {
      font-size: 24px;
      font-weight: bold;
      color: #DC2229;
      text-decoration: none;
      margin-bottom: 30px;
      display: inline-block;
    }
    h1 {
      font-size: 26px;
      font-weight: 800;
      margin-bottom: 20px;
      color: #0A1024;
    }
    p {
      color: #3A4262;
      font-size: 16px;
      line-height: 1.6;
      margin-bottom: 30px;
    }
    .btn {
      background-color: #DC2229;
      color: #FFFFFF;
      font-weight: bold;
      text-decoration: none;
      padding: 16px 32px;
      border-radius: 12px;
      display: inline-block;
      font-size: 16px;
    }
    .footer {
      margin-top: 40px;
      color: #7A7A7A;
      font-size: 12px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="card">
      <div style="margin-bottom:26px;font-size:17px;font-weight:700;line-height:1.3;">${brandHeader(college, "light")}</div>
      <h1>${title}</h1>
      ${content}
    </div>
    <div class="footer">
      &copy; 2026 CollegeEvent. All rights reserved.
    </div>
  </div>
</body>
</html>
`;

export async function sendVerificationEmail(to: string, url: string) {
  const content = `
    <p>Welcome to CollegeEvent! Verify your email address to activate your account and start discovering amazing events.</p>
    <a href="${url}" class="btn" style="color: #FFFFFF;">Verify Email Address</a>
    <p style="margin-top: 30px; font-size: 14px; color: #555555;">This link will expire in 24 hours.</p>
  `;
  return sendEmail({
    to,
    subject: "Verify your email address - CollegeEvent",
    html: emailWrapper("Verify Your Email", content),
    from: getEmailSenders().support,
  });
}

/** Invite for a team member: who invited them, to which college, with which access, and the accept link. */
export async function sendTeamInviteEmail({ to, inviterName, college, roleLabel, roleSummary, url }: { to: string; inviterName: string; college: string; roleLabel: string; roleSummary: string; url: string }) {
  const content = `
    <p><strong>${esc(inviterName)}</strong> invited you to help run events for <strong>${esc(college)}</strong> on CollegeEvent.</p>
    <p style="margin-bottom:12px;">Your access: <strong>${esc(roleLabel)}</strong></p>
    <p style="font-size:14px;margin-top:0;">${esc(roleSummary)}</p>
    <a href="${esc(url)}" class="btn" style="color: #FFFFFF;">Accept invitation</a>
    <p style="margin-top: 30px; font-size: 14px; color: #555555;">This link works for 7 days. If you weren't expecting this invitation, you can ignore this email and nothing will happen.</p>
  `;
  return sendEmail({
    to,
    subject: `${inviterName} invited you to ${college} on CollegeEvent`,
    html: emailWrapper("You're invited", content, college),
    text: `${inviterName} invited you to help run events for ${college} on CollegeEvent (access: ${roleLabel}). Accept here: ${url} . The link works for 7 days.`,
    from: getEmailSenders().events,
  });
}

/** A super admin's answer to a homepage contact inquiry. Replies to this email land in support@collegeevent.in. */
export async function sendInquiryReplyEmail({ to, name, subject, reply, original }: { to: string; name: string; subject: string; reply: string; original: string }) {
  const content = `
    <p>Hi ${esc(name)},</p>
    <div style="white-space:pre-wrap;margin:0 0 24px;">${esc(reply)}</div>
    <p style="font-size:13px;color:#555555;margin:0 0 6px;">Your message to us:</p>
    <blockquote style="margin:0;padding:10px 14px;border-left:3px solid #E2E6F3;color:#555555;font-size:14px;white-space:pre-wrap;">${esc(original)}</blockquote>
  `;
  return sendEmail({
    to,
    subject: `Re: ${subject}`,
    html: emailWrapper("We replied to your message", content),
    text: `Hi ${name},\n\n${reply}\n\n--- Your message to us ---\n${original}`,
    from: getEmailSenders().support,
  });
}

/** The 4-digit code people enter to prove they own the email they are signing up with. */
export async function sendSignupCodeEmail(to: string, code: string) {
  const content = `
    <p>Use this code to verify your email and finish creating your account.</p>
    <div style="display:inline-block;background:#FFFFFF;border:1px solid #E2E6F3;border-radius:14px;padding:16px 28px;font-size:38px;font-weight:800;letter-spacing:12px;color:#0A1024;margin-bottom:24px;">${esc(code)}</div>
    <p style="font-size:14px;color:#555555;">It works once and expires in 10 minutes. If you didn't request it, you can ignore this email.</p>
  `;
  return sendEmail({
    to,
    subject: `${code} is your CollegeEvent verification code`,
    html: emailWrapper("Verify your email", content),
    text: `Your CollegeEvent verification code is ${code}. It works once and expires in 10 minutes.`,
    from: getEmailSenders().support,
  });
}

export async function sendPasswordResetEmail(to: string, url: string) {
  const content = `
    <p>You requested a password reset for your CollegeEvent account. Click the button below to set a new password.</p>
    <a href="${url}" class="btn" style="color: #FFFFFF;">Reset Password</a>
    <p style="margin-top: 30px; font-size: 14px; color: #555555;">If you did not request this, you can safely ignore this email.</p>
  `;
  return sendEmail({
    to,
    subject: "Reset your password - CollegeEvent",
    html: emailWrapper("Reset Your Password", content),
    from: getEmailSenders().support,
  });
}

const firstName = (name?: string | null) => (name ?? "").trim().split(/\s+/)[0] || "there";

const WELCOME_SUBJECT = "You're in! Welcome to CollegeEvent 🎉";
const COLLEGEEVENT_URL = "https://collegeevent.in/";
const WHATSAPP_COMMUNITY_URL = "https://chat.whatsapp.com/E0tj3teiSa078GAKG4ZldF";
const INSTAGRAM_URL = "https://www.instagram.com/college.event.in?jplx=d3psZjB4azY4MXMx";

/** Builds the welcome email using the existing CollegeEvent emailWrapper (logo, header, footer) with the updated body. */
export function buildWelcomeEmail(name?: string | null, college?: string | null) {
  const rawFirst = firstName(name);
  const first = esc(rawFirst);

  const content = `
    <p style="margin:0 0 14px;">Welcome to <strong>CollegeEvent!</strong> We're super happy to have you here.</p>
    <p style="margin:0 0 14px;">College life is full of opportunities, and we don't want you to miss any of them!</p>
    <p style="margin:0 0 24px;">From exciting fests and hackathons to workshops and competitions, your next experience is just a click away.</p>

    <div style="background:#FFFFFF;border:1px solid #E2E6F3;border-radius:14px;padding:20px 22px;margin:0 auto 24px;text-align:left;max-width:460px;">
      <p style="margin:0 0 12px;font-size:15px;font-weight:700;color:#0A1024;">Here's what you can do:</p>
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
        <tr><td style="padding:5px 0;font-size:15px;line-height:1.5;color:#0A1024;">🔍 Discover exciting college events.</td></tr>
        <tr><td style="padding:5px 0;font-size:15px;line-height:1.5;color:#0A1024;">🎟️ Register and get your QR tickets.</td></tr>
        <tr><td style="padding:5px 0;font-size:15px;line-height:1.5;color:#0A1024;">🚀 Explore opportunities and grow.</td></tr>
      </table>
    </div>

    <div style="margin:0 0 28px;">
      <a href="${COLLEGEEVENT_URL}" class="btn" style="color:#FFFFFF;">EXPLORE EVENTS</a>
    </div>

    <div style="background:#FFFFFF;border:1px solid #E2E6F3;border-radius:14px;padding:20px 22px;margin:0 auto 16px;text-align:left;max-width:460px;">
      <p style="margin:0 0 6px;font-size:15px;font-weight:800;color:#0A1024;">💬 Let's stay connected!</p>
      <p style="margin:0 0 14px;font-size:14px;line-height:1.55;color:#3A4262;">Join our WhatsApp Community for the latest event updates, exciting opportunities and announcements.</p>
      <a href="${WHATSAPP_COMMUNITY_URL}" style="display:inline-block;background:#25D366;color:#052E16;font-size:13.5px;font-weight:800;text-decoration:none;padding:11px 18px;border-radius:10px;">👉 JOIN OUR WHATSAPP COMMUNITY</a>
    </div>

    <div style="background:#FFFFFF;border:1px solid #E2E6F3;border-radius:14px;padding:20px 22px;margin:0 auto 26px;text-align:left;max-width:460px;">
      <p style="margin:0 0 6px;font-size:15px;font-weight:800;color:#0A1024;">📸 Follow us on Instagram</p>
      <p style="margin:0 0 14px;font-size:14px;line-height:1.55;color:#3A4262;">Get event updates, exciting announcements and a glimpse of what's happening in the student community.</p>
      <a href="${INSTAGRAM_URL}" style="display:inline-block;background:#DC2229;color:#FFFFFF;font-size:13.5px;font-weight:800;text-decoration:none;padding:11px 18px;border-radius:10px;">👉 FOLLOW @college.event.in</a>
    </div>

    <p style="margin:0 0 12px;font-size:14.5px;color:#3A4262;">Know a friend who shouldn't miss out? Share CollegeEvent with them too!</p>
    <p style="margin:0 0 18px;font-size:15px;font-weight:600;color:#0A1024;">We're just getting started. Let's make college life more exciting, together. ❤️</p>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#0A1024;">
      <strong>Team CollegeEvent</strong><br>
      🌐 <a href="${COLLEGEEVENT_URL}" style="color:#DC2229;font-weight:600;text-decoration:none;">${COLLEGEEVENT_URL}</a>
    </p>
  `;

  const text = [
    `Hey ${rawFirst}!`,
    "",
    "Welcome to CollegeEvent! We're super happy to have you here.",
    "",
    "College life is full of opportunities, and we don't want you to miss any of them!",
    "",
    "From exciting fests and hackathons to workshops and competitions, your next experience is just a click away.",
    "",
    "Here's what you can do:",
    "- Discover exciting college events.",
    "- Register and get your QR tickets.",
    "- Explore opportunities and grow.",
    "",
    `EXPLORE EVENTS: ${COLLEGEEVENT_URL}`,
    "",
    "Let's stay connected!",
    "Join our WhatsApp Community for the latest event updates, exciting opportunities and announcements.",
    `JOIN OUR WHATSAPP COMMUNITY: ${WHATSAPP_COMMUNITY_URL}`,
    "",
    "Follow us on Instagram",
    "Get event updates, exciting announcements and a glimpse of what's happening in the student community.",
    `FOLLOW @college.event.in: ${INSTAGRAM_URL}`,
    "",
    "Know a friend who shouldn't miss out? Share CollegeEvent with them too!",
    "",
    "We're just getting started. Let's make college life more exciting, together.",
    "",
    "Team CollegeEvent",
    COLLEGEEVENT_URL,
    "",
    "© 2026 CollegeEvent. All rights reserved.",
  ].join("\n");

  return {
    subject: WELCOME_SUBJECT,
    html: emailWrapper(`Hey ${first}!`, content, college),
    text,
  };
}

/** Numbered how-it-works list (a real sequence), inline-styled for email clients. */
const steps = (items: string[]) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 28px;text-align:left;max-width:440px;">${items
    .map(
      (t, i) => `<tr>
        <td style="vertical-align:top;padding:6px 14px 6px 0;"><span style="display:inline-block;width:26px;height:26px;line-height:26px;border-radius:13px;background:#DC2229;color:#FFFFFF;font-weight:700;font-size:13px;text-align:center;">${i + 1}</span></td>
        <td style="padding:6px 0;font-size:15px;line-height:1.5;color:#0A1024;">${t}</td>
      </tr>`
    )
    .join("")}</table>`;

/** Welcome email for newly registered users (Google OAuth & student sign-up). */
export async function sendWelcomeEmail(to: string, name?: string | null, college?: string | null) {
  const { subject, html, text } = buildWelcomeEmail(name, college);
  return sendEmail({
    to,
    subject,
    html,
    text,
    from: process.env.WELCOME_EMAIL_FROM || getEmailSenders().support,
    replyTo: getEmailSenders().support,
  });
}

export function dashboardPathForRole(role?: string | null): string {
  if (role === "ORGANIZER") return "/admin";
  if (role === "SUPER_ADMIN") return "/superadmin";
  return "/dashboard";
}

/** Builds the congratulatory login/welcome-back email using the original CollegeEvent emailWrapper. */
export function buildLoginWelcomeEmail({
  name,
  role,
  college,
}: {
  name?: string | null;
  role?: string | null;
  college?: string | null;
}) {
  const rawFirst = firstName(name);
  const first = esc(rawFirst);
  const dashboardUrl = `${appUrl}${dashboardPathForRole(role)}`;
  const eventsUrl = `${appUrl}/events`;

  const content = `
    <p style="margin:0 0 14px;">Congratulations on successfully logging in! We're glad to have you back on <strong>CollegeEvent</strong>.</p>
    <p style="margin:0 0 24px;">Explore upcoming college events, hackathons, competitions, workshops, and campus opportunities waiting for you.</p>

    <div style="background:#FFFFFF;border:1px solid #E2E6F3;border-radius:14px;padding:20px 22px;margin:0 auto 24px;text-align:left;max-width:460px;">
      <p style="margin:0 0 12px;font-size:15px;font-weight:700;color:#0A1024;">Ready when you are:</p>
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
        <tr><td style="padding:5px 0;font-size:15px;line-height:1.5;color:#0A1024;">🔍 Discover fests, hackathons &amp; workshops across campuses.</td></tr>
        <tr><td style="padding:5px 0;font-size:15px;line-height:1.5;color:#0A1024;">🎟️ Access your registrations &amp; instant QR passes.</td></tr>
        <tr><td style="padding:5px 0;font-size:15px;line-height:1.5;color:#0A1024;">🚀 Join competitions and unlock new opportunities.</td></tr>
      </table>
    </div>

    <div style="margin:0 0 18px;">
      <a href="${esc(dashboardUrl)}" class="btn" style="background-color:#DC2229;color:#FFFFFF;font-weight:bold;text-decoration:none;padding:16px 32px;border-radius:12px;display:inline-block;font-size:16px;">Go to Your Dashboard</a>
    </div>

    <p style="margin:0 0 24px;font-size:14px;color:#3A4262;">
      Or <a href="${esc(eventsUrl)}" style="color:#DC2229;font-weight:600;text-decoration:none;">browse live events &rarr;</a>
    </p>

    <p style="margin:0;font-size:15px;line-height:1.6;color:#0A1024;">
      <strong>CollegeEvent Team</strong><br>
      <a href="${COLLEGEEVENT_URL}" style="color:#DC2229;font-weight:600;text-decoration:none;">${COLLEGEEVENT_URL}</a>
    </p>
  `;

  const text = [
    `Welcome back, ${rawFirst}!`,
    "",
    "Congratulations on successfully logging in! We're glad to have you back on CollegeEvent.",
    "",
    "Explore upcoming college events, hackathons, competitions, workshops, and campus opportunities waiting for you.",
    "",
    `Go to Your Dashboard: ${dashboardUrl}`,
    `Browse Live Events: ${eventsUrl}`,
    "",
    "CollegeEvent Team",
    COLLEGEEVENT_URL,
    "",
    "© 2026 CollegeEvent. All rights reserved.",
  ].join("\n");

  return {
    subject: `Welcome back to CollegeEvent, ${rawFirst}! 🎉`,
    html: emailWrapper(`Welcome back, ${first}!`, content, college),
    text,
  };
}

/** Resolves the official CollegeEvent Team sender for login emails without hardcoding credentials. */
export function resolveLoginEmailSender(): string {
  if (process.env.LOGIN_EMAIL_FROM) return process.env.LOGIN_EMAIL_FROM;
  const configured = process.env.EMAIL_FROM;
  if (configured) {
    const { email } = parseSender(configured);
    if (email.toLowerCase().endsWith("@collegeevent.in")) {
      return "CollegeEvent Team <support@collegeevent.in>";
    }
    return `CollegeEvent Team <${email}>`;
  }
  return "CollegeEvent Team <support@collegeevent.in>";
}

/** Sends the congratulatory login/welcome-back email via the configured Brevo transactional provider. */
export async function sendLoginWelcomeEmail({
  to,
  name,
  role,
  college,
}: {
  to: string;
  name?: string | null;
  role?: string | null;
  college?: string | null;
}) {
  const { subject, html, text } = buildLoginWelcomeEmail({ name, role, college });
  return sendEmail({
    to,
    subject,
    html,
    text,
    from: resolveLoginEmailSender(),
  });
}

/** Congratulations for a new organizer: names their college, role and department, and the first steps as an organizer. */
export async function sendOrganizerWelcomeEmail({
  to,
  name,
  college,
  department,
  position,
}: {
  to: string;
  name: string;
  college: string;
  department?: string | null;
  position?: string | null;
}) {
  const first = esc(firstName(name));
  const role = [position, department].filter(Boolean).map((v) => esc(v as string)).join(", ");
  const campus = campusFor(college);
  const content = `
    <p style="margin-bottom:22px;">Thank you for choosing CollegeEvent to host events for <strong>${esc(college)}</strong>${role ? ` (${role})` : ""}. Your organizer account is live and ready to use.</p>
    ${steps([
      "<strong>Create your first event.</strong> Add the title, date, venue, capacity and any questions you want to ask.",
      "<strong>Publish it.</strong> It appears on CollegeEvent and your college page, and students can register right away.",
      "<strong>Check guests in.</strong> Scan the QR on each student's ticket at the gate from your console.",
    ])}
    <a href="${appUrl}/admin" class="btn" style="color: #FFFFFF;">Open organizer console</a>
    ${campus ? `<p style="margin:26px 0 0;font-size:14px;">Your college page: <a href="${appUrl}/colleges/${campus.slug}" style="color:#DC2229;font-weight:600;">${esc(campus.name)}</a></p>` : ""}
  `;
  return sendEmail({
    to,
    subject: `Congratulations, ${firstName(name)}! Your organizer account is live`,
    html: emailWrapper(`Congratulations, ${first}! 🎉`, content, college),
    text: `Congratulations, ${firstName(name)}!\n\nYour organizer account for ${college} is live. Create your first event: ${appUrl}/admin\nThank you for choosing CollegeEvent.`,
    from: getEmailSenders().support,
  });
}

export async function sendOrganizerApprovedEmail(to: string, name: string) {
  const content = `
    <p>Hello ${name}, your event organizer account has been approved by the platform administrators! You can now log in and start publishing events for your institution.</p>
    <a href="${appUrl}/login" class="btn" style="color: #FFFFFF;">Login to Admin Panel</a>
  `;
  return sendEmail({
    to,
    subject: "Account Approved - CollegeEvent Organizer",
    html: emailWrapper("Your Account has been Approved!", content),
    from: getEmailSenders().support,
  });
}

export async function sendOrganizerRejectedEmail(to: string, name: string) {
  const content = `
    <p>Hello ${name}, we regret to inform you that your event organizer application has been declined after administrative review. Please ensure your official ID or club authorization document is valid and try signing up again.</p>
    <p style="color: #FF4B33; font-weight: bold; margin-top: 20px;">Reason: Official documentation verification failed.</p>
  `;
  return sendEmail({
    to,
    subject: "Application Status - CollegeEvent Organizer",
    html: emailWrapper("Application Declined", content),
    from: getEmailSenders().support,
  });
}

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export interface TicketEmailArgs {
  to: string;
  studentName: string;
  eventTitle: string;
  eventDate: Date;
  venue: string;
  college?: string | null;
  organizerName?: string | null;
  category?: string | null;
  teamName?: string | null;
  ticketId: string;
  ticketNumber: string;
  verificationToken: string;
}

/** Registration confirmation with the event details and the entry QR (shown from /api/ticket-qr, and attached as a file). */
export async function sendTicketConfirmationEmail(a: TicketEmailArgs) {
  const tz = "Asia/Kolkata";
  const day = a.eventDate.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: tz });
  const time = a.eventDate.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: tz }).toUpperCase();
  const first = a.studentName.trim().split(/\s+/)[0] || "there";
  const ticketUrl = `${appUrl}/dashboard/tickets`;
  const qrUrl = `${appUrl}/api/ticket-qr?id=${encodeURIComponent(a.ticketId)}&t=${encodeURIComponent(a.verificationToken)}`;
  const hostedBy = [a.college, a.organizerName].filter(Boolean).join(", ");

  const rows: [string, string][] = [
    ["Date", day],
    ["Time", `${time} IST`],
    ["Venue", a.venue],
    ...(hostedBy ? ([["Hosted by", hostedBy]] as [string, string][]) : []),
    ...(a.category ? ([["Category", a.category]] as [string, string][]) : []),
    ...(a.teamName ? ([["Team", a.teamName]] as [string, string][]) : []),
  ];
  const detailRows = rows
    .map(
      ([k, v]) => `<tr>
        <td style="padding:8px 16px 8px 0;font-size:13px;color:#5A6382;white-space:nowrap;vertical-align:top;">${esc(k)}</td>
        <td style="padding:8px 0;font-size:15px;color:#0A1024;font-weight:600;">${esc(v)}</td>
      </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0A0A0A;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">You're registered for ${esc(a.eventTitle)}. Your entry QR is inside.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0A0A0A;"><tr><td align="center" style="padding:32px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
      <tr><td style="padding:0 4px 20px;color:#FFFFFF;font-size:15px;font-weight:700;line-height:1.5;">${brandHeader(a.college, "dark")}</td></tr>
      <tr><td style="background:#F3F5FB;border-radius:20px;padding:32px 28px;">
        <p style="margin:0 0 6px;font-size:14px;color:#5A6382;">You're in, ${esc(first)}!</p>
        <h1 style="margin:0 0 20px;font-size:26px;line-height:1.25;color:#0A1024;">${esc(a.eventTitle)}</h1>
        <table role="presentation" cellpadding="0" cellspacing="0" style="border-top:1px solid #D9DEEE;width:100%;">${detailRows}</table>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;"><tr><td align="center" style="background:#FFFFFF;border:1px dashed #B7BFD8;border-radius:16px;padding:22px 16px;">
          <img src="${qrUrl}" width="220" height="220" alt="Entry QR code for ${esc(a.ticketNumber)}" style="display:block;margin:0 auto;border:0;">
          <p style="margin:14px 0 2px;font-size:12px;color:#5A6382;">Show this QR at the entry gate</p>
          <p style="margin:0;font-family:'SFMono-Regular',Menlo,Consolas,monospace;font-size:18px;font-weight:700;color:#DC2229;letter-spacing:1px;">${esc(a.ticketNumber)}</p>
        </td></tr></table>

        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px auto 0;"><tr><td style="background:#DC2229;border-radius:12px;">
          <a href="${ticketUrl}" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:700;color:#FFFFFF;text-decoration:none;">View your ticket</a>
        </td></tr></table>
        <p style="margin:18px 0 0;text-align:center;font-size:12px;color:#5A6382;">Your PDF ticket is attached, with the same QR. You can also open it any time in your CollegeEvent dashboard.</p>
      </td></tr>
      <tr><td style="padding:20px 4px 0;text-align:center;font-size:12px;color:#7A7A7A;">&copy; ${new Date().getFullYear()} CollegeEvent. Keep this email, it is your entry pass.</td></tr>
    </table>
  </td></tr></table>
</body></html>`;

  const text = `You're in, ${first}!\n\n${a.eventTitle}\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nTicket number: ${a.ticketNumber}\nOpen your QR ticket: ${ticketUrl}\n\nCollegeEvent`;

  // PDF ticket with both logos + QR attached. If the PDF can't be built for any reason, fall back to the plain QR image so the email still carries a scannable ticket.
  let attachments: { filename: string; content: Buffer }[];
  try {
    const { generateTicketPdf } = await import("@/lib/ticket-pdf");
    attachments = [{ filename: `ticket-${a.ticketNumber}.pdf`, content: await generateTicketPdf({ ...a, studentName: a.studentName }) }];
  } catch (err) {
    console.error("Ticket PDF failed, attaching QR image instead:", err);
    const { generateQRCodePng } = await import("@/lib/ticket-generator");
    attachments = [{ filename: `ticket-${a.ticketNumber}.png`, content: await generateQRCodePng(a.ticketId, a.verificationToken) }];
  }
  return sendEmail({
    to: a.to,
    subject: `You're registered: ${a.eventTitle}`,
    html,
    text,
    from: getEmailSenders().tickets,
    attachments,
  });
}

export async function sendCertificateIssuedEmail({
  to,
  studentName,
  eventTitle,
}: {
  to: string;
  studentName: string;
  eventTitle: string;
}) {
  const content = `
    <p>Dear ${studentName}, thank you for attending <strong>${eventTitle}</strong>! Your official Certificate of Participation has been generated and issued.</p>
    <a href="${appUrl}/dashboard/events" class="btn" style="color: #FFFFFF;">View & Download Certificate</a>
  `;
  return sendEmail({
    to,
    subject: `Certificate Issued: ${eventTitle} - CollegeEvent`,
    html: emailWrapper("Participation Certificate Issued 🏆", content),
    from: getEmailSenders().events,
  });
}

