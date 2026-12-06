"use client";

import { useActionState, useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { loginAction, registerAction, type AuthFormState } from "@/app/login/actions";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import { GoogleLogo } from "@/components/auth/AuthShell";
import { Button, Field, Icon, Input, SegmentedControl, cx } from "@/components/ui";

const initialState: AuthFormState = {};

type AuthPanelProps = {
  googleEnabled: boolean;
};

export function AuthPanel({ googleEnabled }: AuthPanelProps) {
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [loginState, loginFormAction] = useActionState(loginAction, initialState);
  const [registerState, registerFormAction] = useActionState(registerAction, initialState);

  // State variables for live password validation
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const isPasswordLengthValid = password.length >= 8 && password.length <= 72;
  const isPasswordMatching = password === confirmPassword;
  const isPasswordCorrect = isPasswordLengthValid && isPasswordMatching;

  const passwordError = password.length > 0 && !isPasswordLengthValid
    ? "Password must be at least 8 characters."
    : password.length > 72
    ? "Password must be 72 characters or fewer."
    : null;

  const confirmPasswordError = confirmPassword.length > 0 && !isPasswordMatching
    ? "Passwords do not match."
    : null;

  const Check = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => (
    <li className={cx("flex items-center gap-2 text-[13px] transition-colors", ok ? "text-zinc-200" : "text-zinc-400")}>
      <Icon name={ok ? "check_circle" : "radio_button_unchecked"} size={16} filled={ok} className={ok ? "text-success" : ""} />
      {children}
    </li>
  );

  return (
    <div className="space-y-6">
      <SegmentedControl
        label="Account"
        className="w-full"
        value={activeTab}
        onChange={setActiveTab}
        segments={[
          { value: "login", label: "Sign in" },
          { value: "register", label: "Create account" },
        ]}
      />

      {googleEnabled ? (
        <>
          <Button block size="lg" onClick={() => signIn("google", { redirectTo: "/profile" })}>
            <GoogleLogo />
            Continue with Google
          </Button>
          <div className="flex items-center gap-3 text-xs text-zinc-400" aria-hidden>
            <span className="h-px flex-1 bg-white/[0.08]" />
            or with email
            <span className="h-px flex-1 bg-white/[0.08]" />
          </div>
        </>
      ) : process.env.NODE_ENV === "development" ? (
        <p className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[13px] text-zinc-400">
          Google sign-in is disabled until valid `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` values are set.
        </p>
      ) : null}

      {activeTab === "login" ? (
        <form action={loginFormAction} className="space-y-5">
          <Field label="Email">
            {({ id }) => <Input id={id} name="email" type="email" autoComplete="email" placeholder="you@example.com" required />}
          </Field>
          <Field
            label="Password"
            aside={
              <Link href="/forgot-password" className="text-[13px] text-primary-container hover:text-primary-fixed hover:underline">
                Forgot password?
              </Link>
            }
            error={loginState.error}
          >
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Your password"
                aria-describedby={describedBy}
                aria-invalid={invalid}
                required
              />
            )}
          </Field>
          <AuthSubmitButton label="Sign in" />
        </form>
      ) : (
        <form action={registerFormAction} className="space-y-5">
          <Field label="Display name">
            {({ id }) => <Input id={id} name="name" type="text" autoComplete="name" placeholder="Movie lover" required />}
          </Field>
          <Field label="Email">
            {({ id }) => <Input id={id} name="email" type="email" autoComplete="email" placeholder="you@example.com" required />}
          </Field>
          <Field label="Password" error={passwordError}>
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                required
              />
            )}
          </Field>
          <Field label="Confirm password" error={confirmPasswordError}>
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Repeat the password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                required
              />
            )}
          </Field>

          <ul className="space-y-1.5" aria-label="Password requirements">
            <Check ok={isPasswordLengthValid}>At least 8 characters</Check>
            <Check ok={confirmPassword.length > 0 && isPasswordMatching}>Passwords match</Check>
          </ul>

          {registerState.error ? (
            <p role="alert" className="text-sm text-error">
              {registerState.error}
            </p>
          ) : null}

          <AuthSubmitButton label="Create account" disabled={!isPasswordCorrect} />
        </form>
      )}
    </div>
  );
}
