import { redirect } from "next/navigation";
import { getStudentProfile } from "@/actions/profile";
import { ProfileWorkspace } from "@/components/dashboard/ProfileWorkspace";

export default async function ProfilePage() {
  const profile = await getStudentProfile();
  if (!profile) {
    redirect("/login?callbackUrl=/dashboard/profile");
  }

  return (
    <ProfileWorkspace
      user={{
        name: profile.user.name,
        email: profile.user.email,
        emailVerified: profile.user.emailVerified,
        image: profile.user.image,
      }}
      profile={{
        college: profile.college,
        branch: profile.branch,
        academicYear: profile.academicYear,
        bio: profile.bio,
        phoneNumber: profile.phoneNumber,
        gender: profile.gender,
        studentId: profile.studentId,
        interests: profile.interests,
        profileImage: profile.profileImage,
      }}
      savedCount={profile.user._count.savedEvents}
      registrations={profile.registrations}
    />
  );
}
