"use client";

import { useState, useEffect, useRef, useId } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useModalDialog } from "@/components/common/useModalDialog";
import { Button, Icon, SectionHeading, Surface, cx } from "@/components/ui";
import { Notice } from "@/components/ui/Notice";

interface ProfileActionsProps {
  initialIsPrivate?: boolean;
}

export function ProfileActions({ initialIsPrivate = false }: ProfileActionsProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
  const [removeConfirmStep, setRemoveConfirmStep] = useState(1);
  const [isRemoving, setIsRemoving] = useState(false);

  const [isPrivate, setIsPrivate] = useState(initialIsPrivate);
  const [isTogglingPrivacy, setIsTogglingPrivacy] = useState(false);

  const [showTopRatedMobile, setShowTopRatedMobile] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const val = localStorage.getItem("movix_show_top_rated_mobile");
      setShowTopRatedMobile(val === "true");
    }
  }, []);

  const handleToggleTopRatedMobile = () => {
    const nextVal = !showTopRatedMobile;
    setShowTopRatedMobile(nextVal);
    if (typeof window !== "undefined") {
      localStorage.setItem("movix_show_top_rated_mobile", String(nextVal));
      window.dispatchEvent(new Event("movix-settings-changed"));
    }
    setSuccessMessage(
      nextVal
        ? "Top rated added to the mobile navigation."
        : "Top rated removed from the mobile navigation."
    );
  };

  const handleTogglePrivacy = async () => {
    setIsTogglingPrivacy(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const res = await fetch("/api/user/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPrivate: !isPrivate }),
      });
      if (res.ok) {
        const data = await res.json();
        setIsPrivate(data.isPrivate);
        setSuccessMessage(data.isPrivate ? "Your account is now private." : "Your account is now public.");
      } else {
        setErrorMessage("Failed to update privacy setting.");
      }
    } catch {
      setErrorMessage("Failed to update privacy setting.");
    } finally {
      setIsTogglingPrivacy(false);
    }
  };



  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const text = await file.text();
      const jsonData = JSON.parse(text);

      const res = await fetch("/api/user/import-tvtime", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(jsonData),
      });

      if (res.ok) {
        const result = await res.json();
        setSuccessMessage(`Successfully imported ${result.showsCount} shows and ${result.episodesCount} episodes!`);
        router.refresh();
      } else {
        const errorText = await res.text();
        setErrorMessage(errorText || "Failed to import TV Time data");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to read or parse JSON file");
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await fetch("/api/user/export-data");
      if (res.ok) {
        const data = await res.json();
        const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
          JSON.stringify(data, null, 2)
        )}`;
        const downloadAnchor = document.createElement("a");
        downloadAnchor.setAttribute("href", jsonString);
        downloadAnchor.setAttribute("download", "movix-data-export.json");
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        setSuccessMessage("Data exported successfully!");
      } else {
        setErrorMessage("Failed to export data");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to export data");
    } finally {
      setIsExporting(false);
    }
  };

  const handleClearData = async () => {
    setIsClearing(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    setShowClearConfirm(false);

    try {
      const res = await fetch("/api/user/clear-data", {
        method: "POST",
      });

      if (res.ok) {
        setSuccessMessage("All your ratings, watchlist, and tracked TV shows have been cleared.");
        router.refresh();
      } else {
        setErrorMessage("Failed to clear data");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to clear data");
    } finally {
      setIsClearing(false);
    }
  };

  const handleRemoveAccountClick = () => {
    setRemoveConfirmStep(1);
    setShowRemoveConfirm(true);
  };

  const handleRemoveAccount = async () => {
    setIsRemoving(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    setShowRemoveConfirm(false);

    try {
      const res = await fetch("/api/user/delete-account", {
        method: "POST",
      });

      if (res.ok) {
        await signOut({ redirect: false });
        window.location.href = "/";
      } else {
        const errorText = await res.text();
        setErrorMessage(errorText || "Failed to delete account");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to delete account");
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <section className="space-y-6">
      <SectionHeading title="Settings & data" icon="settings" />

      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      {successMessage && <Notice tone="success">{successMessage}</Notice>}

      <Surface className="divide-y divide-white/[0.06]">
        <SettingRow
          title="Private profile"
          description={
            isPrivate
              ? "Other members can't find you or see your activity."
              : "Other members can find you and see your ratings and series."
          }
        >
          <Switch
            checked={isPrivate}
            disabled={isTogglingPrivacy}
            onChange={handleTogglePrivacy}
            label="Private profile"
          />
        </SettingRow>
        <SettingRow
          title="Top rated in mobile navigation"
          description="Adds a Top rated shortcut to the bottom bar on small screens."
        >
          <Switch
            checked={showTopRatedMobile}
            onChange={handleToggleTopRatedMobile}
            label="Top rated in mobile navigation"
          />
        </SettingRow>
        <SettingRow
          title="Import TV Time data"
          description="Choose your TV Time JSON export to restore watched episodes and tracked series."
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button size="sm" icon="upload_file" loading={isImporting} onClick={handleImportClick}>
            Import JSON
          </Button>
        </SettingRow>
        <SettingRow
          title="Export my data"
          description="Download your watchlist, ratings and series history as one JSON file."
        >
          <Button size="sm" icon="download" loading={isExporting} onClick={handleExport}>
            Export JSON
          </Button>
        </SettingRow>
      </Surface>

      <div className="space-y-3 pt-4">
        <h3 className="font-display text-base font-semibold text-error">Danger zone</h3>
        <Surface className="divide-y divide-white/[0.06] border-error/20">
          <SettingRow
            title="Clear my data"
            description="Permanently delete every rating, watchlist item and tracked series. Your account stays."
          >
            <Button
              size="sm"
              variant="danger"
              icon="delete_forever"
              loading={isClearing}
              onClick={() => setShowClearConfirm(true)}
            >
              Clear data
            </Button>
          </SettingRow>
          <SettingRow
            title="Delete account"
            description="Permanently delete your account and everything in it. This can't be undone."
          >
            <Button
              size="sm"
              variant="danger"
              icon="no_accounts"
              loading={isRemoving}
              onClick={handleRemoveAccountClick}
            >
              Delete account
            </Button>
          </SettingRow>
        </Surface>
      </div>

      <ConfirmDialog
        open={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        title="Clear all your data?"
        confirmLabel="Clear everything"
        onConfirm={handleClearData}
      >
        Every rating, watchlist item and tracked series will be deleted. This is permanent.
      </ConfirmDialog>

      <ConfirmDialog
        open={showRemoveConfirm && removeConfirmStep === 1}
        onClose={() => setShowRemoveConfirm(false)}
        title="Delete your account?"
        confirmLabel="Continue"
        onConfirm={() => setRemoveConfirmStep(2)}
      >
        Your profile, ratings, watchlist and series progress will be permanently deleted.
      </ConfirmDialog>

      <ConfirmDialog
        open={showRemoveConfirm && removeConfirmStep === 2}
        onClose={() => setShowRemoveConfirm(false)}
        title="This is final"
        confirmLabel="Delete my account"
        onConfirm={handleRemoveAccount}
      >
        Once deleted, your account and data can&apos;t be recovered. Are you sure?
      </ConfirmDialog>
    </section>
  );
}

function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <p className="text-[15px] font-medium text-white">{title}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-zinc-400">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Switch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={cx(
        "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 disabled:cursor-wait disabled:opacity-60",
        checked ? "border-primary-container bg-primary-container" : "border-white/15 bg-white/[0.08]"
      )}
    >
      <span
        aria-hidden
        className={cx(
          "inline-block h-5 w-5 rounded-full shadow transition-transform duration-200 ease-out",
          checked ? "translate-x-[22px] bg-on-primary-fixed" : "translate-x-[3px] bg-zinc-300"
        )}
      />
    </button>
  );
}

function ConfirmDialog({
  open,
  onClose,
  title,
  confirmLabel,
  onConfirm,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  confirmLabel: string;
  onConfirm: () => void;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const { ref, dialogProps } = useModalDialog(open, onClose, { labelledBy: titleId });
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div aria-hidden className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={ref}
        {...dialogProps}
        role="alertdialog"
        className="relative w-full max-w-md rounded-2xl border border-white/[0.08] bg-surface-container-low p-6 shadow-[0_32px_96px_-24px_rgba(0,0,0,0.85)]"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-error/10 text-error">
            <Icon name="warning" size={22} />
          </span>
          <div className="min-w-0 pt-1.5">
            <h3 id={titleId} className="font-display text-lg font-semibold text-white">
              {title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">{children}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button size="sm" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
