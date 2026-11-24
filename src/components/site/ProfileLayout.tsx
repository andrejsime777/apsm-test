import Icon from "../Icon";

export type ProfileTemplate = "classic" | "gradient" | "dark" | "minimal" | "bold";

export type ProfileData = {
  slug: string;
  businessName: string;
  fullName?: string | null;
  jobTitle?: string | null;
  companyName?: string | null;
  tagline?: string | null;
  bio?: string | null;
  logoUrl?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  tiktok?: string | null;
  linkedin?: string | null;
  whatsapp?: string | null;
  viber?: string | null;
  themeColor?: string | null;
  template?: string | null;
};

export const templateOptions: Array<{ id: ProfileTemplate; label: string; hint: string }> = [
  { id: "classic", label: "Класичен", hint: "Светол, чист" },
  { id: "gradient", label: "Градиент", hint: "Мек преливен" },
  { id: "dark", label: "Темен", hint: "Премиум ноќен" },
  { id: "minimal", label: "Минимал", hint: "Тенки линии" },
  { id: "bold", label: "Bold", hint: "Силен брендиран" },
];

type Skin = {
  page: React.CSSProperties;
  card: React.CSSProperties;
  header: React.CSSProperties;
  text: string;
  muted: string;
  link: React.CSSProperties;
  ring: string;
};

export function getSkin(template: ProfileTemplate, accent: string): Skin {
  switch (template) {
    case "gradient":
      return {
        page: { background: `linear-gradient(160deg, ${accent}22, #ffffff 45%, ${accent}18)` },
        card: { background: "rgba(255,255,255,0.85)", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.7)", boxShadow: "0 24px 60px rgba(39,40,41,0.12)" },
        header: { background: `linear-gradient(135deg, ${accent}, ${accent}aa)`, height: 120 },
        text: "#272829",
        muted: "#54595F",
        link: { background: "#fff", border: "1px solid #eae4de", color: "#272829" },
        ring: "#fff",
      };
    case "dark":
      return {
        page: { background: "#1c1d1e" },
        card: { background: "#272829", border: "1px solid rgba(255,255,255,0.09)", boxShadow: "0 24px 60px rgba(0,0,0,0.45)" },
        header: { background: `linear-gradient(135deg, ${accent}, #1c1d1e)`, height: 110 },
        text: "#ffffff",
        muted: "rgba(255,255,255,0.65)",
        link: { background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.14)", color: "#fff" },
        ring: "#272829",
      };
    case "minimal":
      return {
        page: { background: "#ffffff" },
        card: { background: "#fff", border: "1px solid #eae4de", boxShadow: "none" },
        header: { background: "transparent", height: 40 },
        text: "#272829",
        muted: "#7A7A7A",
        link: { background: "#fff", border: "1px solid #eae4de", color: "#272829" },
        ring: "#fff",
      };
    case "bold":
      return {
        page: { background: accent },
        card: { background: "#fff", border: "none", boxShadow: "0 30px 70px rgba(0,0,0,0.25)" },
        header: { background: "#272829", height: 130 },
        text: "#272829",
        muted: "#54595F",
        link: { background: "#272829", border: "1px solid #272829", color: "#fff" },
        ring: "#fff",
      };
    default:
      return {
        page: { background: "#faf7f3" },
        card: { background: "#fff", border: "1px solid #eae4de", boxShadow: "0 20px 50px rgba(39,40,41,0.10)" },
        header: { background: `linear-gradient(135deg, ${accent}, ${accent}bb)`, height: 110 },
        text: "#272829",
        muted: "#54595F",
        link: { background: "#fff", border: "1px solid #eae4de", color: "#272829" },
        ring: "#fff",
      };
  }
}

function normalize(kind: string, v: string) {
  const val = v.trim();
  switch (kind) {
    case "phone":
      return `tel:${val.replace(/\s/g, "")}`;
    case "email":
      return `mailto:${val}`;
    case "whatsapp":
      return `https://wa.me/${val.replace(/[^0-9]/g, "")}`;
    case "viber":
      return `viber://chat?number=${val.replace(/[^0-9+]/g, "")}`;
    case "instagram":
      return val.startsWith("http") ? val : `https://instagram.com/${val.replace(/^@/, "")}`;
    case "facebook":
      return val.startsWith("http") ? val : `https://facebook.com/${val}`;
    case "tiktok":
      return val.startsWith("http") ? val : `https://tiktok.com/@${val.replace(/^@/, "")}`;
    case "linkedin":
      return val.startsWith("http") ? val : `https://linkedin.com/in/${val}`;
    default:
      return val.startsWith("http") ? val : `https://${val}`;
  }
}

