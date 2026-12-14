import React from "react";
import { cn } from "@/lib/utils";
import { usePlatformSettings, resolveBrandingAsset } from "@/hooks/use-platform-settings";


interface BrandingLogoProps {
  className?: string;
  logoClassName?: string;
  textClassName?: string;
  showText?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "sidebar" | "auth" | "admin";
}

export function BrandingLogo({
  className,
  logoClassName,
  textClassName,
  showText = true,
  size = "md",
  variant = "sidebar",
}: BrandingLogoProps) {
  const { logoUrl, platformName, sidebarName } = usePlatformSettings();

  const LOGO_URL = resolveBrandingAsset(logoUrl, "logo");




  const sizeClasses = {
    sm: {
      container: "h-8 w-8",
      logo: "h-6 w-6",
      text: "text-base",
    },
    md: {
      container: "h-9 w-9",
      logo: "h-7 w-7",
      text: "text-lg",
    },
    lg: {
      container: "h-12 w-12",
      logo: "h-9 w-9",
      text: "text-xl",
    },
    xl: {
      container: "h-16 w-16",
      logo: "h-12 w-12",
      text: "text-2xl",
    },
    sidebar: {
      container: "w-16 h-16 md:w-16 md:h-16",
      logo: "h-full w-full",
      text: "text-base",
    },
  };

  const currentSize = (variant === "sidebar" || variant === "admin") ? sizeClasses.sidebar : sizeClasses[size];

  return (
    <div
      className={cn(
        "flex overflow-hidden",
        (variant === "sidebar" || variant === "admin")
          ? "flex-col items-center justify-center text-center gap-2"
          : "flex-row items-center gap-3",
        className
      )}
    >
      <div
        className={cn(
          "shrink-0 grid place-items-center overflow-hidden font-black text-[var(--color-background)] shadow-lg shadow-primary/10 border-2 border-primary/40",
          variant === "sidebar" || variant === "admin"
            ? "rounded-full"
            : "rounded-xl bg-gradient-to-br from-primary to-[var(--color-gold-2)]",
          currentSize.container,
          logoClassName
        )}
      >
        {LOGO_URL ? (
          <img
            src={LOGO_URL}
            alt="Logo"
            className={cn(
              "h-full w-full",
              variant === "sidebar" || variant === "admin" ? "object-cover object-center" : "object-contain p-1"
            )}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary to-[var(--color-gold-2)]">
            <span className={cn(size === "xl" || variant === "sidebar" || variant === "admin" ? "text-2xl" : "text-base")}>
              {(variant === "sidebar" || variant === "admin" ? sidebarName : platformName)?.[0] || "S"}
            </span>
          </div>
        )}
      </div>

      {showText && (
        <div
          className={cn(
            "font-extrabold tracking-tight leading-tight transition-all duration-300",
            (variant === "sidebar" || variant === "admin") && "mt-1",
            variant === "sidebar" &&
              "xl:opacity-100 xl:translate-x-0 opacity-0 -translate-x-4 lg:group-hover/sidebar:opacity-100 lg:group-hover/sidebar:translate-x-0",
            textClassName
          )}
        >
          <span
            className={cn(
              "block text-foreground whitespace-pre-wrap break-words",
              (variant === "sidebar" || variant === "admin") ? "max-w-[140px] text-center" : "max-w-[160px]",
              currentSize.text
            )}
          >
            {variant === "sidebar" || variant === "admin" ? sidebarName : platformName}
            {variant === "admin" && (
              <span className="ml-2 inline-block px-1.5 py-0.5 rounded-full bg-primary/10 text-[9px] font-bold border border-primary/20 align-middle">
                Admin
              </span>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
