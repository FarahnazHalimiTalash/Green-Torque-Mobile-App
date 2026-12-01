"use client";

import { FormEvent, useEffect, useState } from "react";

import { ShopIcon } from "@/components/icons";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { useShop } from "@/lib/shop-context";

export default function AccountPage() {
  const { staff, act, signOut } = useShop();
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
    <div className="mx-auto grid max-w-xl gap-4">
      <Card>
        <div className="flex items-center gap-4">
          <label className="relative cursor-pointer">
            {preview ? (
              <img src={preview} alt="" className="h-[84px] w-[84px] rounded-full object-cover" />
            ) : (
              <div className="grid h-[84px] w-[84px] place-items-center rounded-full bg-[var(--gt-primary-muted)] text-2xl font-bold text-gt-primary-deep">
                {initials}
              </div>
            )}
            <span className="absolute bottom-0 right-0 grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-gt-primary-deep text-white">
              <ShopIcon name="camera" className="h-3.5 w-3.5" />
            </span>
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
          <div className="grid gap-1">
            <p className="font-bold text-gt-text">Profile photo</p>
            <label className="inline-flex cursor-pointer text-sm font-bold text-gt-primary-deep">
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
      </Card>

      <Card>
        <form className="grid gap-4" onSubmit={onSave}>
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
          <div className="grid gap-1">
            <p className="text-xs font-bold uppercase tracking-wide text-gt-dim">Email</p>
            <p className="text-sm font-medium text-gt-text">{staff.email}</p>
          </div>

          {error ? <p className="text-sm text-gt-danger">{error}</p> : null}
          {saved ? <p className="text-sm font-semibold text-gt-primary-deep">Account saved.</p> : null}

          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save account"}
          </Button>
          <Button type="button" variant="ghost" onClick={signOut}>
            Sign out
          </Button>
        </form>
      </Card>
    </div>
  );
}
