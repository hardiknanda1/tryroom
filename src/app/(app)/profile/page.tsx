import { requireUser } from "@/server/auth/session";
import { getProfile, profileCompleteness } from "@/server/queries";
import { fileUrl } from "@/server/storage";
import { PageHeader } from "@/components/ui/page-header";
import { ProfileForm, PortraitForm } from "./profile-form";

export const metadata = { title: "Profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireUser();
  const profile = getProfile(user.id);
  const { done, total } = profileCompleteness(profile);
  const welcome = (await searchParams).welcome;

  return (
    <>
      <PageHeader
        eyebrow={welcome ? `Welcome, ${user.name.split(" ")[0]}` : "Personal fashion profile"}
        title={<>Your <em>measure.</em></>}
        lede="Everything here informs how pieces are judged against you. Fill in what you know; every field is optional and can change."
        aside={
          <div className="text-right">
            <p className="display text-[64px] tabular-nums">
              {done}<span className="text-muted">/{total}</span>
            </p>
            <p className="label">Complete</p>
          </div>
        }
      />
      <ProfileForm profile={profile} />
      <PortraitForm url={profile?.portraitKey ? fileUrl(profile.portraitKey) : null} />
    </>
  );
}
