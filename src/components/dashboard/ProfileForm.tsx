"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  CheckCircle2,
  GraduationCap,
  Loader2,
  Mail,
  Phone,
  Plus,
  Save,
  Sparkles,
  X,
} from "lucide-react";
import { updateStudentProfile, type ProfileFormData } from "@/actions/profile";

interface ProfileFormProps {
  accountEmail: string;
  emailVerified: boolean;
  initialData?: {
    name: string;
    college: string;
    branch: string;
    academicYear: string;
    bio?: string;
    phoneNumber?: string;
    gender?: string;
    studentId?: string;
    interests: string[];
    profileImage?: string;
  };
}

const INTEREST_SUGGESTIONS = [
  "Coding",
  "Hackathons",
  "Music",
  "Dance",
  "Sports",
  "AI/ML",
  "Web Dev",
  "Gaming",
  "Robotics",
  "Startups",
  "Design",
  "Photography",
  "Writing",
  "Debate",
  "Quiz",
];

function SectionCard({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-5">
      <div className="flex items-start gap-3 border-b border-border/70 pb-4">
        <div className="w-9 h-9 rounded-xl bg-bg-elevated border border-border flex items-center justify-center text-[var(--color-lime)] shrink-0">
          <Icon className="w-4.5 h-4.5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-[16px] font-bold font-[family-name:var(--font-archivo)] text-text-main leading-tight">
            {title}
          </h2>
          <p className="text-xs text-text-faint mt-0.5">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export function ProfileForm({
  accountEmail,
  emailVerified,
  initialData,
}: ProfileFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const initialInterests = initialData?.interests ?? [];
  const [interests, setInterests] = useState<string[]>(initialInterests);
  const [interestInput, setInterestInput] = useState("");
  const [bioLength, setBioLength] = useState((initialData?.bio ?? "").length);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileFormData>({
    defaultValues: {
      name: initialData?.name ?? "",
      college: initialData?.college ?? "",
      branch: initialData?.branch ?? "",
      academicYear: initialData?.academicYear ?? "",
      bio: initialData?.bio ?? "",
      phoneNumber: initialData?.phoneNumber ?? "",
      gender: initialData?.gender ?? "",
      studentId: initialData?.studentId ?? "",
      interests: initialInterests,
      profileImage: initialData?.profileImage ?? "",
    },
  });

  const interestsChanged =
    interests.length !== initialInterests.length ||
    interests.some((v, idx) => initialInterests[idx] !== v);
  const hasChanges = isDirty || interestsChanged;

  const addInterest = (interest: string) => {
    const trimmed = interest.trim();
    if (trimmed && !interests.includes(trimmed) && interests.length < 10) {
      setInterests([...interests, trimmed]);
      setInterestInput("");
    }
  };

  const removeInterest = (interest: string) => {
    setInterests(interests.filter((i) => i !== interest));
  };

  const onSubmit = (data: ProfileFormData) => {
    startTransition(async () => {
      const payload = { ...data, interests };
      const result = await updateStudentProfile(payload);
      if (result.error) {
        setMessage({ type: "error", text: result.error });
        toast.error(result.error);
      } else {
        reset(payload);
        setMessage({ type: "success", text: "Profile changes saved." });
        toast.success("Profile updated!");
        router.refresh();
        setTimeout(() => setMessage(null), 3000);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {message && (
        <div
          role="status"
          className={`px-4 py-3 rounded-xl text-sm font-medium ${
            message.type === "success"
              ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/25"
              : "bg-red-500/10 text-red-400 border border-red-500/25"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* 1. Identity & Academic Details */}
      <SectionCard
        icon={GraduationCap}
        title="Campus & Academic Info"
        subtitle="Used to pre-fill event registrations and match your campus."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Full Name" error={errors.name?.message}>
            <input
              suppressHydrationWarning
              {...register("name", {
                required: "Name is required",
                minLength: { value: 2, message: "Name must be at least 2 characters" },
              })}
              className="form-input"
              placeholder="Your full name"
            />
          </FormField>

          <FormField label="Student ID / Roll No." error={errors.studentId?.message}>
            <input
              suppressHydrationWarning
              {...register("studentId")}
              className="form-input"
              placeholder="Optional (e.g. 24IT104)"
            />
          </FormField>
        </div>

        <FormField label="College / University" error={errors.college?.message}>
          <input
            suppressHydrationWarning
            {...register("college", { required: "College is required" })}
            className="form-input"
            placeholder="e.g. IIT Bombay, RVCE Bengaluru"
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <FormField label="Branch / Major" error={errors.branch?.message}>
              <input
                suppressHydrationWarning
                {...register("branch", { required: "Branch is required" })}
                className="form-input"
                placeholder="Computer Science"
              />
            </FormField>
          </div>

          <FormField label="Academic Year" error={errors.academicYear?.message}>
            <select
              suppressHydrationWarning
              {...register("academicYear", { required: "Academic year is required" })}
              className="form-input"
            >
              <option value="">Select year</option>
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
              <option value="5th Year (Integrated)">5th Year (Integrated)</option>
              <option value="Postgraduate">Postgraduate</option>
              <option value="PhD">PhD</option>
            </select>
          </FormField>

          <FormField label="Gender" error={errors.gender?.message}>
            <select
              suppressHydrationWarning
              {...register("gender", { required: "Gender is required" })}
              className="form-input"
            >
              <option value="">Select gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </FormField>
        </div>
      </SectionCard>

      {/* 2. Contact & About */}
      <SectionCard
        icon={Phone}
        title="Contact & About"
        subtitle="Your account email receives QR passes and organizer updates."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-text-muted mb-1.5 block">
              Account Email
            </label>
            <div className="h-[46px] px-3.5 rounded-xl bg-bg-elevated border border-border flex items-center justify-between gap-2 text-sm text-text-muted">
              <span className="inline-flex items-center gap-2 truncate">
                <Mail className="w-4 h-4 text-text-faint shrink-0" />
                <span className="truncate">{accountEmail}</span>
              </span>
              {emailVerified && (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-500 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}
            </div>
          </div>

          <FormField label="Phone Number" error={errors.phoneNumber?.message}>
            <input
              suppressHydrationWarning
              {...register("phoneNumber", {
                pattern: {
                  value: /^[+]?[0-9\s-]{10,15}$/,
                  message: "Please enter a valid 10–15 digit phone number",
                },
              })}
              className="form-input"
              placeholder="+91 98765 43210"
            />
          </FormField>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-text-muted">Short Bio</label>
            <span className="text-[11px] text-text-faint tabular-nums">
              {bioLength}/500
            </span>
          </div>
          <textarea
            suppressHydrationWarning
            {...register("bio", {
              maxLength: { value: 500, message: "Bio must be under 500 characters" },
              onChange: (e) => setBioLength(e.target.value.length),
            })}
            className="form-input min-h-[88px] resize-none"
            placeholder="Share your skills, hackathon stack, or what kind of fests you're exploring…"
          />
          {errors.bio?.message && (
            <p className="text-xs text-red-400 mt-1">{errors.bio.message}</p>
          )}
        </div>
      </SectionCard>

      {/* 3. Interests */}
      <SectionCard
        icon={Sparkles}
        title={`Event Interests (${interests.length}/10)`}
        subtitle="Helps tailor your Explore feed and event picks."
      >
        {interests.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {interests.map((interest) => (
              <span
                key={interest}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-lime/12 border border-lime/25 text-lime text-xs font-semibold"
              >
                {interest}
                <button
                  type="button"
                  aria-label={`Remove ${interest}`}
                  onClick={() => removeInterest(interest)}
                  className="hover:opacity-70 transition-opacity cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <input
            suppressHydrationWarning
            value={interestInput}
            onChange={(e) => setInterestInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addInterest(interestInput);
              }
            }}
            className="form-input flex-1"
            placeholder="Type a topic (e.g. Cybersecurity) and press Enter"
          />
          <button
            suppressHydrationWarning
            type="button"
            onClick={() => addInterest(interestInput)}
            aria-label="Add interest"
            className="px-4 rounded-xl bg-bg-elevated border border-border text-text-main hover:border-lime/40 hover:text-lime transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {INTEREST_SUGGESTIONS.filter((s) => !interests.includes(s))
            .slice(0, 9)
            .map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => addInterest(s)}
                className="px-2.5 py-1 rounded-full text-[11.5px] font-medium text-text-muted bg-bg-elevated border border-border hover:border-border-bright hover:text-text-main transition-colors cursor-pointer"
              >
                + {s}
              </button>
            ))}
        </div>
      </SectionCard>

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4">
        <p className="text-xs text-text-faint">
          {hasChanges ? "You have unsaved edits." : "All profile details are up to date."}
        </p>
        <button
          suppressHydrationWarning
          type="submit"
          disabled={isPending}
          className="btn btn-primary w-full sm:w-auto"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving…
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              {hasChanges ? "Save Changes" : "Save Profile"}
            </>
          )}
        </button>
      </div>
    </form>
  );
}

function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-text-muted mb-1.5 block">{label}</label>
      {children}
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
}
