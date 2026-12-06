import { redirect } from "next/navigation";
import { auth, isGoogleAuthEnabled } from "@/auth";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { AuthShell } from "@/components/auth/AuthShell";

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const session = await auth();

  if (session?.user) {
    redirect("/profile");
  }

  return (
    <AuthShell title="Welcome to movix" description="Track what you watch, see what's next, and follow friends.">
      <AuthPanel googleEnabled={isGoogleAuthEnabled} />
    </AuthShell>
  );
}
