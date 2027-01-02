"use client";

import { useState } from "react";
import { ArrowUpRight, Calendar, Check, Clock, Loader2, Mail, MessageSquare, Ticket, Users } from "lucide-react";
import { toast } from "sonner";
import { submitInquiry } from "@/actions/inquiries";
import { OFFICIAL_EMAILS, type OfficialEmail } from "@/lib/contact-emails";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

const CATEGORY_ICONS: Record<OfficialEmail["key"], typeof Mail> = {
  support: Mail,
  partnerships: Users,
  events: Calendar,
  tickets: Ticket,
  contact: MessageSquare,
};

export function ContactSection() {
  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    subject: string;
    message: string;
    website?: string;
  }>({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [selectedCategory, setSelectedCategory] = useState<OfficialEmail["key"]>("contact");
  const [status, setStatus] = useState<"idle" | "success" | "loading" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeCategory = OFFICIAL_EMAILS.find((item) => item.key === selectedCategory) ?? OFFICIAL_EMAILS[OFFICIAL_EMAILS.length - 1];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg(null);

    try {
      const res = await submitInquiry(formData);
      if (res.error) {
        setStatus("error");
        setErrorMsg(res.error);
        toast.error(res.error);
        return;
      }
      setStatus("success");
      setFormData({ name: "", email: "", subject: "", message: "" });
      toast.success("Message sent! We'll get back to you soon.");
      setTimeout(() => setStatus("idle"), 4000);
    } catch {
      const msg = "Could not send your inquiry right now. Please try again.";
      setStatus("error");
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const contactInfo = [
    ...OFFICIAL_EMAILS.map((item) => ({
      label: item.label,
      value: item.email,
      href: `mailto:${item.email}`,
      icon: CATEGORY_ICONS[item.key],
    })),
    {
      label: "Instagram",
      value: "@college.event.in",
      href: "https://www.instagram.com/college.event.in?cnvx=d3psZjB4azY4MXMx",
      icon: InstagramIcon,
    },
    {
      label: "LinkedIn",
      value: "CollegeEvent",
      href: "https://www.linkedin.com/company/collage-event/posts/?feedView=all",
      icon: LinkedinIcon,
    },
    {
      label: "Typical response",
      value: "Within 24 hours",
      icon: Clock,
    },
  ];

  return (
    <section id="contact" className="overflow-hidden py-12 sm:py-16 bg-[var(--color-background)] border-t border-[var(--color-border)]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-10">
        <div className="mb-8">
          <h2 className="text-[clamp(26px,3.6vw,40px)]">Help &amp; Partnerships</h2>
          <p className="mt-2 text-[15px] sm:text-[17px] text-[var(--color-text-muted)] max-w-2xl">
            Need help with a registration or want to bring your college fest onboard? Reach us directly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-6 sm:gap-8 items-start">
          {/* Grouped Support Channels Card */}
          <div className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] divide-y divide-[var(--color-border)] overflow-hidden">
            {contactInfo.map((info) => {
              const Icon = info.icon;
              const inner = (
                <div className="flex items-center gap-4 px-5 py-4">
                  <div className="w-10 h-10 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center shrink-0 text-[var(--color-lime)]">
                    <Icon className="w-4.5 h-4.5" aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] text-[var(--color-text-faint)] font-medium">{info.label}</p>
                    <p className="text-[14px] sm:text-[15px] text-[var(--color-text-main)] font-semibold break-all">{info.value}</p>
                  </div>
                  {info.href && (
                    <ArrowUpRight className="w-4 h-4 shrink-0 text-[var(--color-text-faint)] group-hover:text-[var(--color-lime)] transition-colors" aria-hidden />
                  )}
                </div>
              );

              const isExternal = info.href?.startsWith("http");

              return info.href ? (
                <a
                  key={info.label}
                  href={info.href}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer" : undefined}
                  className="group block hover:bg-[var(--color-card-hover)] transition-colors"
                >
                  {inner}
                </a>
              ) : (
                <div key={info.label}>{inner}</div>
              );
            })}
          </div>

          {/* Inquiry Form */}
          <div className="p-5 sm:p-8 rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] w-full">
            <form onSubmit={handleSubmit} className="flex flex-col gap-4 sm:gap-5">
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute -left-[9999px] w-px h-px opacity-0"
                onChange={(e) => setFormData((prev) => ({ ...prev, website: e.target.value }))}
              />

              <div>
                <span className="block text-[13px] font-semibold text-[var(--color-text-muted)] mb-2">
                  Enquiry category
                </span>
                <div className="flex flex-wrap gap-2">
                  {OFFICIAL_EMAILS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(item.key);
                        setFormData((prev) => ({ ...prev, subject: item.topic }));
                      }}
                      aria-pressed={selectedCategory === item.key}
                      className={`px-3 py-1.5 rounded-full text-[12.5px] font-semibold border transition-colors cursor-pointer ${
                        selectedCategory === item.key
                          ? "bg-[var(--color-lime)] text-[#0B0B08] border-[var(--color-lime)]"
                          : "bg-[var(--color-bg-elevated)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-bright)]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2.5 text-[12.5px] text-[var(--color-text-muted)]">
                  Direct email for <span className="font-semibold text-[var(--color-text-main)]">{activeCategory.label}</span>:{" "}
                  <a
                    href={`mailto:${activeCategory.email}`}
                    className="font-semibold text-[var(--color-lime)] hover:underline break-all"
                  >
                    {activeCategory.email}
                  </a>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="contact-name" className="text-[13.5px] font-semibold text-[var(--color-text-main)]">
                    Full Name
                  </label>
                  <input
                    suppressHydrationWarning
                    type="text"
                    id="contact-name"
                    name="name"
                    autoComplete="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Your name"
                    className="form-input !py-3 !text-[16px] sm:!text-[14px]"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="contact-email" className="text-[13.5px] font-semibold text-[var(--color-text-main)]">
                    Email Address
                  </label>
                  <input
                    suppressHydrationWarning
                    type="email"
                    id="contact-email"
                    name="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@college.edu"
                    className="form-input !py-3 !text-[16px] sm:!text-[14px]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="contact-subject" className="text-[13.5px] font-semibold text-[var(--color-text-main)]">
                  Subject
                </label>
                <input
                  suppressHydrationWarning
                  type="text"
                  id="contact-subject"
                  name="subject"
                  required
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="How can we help?"
                  className="form-input !py-3 !text-[16px] sm:!text-[14px]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="contact-message" className="text-[13.5px] font-semibold text-[var(--color-text-main)]">
                  Message
                </label>
                <textarea
                  suppressHydrationWarning
                  id="contact-message"
                  name="message"
                  required
                  rows={3}
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Share details about your event, ticket, or question..."
                  className="form-input !py-3 !text-[16px] sm:!text-[14px] resize-none"
                />
              </div>

              {status === "error" && errorMsg && (
                <p role="alert" className="text-[13.5px] font-medium text-red-500">
                  {errorMsg}
                </p>
              )}

              <button
                suppressHydrationWarning
                type="submit"
                disabled={status === "loading"}
                className="btn btn-primary !py-3.5 w-full disabled:opacity-50"
              >
                {status === "loading" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                    Sending...
                  </>
                ) : status === "success" ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden />
                    Message Sent!
                  </>
                ) : (
                  "Send Message"
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
