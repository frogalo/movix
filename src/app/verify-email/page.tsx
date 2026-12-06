import { AuthShell } from "@/components/auth/AuthShell";
import { ButtonLink, Icon } from "@/components/ui";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

type Props = {
  searchParams: Promise<{ token?: string }>;
};

export const metadata = {
  title: "Verify email · movix",
  description: "Confirm your movix email address",
};

export default async function VerifyEmailPage({ searchParams }: Props) {
  const { token } = await searchParams;

  let status: "success" | "invalid" | "expired" | "missing" = "missing";

  if (token) {
    const record = await prisma.emailVerificationToken.findUnique({
      where: { token },
    });

    if (!record) {
      status = "invalid";
    } else if (record.expires < new Date()) {
      await prisma.emailVerificationToken.delete({ where: { id: record.id } });
      status = "expired";
    } else {
      await prisma.user.update({
        where: { id: record.userId },
        data: { emailVerified: new Date() },
      });
      await prisma.emailVerificationToken.delete({ where: { id: record.id } });
      status = "success";
    }
  }

  const content = {
    success: {
      icon: "verified",
      title: "Email verified",
      body: "Your Movix account is now fully verified. Enjoy the show.",
      cta: "Go to profile",
      href: "/profile",
      accent: "text-success",
    },
    expired: {
      icon: "schedule",
      title: "Link expired",
      body: "This verification link has expired (24-hour limit). Request a new one from your profile.",
      cta: "Back to profile",
      href: "/profile",
      accent: "text-primary-container",
    },
    invalid: {
      icon: "link_off",
      title: "Invalid link",
      body: "This verification link is not recognised. It may have already been used.",
      cta: "Back to profile",
      href: "/profile",
      accent: "text-error",
    },
    missing: {
      icon: "link",
      title: "Missing link",
      body: "No verification token was provided. Check the link in your email.",
      cta: "Back to home",
      href: "/",
      accent: "text-zinc-400",
    },
  }[status];

  return (
    <AuthShell title={content.title} description={content.body}>
      <div className="flex flex-col items-center gap-6">
        <Icon name={content.icon} size={44} filled className={content.accent} />
        <ButtonLink href={content.href} variant="primary" size="lg" block>
          {content.cta}
        </ButtonLink>
      </div>
    </AuthShell>
  );
}
