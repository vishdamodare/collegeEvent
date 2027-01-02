"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  ChevronDown,
  Image as ImageIcon,
  Lock,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { CommunityType, CommunityVisibility } from "@prisma/client";
import { cn } from "@/utils/cn";
import {
  COMMUNITY_CATEGORIES,
  COMMUNITY_TYPE_META,
  COMMUNITY_VISIBILITY_META,
  slugifyCommunity,
} from "@/lib/communities";
import { createCommunity } from "@/actions/communities";
import { uploadImage } from "@/lib/uploadImage";

interface CampusOption {
  slug: string;
  name: string;
  city: string;
  state: string;
}

export function CreateCommunityForm({ campuses }: { campuses: CampusOption[] }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [isPending, startTransition] = useTransition();
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Step 1: Identity
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [category, setCategory] = useState<string>(COMMUNITY_CATEGORIES[1]);
  const [communityType, setCommunityType] = useState<CommunityType>("COLLEGE_CLUB");
  const [description, setDescription] = useState("");
  const [mission, setMission] = useState("");

  // Step 2: Campus & Rules
  const [collegeName, setCollegeName] = useState("");
  const [collegeSlug, setCollegeSlug] = useState("");
  const [collegeMenuOpen, setCollegeMenuOpen] = useState(false);
  const collegeBoxRef = useRef<HTMLDivElement>(null);
  const [university, setUniversity] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [rules, setRules] = useState(
    "1. Be respectful to fellow students.\n2. Keep posts relevant to the community.\n3. No spam or self-promotion without approval."
  );

  useEffect(() => {
    if (!collegeMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (collegeBoxRef.current && !collegeBoxRef.current.contains(e.target as Node)) {
        setCollegeMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [collegeMenuOpen]);

  const filteredCampuses = campuses.filter((c) => {
    const q = collegeName.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.state.toLowerCase().includes(q)
    );
  });

  // Step 3: Visuals
  const [logoUrl, setLogoUrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");

  // Step 4: Membership & Verification
  const [visibility, setVisibility] = useState<CommunityVisibility>("PUBLIC");
  const [requestVerification, setRequestVerification] = useState(false);
  const [verificationOrgName, setVerificationOrgName] = useState("");
  const [verificationRoleTitle, setVerificationRoleTitle] = useState("");
  const [verificationOfficialEmail, setVerificationOfficialEmail] = useState("");
  const [verificationNotes, setVerificationNotes] = useState("");

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugEdited) {
      setSlug(slugifyCommunity(val));
    }
  };

  const handleCollegeSelect = (val: string) => {
    setCollegeName(val);
    const matched = campuses.find((c) => c.name.toLowerCase() === val.trim().toLowerCase());
    if (matched) {
      setCollegeSlug(matched.slug);
      if (matched.city) setCity(matched.city);
      if (matched.state) setStateName(matched.state);
    } else {
      setCollegeSlug("");
    }
  };

  const handleUpload = async (
    file: File | undefined,
    kind: "logo" | "cover"
  ) => {
    if (!file) return;
    const setBusy = kind === "logo" ? setUploadingLogo : setUploadingCover;
    setBusy(true);
    try {
      const url = await uploadImage(file, "communities");
      if (kind === "logo") setLogoUrl(url);
      else setCoverUrl(url);
      toast.success(`${kind === "logo" ? "Logo" : "Cover"} uploaded.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const canNextStep = () => {
    if (step === 1) {
      if (name.trim().length < 3) {
        toast.error("Community name must be at least 3 characters.");
        return false;
      }
      if (slug.trim().length < 3) {
        toast.error("URL slug must be at least 3 characters.");
        return false;
      }
      if (description.trim().length < 20) {
        toast.error("Please write at least 20 characters for the description.");
        return false;
      }
    }
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (requestVerification && (!verificationOrgName.trim() || !verificationRoleTitle.trim())) {
      toast.error("Please enter organization name and your role for verification.");
      return;
    }

    startTransition(async () => {
      const res = await createCommunity({
        name,
        slug,
        description,
        mission: mission || null,
        rules: rules || null,
        logoUrl: logoUrl || null,
        coverUrl: coverUrl || null,
        category,
        communityType,
        visibility,
        collegeName: collegeName || null,
        collegeSlug: collegeSlug || null,
        university: university || null,
        city: city || null,
        state: stateName || null,
        requestVerification,
        verificationOrgName: verificationOrgName || null,
        verificationRoleTitle: verificationRoleTitle || null,
        verificationOfficialEmail: verificationOfficialEmail || "",
        verificationNotes: verificationNotes || null,
      });

      if ("error" in res && res.error) {
        toast.error(res.error);
        return;
      }

      toast.success("Community created!");
      router.push(`/communities/${res.slug}`);
    });
  };

  const steps = ["Identity", "Campus & Rules", "Branding", "Access & Verify"];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-32 sm:pt-36 pb-24">
      <Link
        href="/communities"
        className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Communities
      </Link>

      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8B5CF6]/15 text-[#A78BFA] text-[12px] font-semibold mb-3">
          <Sparkles className="w-3.5 h-3.5" /> New Community
        </div>
        <h1 className="text-[30px] sm:text-[38px] font-extrabold font-[family-name:var(--font-anton)] text-[var(--color-text-main)]">
          Create Your Campus Community
        </h1>
        <p className="mt-1.5 text-[14.5px] text-[var(--color-text-muted)]">
          Launch a space for your student council, club, society, or interest group.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-4 gap-2 mb-8">
        {steps.map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const done = step > num;
          return (
            <button
              key={label}
              type="button"
              onClick={() => num < step && setStep(num)}
              className={cn(
                "text-left p-3 rounded-2xl border transition-colors",
                active
                  ? "bg-[#8B5CF6]/15 border-[#8B5CF6] text-[var(--color-text-main)]"
                  : done
                    ? "bg-[var(--color-card)] border-[var(--color-lime)]/40 text-[var(--color-text-main)] cursor-pointer"
                    : "bg-[var(--color-card)] border-[var(--color-border)] text-[var(--color-text-faint)]"
              )}
            >
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider mb-1">
                <span>Step {num}</span>
                {done && <Check className="w-3.5 h-3.5 text-[var(--color-lime)]" />}
              </div>
              <div className="text-[12.5px] font-semibold truncate">{label}</div>
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)] p-5 sm:p-8 space-y-6"
      >
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="block text-[13px] font-semibold mb-1.5">Community Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. GDG on Campus IIT Delhi"
                className="w-full h-11 px-4 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[14px] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold mb-1.5">Unique URL Slug *</label>
              <div className="flex items-center rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] px-3.5 h-11">
                <span className="text-[13px] text-[var(--color-text-faint)] select-none mr-1">
                  collegeevent.in/communities/
                </span>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setSlug(slugifyCommunity(e.target.value));
                  }}
                  className="flex-1 bg-transparent text-[14px] text-[var(--color-text-main)] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[13px] font-semibold mb-1.5">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[14px]"
                >
                  {COMMUNITY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-semibold mb-1.5">Community Type *</label>
                <select
                  value={communityType}
                  onChange={(e) => setCommunityType(e.target.value as CommunityType)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[14px]"
                >
                  {Object.entries(COMMUNITY_TYPE_META).map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold mb-1.5">
                About / Description * (min 20 chars)
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this community about, who should join, and what happens here?"
                className="w-full p-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[14px] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[13px] font-semibold mb-1.5">
                Mission & Purpose (optional)
              </label>
              <textarea
                rows={2}
                value={mission}
                onChange={(e) => setMission(e.target.value)}
                placeholder="Our mission is to empower students through workshops, hackathons..."
                className="w-full p-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[14px] focus:border-[#8B5CF6] focus:outline-none"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div ref={collegeBoxRef} className="relative">
              <label className="block text-[13px] font-semibold mb-1.5">
                Associated College (optional for independent groups)
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-[var(--color-text-faint)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={collegeName}
                  onFocus={() => setCollegeMenuOpen(true)}
                  onChange={(e) => {
                    handleCollegeSelect(e.target.value);
                    setCollegeMenuOpen(true);
                  }}
                  placeholder="Search or type a college name..."
                  autoComplete="off"
                  className="w-full h-11 pl-10 pr-16 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] focus:border-[#8B5CF6] focus:outline-none text-[14px]"
                />
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {collegeName && (
                    <button
                      type="button"
                      aria-label="Clear college"
                      onClick={() => {
                        handleCollegeSelect("");
                        setCity("");
                        setStateName("");
                      }}
                      className="p-1 rounded-lg text-[var(--color-text-faint)] hover:text-[var(--color-text-main)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Toggle college list"
                    onClick={() => setCollegeMenuOpen((v) => !v)}
                    className="p-1 rounded-lg text-[var(--color-text-faint)] hover:text-[var(--color-text-main)] cursor-pointer"
                  >
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 transition-transform duration-200",
                        collegeMenuOpen && "rotate-180"
                      )}
                    />
                  </button>
                </div>
              </div>

              {collegeMenuOpen && (
                <div className="absolute left-0 right-0 mt-2 z-30 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border-bright)] shadow-2xl overflow-hidden">
                  <div className="max-h-60 overflow-y-auto py-1.5">
                    {filteredCampuses.length === 0 ? (
                      <div className="px-4 py-3 text-[13px] text-[var(--color-text-faint)]">
                        No listed match — keep typing to use &ldquo;{collegeName}&rdquo; as a custom college.
                      </div>
                    ) : (
                      filteredCampuses.map((c) => {
                        const selected = collegeSlug === c.slug;
                        return (
                          <button
                            key={c.slug}
                            type="button"
                            onClick={() => {
                              handleCollegeSelect(c.name);
                              setCollegeMenuOpen(false);
                            }}
                            className={cn(
                              "w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer",
                              selected
                                ? "bg-[#8B5CF6]/15 text-[var(--color-text-main)]"
                                : "hover:bg-[var(--color-card-hover)] text-[var(--color-text-main)]"
                            )}
                          >
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-semibold truncate">{c.name}</div>
                              {(c.city || c.state) && (
                                <div className="text-[11.5px] text-[var(--color-text-faint)] truncate">
                                  {[c.city, c.state].filter(Boolean).join(", ")}
                                </div>
                              )}
                            </div>
                            {selected && <Check className="w-4 h-4 text-[#A78BFA] shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[13px] font-semibold mb-1.5">University</label>
                <input
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="e.g. Mumbai University"
                  className="w-full h-11 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold mb-1.5">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Mumbai"
                  className="w-full h-11 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold mb-1.5">State</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="e.g. Maharashtra"
                  className="w-full h-11 px-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[14px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold mb-1.5">Community Rules</label>
              <textarea
                rows={5}
                value={rules}
                onChange={(e) => setRules(e.target.value)}
                placeholder="One rule per line..."
                className="w-full p-3.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[14px]"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div>
              <label className="block text-[13px] font-semibold mb-2">
                Community Logo (recommended 400×400px, max 4 MB)
              </label>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] overflow-hidden flex items-center justify-center shrink-0">
                  {logoUrl ? (
                    <img src={logoUrl} alt="Logo preview" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-[var(--color-text-faint)]" />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] hover:border-[#8B5CF6] text-[13px] font-semibold cursor-pointer">
                    <Upload className="w-4 h-4" />
                    {uploadingLogo ? "Uploading..." : "Upload Logo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploadingLogo}
                      onChange={(e) => handleUpload(e.target.files?.[0], "logo")}
                    />
                  </label>
                  <input
                    type="url"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                    className="w-full h-9 px-3 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[12.5px]"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold mb-2">
                Cover Banner (recommended 1200×400px, max 4 MB)
              </label>
              <div className="h-36 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] overflow-hidden flex items-center justify-center mb-3">
                {coverUrl ? (
                  <img src={coverUrl} alt="Cover preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center text-[var(--color-text-faint)] text-[13px]">
                    <ImageIcon className="w-7 h-7 mx-auto mb-1 opacity-60" />
                    No cover image selected
                  </div>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <label className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] hover:border-[#8B5CF6] text-[13px] font-semibold cursor-pointer shrink-0">
                  <Upload className="w-4 h-4" />
                  {uploadingCover ? "Uploading..." : "Upload Cover"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploadingCover}
                    onChange={(e) => handleUpload(e.target.files?.[0], "cover")}
                  />
                </label>
                <input
                  type="url"
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder="Or paste cover URL (https://...)"
                  className="flex-1 h-10 px-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13px]"
                />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div>
              <label className="block text-[13px] font-semibold mb-2.5">
                Membership & Privacy Settings
              </label>
              <div className="grid grid-cols-1 gap-3">
                {(Object.keys(COMMUNITY_VISIBILITY_META) as CommunityVisibility[]).map((vis) => {
                  const meta = COMMUNITY_VISIBILITY_META[vis];
                  const selected = visibility === vis;
                  return (
                    <button
                      key={vis}
                      type="button"
                      onClick={() => setVisibility(vis)}
                      className={cn(
                        "p-4 rounded-2xl border text-left transition-colors cursor-pointer flex items-start gap-3",
                        selected
                          ? "bg-[#8B5CF6]/15 border-[#8B5CF6]"
                          : "bg-[var(--color-bg-elevated)] border-[var(--color-border)]"
                      )}
                    >
                      <div className="mt-0.5">
                        {vis === "PRIVATE" ? (
                          <Lock className="w-4 h-4 text-[#A78BFA]" />
                        ) : (
                          <ShieldCheck className="w-4 h-4 text-[var(--color-lime)]" />
                        )}
                      </div>
                      <div>
                        <div className="text-[14px] font-bold text-[var(--color-text-main)]">
                          {meta.label}
                        </div>
                        <div className="text-[12.5px] text-[var(--color-text-muted)] mt-0.5">
                          {meta.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Official Verification Request */}
            <div className="p-4 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)]">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requestVerification}
                  onChange={(e) => setRequestVerification(e.target.checked)}
                  className="mt-1 accent-[#8B5CF6]"
                />
                <div>
                  <div className="flex items-center gap-1.5 text-[14px] font-bold text-[var(--color-text-main)]">
                    <BadgeCheck className="w-4 h-4 text-[#8B5CF6]" />
                    Request Official Organization Verification
                  </div>
                  <p className="text-[12.5px] text-[var(--color-text-muted)] mt-0.5">
                    Official student councils and recognized college clubs can request a verified badge. All requests are manually reviewed — badges are never granted automatically.
                  </p>
                </div>
              </label>

              {requestVerification && (
                <div className="mt-4 pt-4 border-t border-[var(--color-border)] space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={verificationOrgName}
                      onChange={(e) => setVerificationOrgName(e.target.value)}
                      placeholder="Official Organization Name *"
                      className="h-10 px-3 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] text-[13px]"
                    />
                    <input
                      type="text"
                      value={verificationRoleTitle}
                      onChange={(e) => setVerificationRoleTitle(e.target.value)}
                      placeholder="Your Role (e.g. General Secretary) *"
                      className="h-10 px-3 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] text-[13px]"
                    />
                  </div>
                  <input
                    type="email"
                    value={verificationOfficialEmail}
                    onChange={(e) => setVerificationOfficialEmail(e.target.value)}
                    placeholder="Official College / Club Email"
                    className="w-full h-10 px-3 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] text-[13px]"
                  />
                  <textarea
                    rows={2}
                    value={verificationNotes}
                    onChange={(e) => setVerificationNotes(e.target.value)}
                    placeholder="Link to college website, Instagram, or proof of recognition"
                    className="w-full p-3 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] text-[13px]"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="pt-4 border-t border-[var(--color-border)] flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="h-11 px-5 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Previous
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => {
                if (canNextStep()) setStep((s) => s + 1);
              }}
              className="h-11 px-6 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[13.5px] font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              Continue <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isPending}
              className="h-11 px-6 rounded-full bg-[var(--color-lime)] text-[#0B0B08] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isPending ? "Creating..." : "Launch Community"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