/**
 * ONE layout for every template — only the skin (colors/shape) changes:
 * circular avatar → name → job title · company → bio → links → save contact.
 */
export default function ProfileLayout({
  data,
  preview = false,
}: {
  data: ProfileData;
  preview?: boolean;
}) {
  const accent = data.themeColor || "#F66A2D";
  const template = (data.template as ProfileTemplate) || "classic";
  const skin = getSkin(template, accent);
  const displayName = data.fullName || data.businessName;
  const initials = displayName.trim().slice(0, 1).toUpperCase();

  const links: Array<{ kind: string; icon: string; label: string; value: string }> = [
    { kind: "phone", icon: "phone", label: "Телефон", value: data.phone || "" },
    { kind: "email", icon: "mail", label: "Е-маил", value: data.email || "" },
    { kind: "website", icon: "arrow", label: "Веб сајт", value: data.website || "" },
    { kind: "whatsapp", icon: "phone", label: "WhatsApp", value: data.whatsapp || "" },
    { kind: "viber", icon: "phone", label: "Viber", value: data.viber || "" },
    { kind: "instagram", icon: "instagram", label: "Instagram", value: data.instagram || "" },
    { kind: "facebook", icon: "facebook", label: "Facebook", value: data.facebook || "" },
    { kind: "tiktok", icon: "grid", label: "TikTok", value: data.tiktok || "" },
    { kind: "linkedin", icon: "briefcase", label: "LinkedIn", value: data.linkedin || "" },
  ].filter((l) => l.value);

  const subtitle = [data.jobTitle, data.companyName].filter(Boolean).join(" · ");

  return (
    <div style={{ ...skin.page, minHeight: preview ? undefined : "100vh", padding: preview ? 0 : "40px 16px" }}>
      <div
        className="mx-auto overflow-hidden"
        style={{ ...skin.card, maxWidth: 460, borderRadius: 28 }}
      >
        {/* Header band */}
        <div style={skin.header} />

        <div style={{ padding: "0 24px 28px", marginTop: -46, textAlign: "center" }}>
          {/* Circular profile picture */}
          <div
            className="mx-auto flex items-center justify-center overflow-hidden"
            style={{
              width: 92,
              height: 92,
              borderRadius: "50%",
              border: `4px solid ${skin.ring}`,
              background: data.logoUrl ? "#fff" : accent,
              color: "#fff",
              fontSize: 34,
              fontWeight: 800,
              fontFamily: "var(--font-heading)",
            }}
          >
            {data.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.logoUrl} alt={displayName} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              initials
            )}
          </div>

          {/* Name + surname */}
          <h1
            style={{ color: skin.text, fontFamily: "var(--font-heading)", fontWeight: 800, fontSize: 24, marginTop: 14, lineHeight: 1.2 }}
          >
            {displayName}
          </h1>

          {/* Job title + company */}
          {subtitle && (
            <p style={{ color: accent, fontWeight: 600, fontSize: 13.5, marginTop: 4 }}>{subtitle}</p>
          )}
          {data.tagline && (
            <p style={{ color: skin.muted, fontSize: 13, marginTop: 4 }}>{data.tagline}</p>
          )}

          {/* Bio */}
          {data.bio && (
            <p style={{ color: skin.muted, fontSize: 13.5, lineHeight: 1.65, marginTop: 14 }}>{data.bio}</p>
          )}

          {/* Links */}
          {links.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 22 }}>
              {links.map((l) => (
                <a
                  key={l.kind}
                  href={preview ? undefined : normalize(l.kind, l.value)}
                  target={preview ? undefined : "_blank"}
                  rel="noreferrer"
                  style={{
                    ...skin.link,
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 16px",
                    borderRadius: 14,
                    fontSize: 13.5,
                    fontWeight: 600,
                    textAlign: "left",
                    transition: "transform .2s ease",
                  }}
                >
                  <span
                    className="flex items-center justify-center shrink-0"
                    style={{ width: 30, height: 30, borderRadius: 9, background: `${accent}22`, color: accent }}
                  >
                    <Icon name={l.icon} size={15} />
                  </span>
                  <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {l.value}
                  </span>
                </a>
              ))}
            </div>
          )}

          {/* Save contact */}
          <a
            href={preview ? undefined : `/api/site/${data.slug}/vcard`}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              marginTop: 22,
              padding: "14px 20px",
              borderRadius: 999,
              background: accent,
              color: "#fff",
              fontWeight: 700,
              fontSize: 14,
            }}
          >
            <Icon name="save" size={16} /> Зачувај контакт
          </a>

          <p style={{ color: skin.muted, fontSize: 10.5, marginTop: 16, opacity: 0.8 }}>
            Powered by APS-M · aps-m.net
          </p>
        </div>
      </div>
    </div>
  );
}
