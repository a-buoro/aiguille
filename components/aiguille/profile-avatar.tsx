import {
  isCustomProfileImage,
  profileAvatarMonogram,
} from "@/lib/profile/avatar";
import { cn } from "@/lib/utils";

type ProfileAvatarProps = {
  displayName: string;
  handle?: string;
  imageUrl?: string | null;
  className?: string;
  textClassName?: string;
};

export function ProfileAvatar({
  displayName,
  handle,
  imageUrl,
  className,
  textClassName,
}: ProfileAvatarProps) {
  const customImage = isCustomProfileImage(imageUrl) ? imageUrl!.trim() : null;
  const monogram = profileAvatarMonogram(displayName, handle);

  if (customImage) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 overflow-hidden rounded-full border border-white/10 bg-white/[0.03]",
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={customImage}
          alt={displayName}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] font-ticker font-bold uppercase text-white/85",
        className,
      )}
      aria-hidden={!displayName}
      title={displayName}
    >
      <span className={cn("leading-none", textClassName)}>{monogram}</span>
    </span>
  );
}
