export type ToastTone = "info" | "error";

export type ToastAction = { label: string; onClick: () => void };

export type ToastDetail = { message: string; tone?: ToastTone; action?: ToastAction };

/** Fire-and-forget user feedback. Rendered by <Toaster /> in the root layout. */
export function toast(message: string, tone: ToastTone = "info", action?: ToastAction) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<ToastDetail>("movix-toast", { detail: { message, tone, action } }));
}

/** fetch() that throws on non-2xx so callers can't mistake a failed save for success. */
export async function mutate(input: RequestInfo, init?: RequestInit) {
  const res = await fetch(input, init);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res;
}
