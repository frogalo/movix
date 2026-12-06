"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui";

type AuthSubmitButtonProps = {
  label: string;
  disabled?: boolean;
};

export function AuthSubmitButton({ label, disabled = false }: AuthSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant="primary" size="lg" block loading={pending} disabled={disabled}>
      {label}
    </Button>
  );
}
