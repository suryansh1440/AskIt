import React from "react";
import Image from "next/image";
import fullLogo from "../../../public/askit_logo_cropped.png";
import iconLogo from "../../../public/askit_icon.png";

interface AskItLogoProps {
  variant?: "full" | "icon";
  size?: number;
  height?: number;
  width?: number;
  className?: string;
  alt?: string;
}

export default function AskItLogo({
  variant = "full",
  size = 28,
  height = 28,
  width,
  className = "",
  alt = "AskIt Logo",
}: AskItLogoProps) {
  if (variant === "icon") {
    return (
      <Image
        src={iconLogo}
        alt={alt}
        width={size}
        height={size}
        priority
        unoptimized
        className={`rounded-full object-cover shrink-0 select-none ${className}`}
      />
    );
  }

  // Full logo (aspect ratio is ~3.02 : 1)
  const calcWidth = width || Math.round(height * 3.02);

  return (
    <Image
      src={fullLogo}
      alt={alt}
      width={calcWidth}
      height={height}
      priority
      unoptimized
      className={`object-contain shrink-0 select-none ${className}`}
    />
  );
}
