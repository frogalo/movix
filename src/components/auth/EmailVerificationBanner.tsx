"use client";

import { useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { resendVerificationAction } from "@/app/login/actions";
import { Button, Icon, IconButton } from "@/components/ui";

interface EmailVerificationBannerProps {
  userId: string;
  email: string;
  name: string;
}

export function EmailVerificationBanner({
  userId,
  email,
  name,
}: EmailVerificationBannerProps) {
  const pathname = usePathname();
  const [isDismissed, setIsDismissed] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  if (isDismissed || pathname === "/verify-email") return null;

  const handleResend = () => {
    setMessage(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.append("userId", userId);
      formData.append("email", email);
      formData.append("name", name);

      const res = await resendVerificationAction({}, formData);
      if (res.success) {
        setMessage({ type: "success", text: res.success });
      } else if (res.error) {
        setMessage({ type: "error", text: res.error });
      }
    });
  };

  return (
    <div
      role="region"
      aria-label="Email verification"
      className="relative z-50 mt-16 w-full border-b border-primary-container/15 bg-primary-container/[0.06] px-4 py-3 md:ml-64 md:mt-0 md:w-[calc(100%-16rem)] md:px-10"
    >
      <div className="mx-auto flex max-w-[1600px] flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <p className="flex items-center gap-2.5 text-sm text-zinc-200">
          <Icon name="mark_email_unread" size={20} className="shrink-0 text-primary-container" />
          <span>
            Verify <span className="font-medium text-white">{email}</span> to unlock every feature.
          </span>
        </p>

        <div className="flex items-center gap-2">
          {message ? (
            <span role="status" className={`text-[13px] font-medium ${message.type === "success" ? "text-success" : "text-error"}`}>
              {message.text}
            </span>
          ) : (
            <Button size="sm" variant="primary" onClick={handleResend} loading={isPending}>
              Resend email
            </Button>
          )}
          <IconButton icon="close" label="Dismiss" size="sm" variant="ghost" onClick={() => setIsDismissed(true)} />
        </div>
      </div>
    </div>
  );
}
