"use client";

import { FormEvent, useEffect, useState } from "react";

import { Button, Card, Field, PageHeader, inputClass } from "@/components/ui";
import { useShop } from "@/lib/shop-context";

export default function AccountPage() {
  const { staff, act } = useShop();
  const [fullName, setFullName] = useState(staff?.fullName ?? "");
  const [phone, setPhone] = useState(staff?.phone ?? "");
  const [avatarUrl, setAvatarUrl] = useState(staff?.avatarUrl ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setFullName(staff?.fullName ?? "");
    setPhone(staff?.phone ?? "");
    setAvatarUrl(staff?.avatarUrl ?? "");
  }, [staff?.avatarUrl, staff?.fullName, staff?.phone]);

  const [preview, setPreview] = useState("");

  useEffect(() => {
    if (!file) {
      setPreview(avatarUrl || "");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarUrl, file]);

  async function onSave(event: FormEvent) {
    event.preventDefault();
    if (!staff) return;
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      let nextAvatar = avatarUrl;
      if (file) {
        const form = new FormData();
        form.append("purpose", "avatar");
        form.append("file", file);
        const response = await fetch("/api/upload", {
          method: "POST",
          headers: { "x-user-id": staff.id },
          body: form,
        });
        const data = await response.json();
        if (!response.ok || !data.uri) {
          throw new Error(data.error ?? "Could not upload profile photo.");
        }
        nextAvatar = data.uri as string;
        setAvatarUrl(nextAvatar);
        setFile(null);
      }

      await act({
        type: "update_profile",
        payload: {
          kind: "staff",
          id: staff.id,
          fullName,
          phone,
          avatarUrl: nextAvatar || undefined,
        },
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save account.");
    } finally {
      setSaving(false);
    }
  }

  if (!staff) return null;

  const initials = staff.fullName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto grid max-w-2xl gap-5">
      <PageHeader
        eyebrow="Account"
        title="Your account"
        subtitle="View your shop profile and add a profile photo."
        icon="account"
      />

      <Card>
        <form className="grid gap-4" onSubmit={onSave}>
          <div className="flex items-center gap-4">
            {preview ? (
              <img src={preview} alt="" className="h-20 w-20 rounded-full object-cover" />
            ) : (
              <div className="grid h-20 w-20 place-items-center rounded-full bg-[var(--gt-primary-muted)] text-lg font-bold text-gt-primary-deep">
                {initials}
              </div>
            )}
            <div className="grid gap-1">
              <p className="font-bold text-gt-text">Profile photo</p>
              <p className="text-sm text-gt-muted">JPG, PNG, or WebP up to 8 MB.</p>
              <label className="mt-1 inline-flex cursor-pointer text-sm font-bold text-gt-primary-deep">
                Choose photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    setSaved(false);
                    setFile(event.target.files?.[0] ?? null);
                  }}
                />
              </label>
            </div>
          </div>

          <Field label="Full name">
            <input
              className={inputClass}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
            />
          </Field>
          <Field label="Phone">
            <input
              className={inputClass}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              required
            />
          </Field>
          <Field label="Email">
            <input className={inputClass} value={staff.email} disabled />
          </Field>
          <Field label="Role">
            <input
              className={inputClass}
              value={staff.role === "sub_admin" ? "Sub-admin" : staff.title || staff.role}
              disabled
            />
          </Field>

          {error ? <p className="text-sm text-gt-danger">{error}</p> : null}
          {saved ? <p className="text-sm font-semibold text-gt-primary-deep">Account saved.</p> : null}

          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save account"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
