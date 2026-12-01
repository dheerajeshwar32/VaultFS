import React, { useId } from "react";

interface VaultFSLogoProps {
  className?: string;
  size?: number;
}

/**
 * Bespoke VaultFS architectural brand mark:
 * An anodized space-black titanium squircle housing two precision-split
 * C1-continuous vault wings framing a luminous Apple Cobalt sector core.
 */
export const VaultFSLogo: React.FC<VaultFSLogoProps> = ({
  className = "",
  size = 38,
}) => {
  const uid = useId().replace(/:/g, "");
  const bgId = `vaultfs-bg-${uid}`;
  const rimId = `vaultfs-rim-${uid}`;
  const leftWingId = `vaultfs-wing-l-${uid}`;
  const rightWingId = `vaultfs-wing-r-${uid}`;
  const coreId = `vaultfs-core-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.14)] ${className}`}
    >
      <defs>
        {/* Anodized Space-Black Titanium Squircle */}
        <linearGradient id={bgId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2A2A31" />
          <stop offset="55%" stopColor="#1A1A1F" />
          <stop offset="100%" stopColor="#101014" />
        </linearGradient>

        {/* Top Metallic Specular Rim */}
        <linearGradient id={rimId} x1="20" y1="1" x2="20" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.03" />
        </linearGradient>

        {/* Sculpted Left Vault Wing */}
        <linearGradient id={leftWingId} x1="8.4" y1="11.5" x2="19.3" y2="28.9" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F1F5F9" />
        </linearGradient>

        {/* Sculpted Right Vault Wing */}
        <linearGradient id={rightWingId} x1="31.6" y1="11.5" x2="20.7" y2="28.9" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.94" />
          <stop offset="100%" stopColor="#CBD5E1" stopOpacity="0.88" />
        </linearGradient>

        {/* Active Cobalt Sector Key Core */}
        <linearGradient id={coreId} x1="20" y1="10.7" x2="20" y2="17.8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="45%" stopColor="#0A84FF" />
          <stop offset="100%" stopColor="#005AD2" />
        </linearGradient>
      </defs>

      {/* Squircle Vessel & Specular Rim */}
      <rect x="1" y="1" width="38" height="38" rx="10.5" fill={`url(#${bgId})`} />
      <rect x="1.5" y="1.5" width="37" height="37" rx="10" stroke={`url(#${rimId})`} strokeWidth="1" />

      {/* Left Vault Wing — exact 1.60 slope C1-continuous perimeter */}
      <path
        d="M 9.3 11.5 H 13.0 Q 13.9 11.5 14.25 12.06 L 18.95 19.58 Q 19.3 20.14 19.3 20.7 V 28.2 Q 19.3 28.94 18.9 28.3 L 8.75 12.06 Q 8.4 11.5 9.3 11.5 Z"
        fill={`url(#${leftWingId})`}
      />

      {/* Right Vault Wing — mirrored across 1.4px architectural split seam */}
      <path
        d="M 30.7 11.5 H 27.0 Q 26.1 11.5 25.75 12.06 L 21.05 19.58 Q 20.7 20.14 20.7 20.7 V 28.2 Q 20.7 28.94 21.1 28.3 L 31.25 12.06 Q 31.6 11.5 30.7 11.5 Z"
        fill={`url(#${rightWingId})`}
      />

      {/* Luminous Cobalt Sector Core nested inside the V cradle */}
      <path
        d="M 16.5 10.7 H 23.5 Q 24.4 10.7 24.0 11.34 L 20.4 17.10 Q 20.0 17.74 19.6 17.10 L 16.0 11.34 Q 15.6 10.7 16.5 10.7 Z"
        fill={`url(#${coreId})`}
      />
    </svg>
  );
};
