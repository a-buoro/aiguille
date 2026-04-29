"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { usePhotoUpload } from "@/hooks/usePhotoUpload";

function initials(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  return value.slice(0, 2).toUpperCase();
}

function normalizeImageUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

export function ProfileHeaderCard({
  isOwner,
  displayName,
  handle,
  bio,
  image,
  favoriteClub,
  followerCount,
  followingCount,
  followingUsers,
  canFollow,
  isFollowing,
}: {
  isOwner: boolean;
  displayName: string;
  handle: string;
  bio: string | null;
  image: string | null;
  favoriteClub: string | null;
  followerCount: number;
  followingCount: number;
  followingUsers: Array<{ handle: string; displayName: string }>;
  canFollow: boolean;
  isFollowing: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const lang = searchParams.get("lang") === "fr" ? "fr" : "en";

  const [editing, setEditing] = useState(false);
  const persistedImage = normalizeImageUrl(image);
  const [nextDisplayName, setNextDisplayName] = useState(displayName);
  const [nextImage, setNextImage] = useState(persistedImage ?? "");
  const [nextFavoriteClub, setNextFavoriteClub] = useState(favoriteClub ?? "");
  const [saving, setSaving] = useState(false);
  const [following, setFollowing] = useState(isFollowing);
  const [followBusy, setFollowBusy] = useState(false);
  const [showFollowingList, setShowFollowingList] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const profileUpload = usePhotoUpload();

  const t = {
    favoriteClub: lang === "fr" ? "Club favori" : "Favorite club",
    editProfile: lang === "fr" ? "Modifier le profil" : "Edit profile",
    save: lang === "fr" ? "Enregistrer" : "Save",
    cancel: lang === "fr" ? "Annuler" : "Cancel",
    displayName: lang === "fr" ? "Nom affiché" : "Display name",
    photo: lang === "fr" ? "Photo de profil" : "Profile photo",
    choosePhoto: lang === "fr" ? "Importer une photo" : "Upload photo",
    photoHint:
      lang === "fr"
        ? "Choisis une image depuis ton appareil."
        : "Pick an image from your device.",
    photoUploading:
      lang === "fr"
        ? "Upload de la photo en cours..."
        : "Profile photo upload in progress...",
    photoProcessing:
      lang === "fr"
        ? "Traitement de la photo..."
        : "Processing photo...",
    invalidPhoto:
      lang === "fr"
        ? "Le fichier sélectionné n'est pas une image."
        : "Selected file is not an image.",
    waitPhotoReady:
      lang === "fr"
        ? "Attends que la photo de profil soit prête avant d'enregistrer."
        : "Wait until the profile photo is ready before saving.",
    saveError: lang === "fr" ? "Impossible d'enregistrer." : "Could not save.",
    followers: lang === "fr" ? "abonnés" : "followers",
    following: lang === "fr" ? "abonnements" : "following",
    follow: lang === "fr" ? "Suivre" : "Follow",
    unfollow: lang === "fr" ? "Ne plus suivre" : "Unfollow",
    followError:
      lang === "fr"
        ? "Impossible de mettre à jour le suivi."
        : "Could not update follow state.",
    emptyFollowing:
      lang === "fr" ? "Tu ne suis personne pour le moment." : "You are not following anyone yet.",
  };

  const uploadIsBusy =
    profileUpload.state.status === "compressing" ||
    profileUpload.state.status === "uploading" ||
    profileUpload.state.status === "processing";

  useEffect(() => {
    if (profileUpload.state.status === "ready") {
      const persistedUrl =
        profileUpload.state.mediumUrl ??
        profileUpload.state.smallUrl ??
        profileUpload.state.thumbUrl ??
        null;
      if (persistedUrl) {
        setNextImage(persistedUrl);
      }
      return;
    }
    if (profileUpload.state.status === "error" && profileUpload.state.error) {
      setError(profileUpload.state.error);
    }
  }, [
    profileUpload.state.error,
    profileUpload.state.mediumUrl,
    profileUpload.state.smallUrl,
    profileUpload.state.status,
    profileUpload.state.thumbUrl,
  ]);

  useEffect(() => {
    setFollowing(isFollowing);
  }, [isFollowing]);

  async function onSelectPhoto(file: File) {
    if (!file.type.startsWith("image/")) {
      setError(t.invalidPhoto);
      return;
    }

    setError(null);
    await profileUpload.upload(file);
  }

  async function onSave() {
    setError(null);
    if (uploadIsBusy) {
      setError(t.waitPhotoReady);
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/profile/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: nextDisplayName,
          image: normalizeImageUrl(nextImage) ?? "",
          favoriteClub: nextFavoriteClub,
        }),
      });
      if (!response.ok) {
        setError(t.saveError);
        return;
      }
      setEditing(false);
      router.refresh();
    } catch {
      setError(t.saveError);
    } finally {
      setSaving(false);
    }
  }

  async function onFollowToggle() {
    if (!canFollow) return;
    setError(null);
    setFollowBusy(true);
    try {
      const response = await fetch(`/api/profiles/${encodeURIComponent(handle)}/follow`, {
        method: following ? "DELETE" : "POST",
      });
      if (!response.ok) {
        setError(t.followError);
        return;
      }
      setFollowing(value => !value);
      router.refresh();
    } catch {
      setError(t.followError);
    } finally {
      setFollowBusy(false);
    }
  }

  return (
    <header className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-3">
          {persistedImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={persistedImage} alt={displayName} className="h-12 w-12 rounded-full object-cover" />
          ) : (
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-sm font-semibold uppercase tracking-[0.12em] text-white/85">
              {initials(displayName)}
            </span>
          )}
          <div className="space-y-1.5">
            <h1 className="font-ticker text-[1.45rem] font-bold leading-[0.95] tracking-tight text-white md:text-[1.8rem]">
              {displayName}
            </h1>
            <p className="text-sm text-white/50 font-sans">
              @{handle}
              {favoriteClub ? (
                <>
                  <span className="mx-2 text-white/30">·</span>
                  <span className="text-[11px] uppercase tracking-[0.2em] text-white/50">
                    <span className="text-white/85">{favoriteClub}</span>
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-2">
          {canFollow ? (
            <button
              type="button"
              onClick={() => void onFollowToggle()}
              disabled={followBusy}
              className="inline-flex items-center justify-center rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/72 transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {following ? t.unfollow : t.follow}
            </button>
          ) : null}
          {isOwner && !editing ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center justify-center rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/72 transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
            >
              {t.editProfile}
            </button>
          ) : null}
        </div>
      </div>
      <div className="inline-flex items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-white/55">
        <span className="font-semibold text-white/75">{followerCount}</span>
        <span>{t.followers}</span>
        {isOwner ? (
          <button
            type="button"
            onClick={() => setShowFollowingList(value => !value)}
            className="inline-flex items-center gap-2 text-white/60 transition-colors hover:text-white"
          >
            <span className="font-semibold text-white/75">{followingCount}</span>
            <span>{t.following}</span>
          </button>
        ) : (
          <>
            <span className="font-semibold text-white/75">{followingCount}</span>
            <span>{t.following}</span>
          </>
        )}
      </div>
      {bio ? <p className="text-sm text-white/80 max-w-xl leading-relaxed whitespace-pre-wrap">{bio}</p> : null}
      {isOwner && showFollowingList ? (
        <div className="max-w-xl rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          {followingUsers.length ? (
            <ul className="space-y-1.5">
              {followingUsers.map(user => (
                <li key={user.handle}>
                  <Link
                    href={`/profiles/${user.handle}`}
                    className="inline-flex items-center gap-2 text-sm text-white/75 transition-colors hover:text-white"
                  >
                    <span>@{user.handle}</span>
                    <span className="text-white/45">·</span>
                    <span className="text-white/65">{user.displayName}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-white/55">{t.emptyFollowing}</p>
          )}
        </div>
      ) : null}
      {isOwner ? (
        <div className="space-y-3">
          {editing ? (
            <div className="max-w-xl space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <label className="block space-y-1">
                <span className="text-[10px] uppercase tracking-[0.2em] text-white/45">{t.displayName}</span>
                <input
                  type="text"
                  value={nextDisplayName}
                  onChange={event => setNextDisplayName(event.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[10px] uppercase tracking-[0.2em] text-white/45">{t.photo}</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={event => {
                    const file = event.target.files?.[0];
                    if (file) {
                      void onSelectPhoto(file);
                    }
                    event.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/80 transition-colors hover:border-white/30 hover:text-white"
                >
                  {t.choosePhoto}
                </button>
                <p className="text-[11px] text-white/45">{t.photoHint}</p>
                {profileUpload.state.status === "uploading" ? (
                  <p className="text-[11px] text-white/55">{t.photoUploading}</p>
                ) : null}
                {profileUpload.state.status === "processing" ? (
                  <p className="text-[11px] text-white/55">{t.photoProcessing}</p>
                ) : null}
              </label>
              <label className="block space-y-1">
                <span className="text-[10px] uppercase tracking-[0.2em] text-white/45">{t.favoriteClub}</span>
                <input
                  type="text"
                  value={nextFavoriteClub}
                  onChange={event => setNextFavoriteClub(event.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white"
                />
              </label>
              {error ? <p className="text-xs text-red-200/90">{error}</p> : null}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void onSave()}
                  disabled={saving}
                  className="rounded-xl bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#1b3022] disabled:opacity-60"
                >
                  {t.save}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="text-[10px] uppercase tracking-[0.2em] text-white/55 hover:text-white"
                >
                  {t.cancel}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
