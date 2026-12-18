"use client";

import { useState } from "react";
import { cn } from "cn";

import { getUserInitials } from "@/lib/navigation";

export interface NavbarAvatarProps {
  name: string;
  imageUrl?: string | null;
  className?: string;
}

export function NavbarAvatar({
  name,
  imageUrl,
  className,
}: NavbarAvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const displayImage = imageUrl && !imageFailed ? imageUrl : null;

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-xs font-semibold text-primary-foreground",
        className
      )}
    >
      {displayImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={displayImage}
          alt={name}
          className="size-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        getUserInitials(name)
      )}
    </span>
  );
}
