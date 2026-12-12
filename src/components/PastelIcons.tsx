import React from 'react';

export function ClayMascotAvatar({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="bgAv" cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E6D8FA" />
        </radialGradient>
        <radialGradient id="skinAv" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFE8D6" />
          <stop offset="100%" stopColor="#F4C7A9" />
        </radialGradient>
        <linearGradient id="hairAv" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9C6B4E" />
          <stop offset="100%" stopColor="#6D4530" />
        </linearGradient>
        <linearGradient id="shirtAv" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C1A3F7" />
          <stop offset="100%" stopColor="#9269E3" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill="url(#bgAv)" stroke="#FFFFFF" strokeWidth="3" />
      <path d="M24 85 C26 67, 37 62, 50 62 C63 62, 74 67, 76 85 Z" fill="url(#shirtAv)" />
      <circle cx="50" cy="40" r="24" fill="url(#hairAv)" />
      <circle cx="30" cy="45" r="9" fill="url(#hairAv)" />
      <circle cx="70" cy="45" r="9" fill="url(#hairAv)" />
      <circle cx="50" cy="44" r="18" fill="url(#skinAv)" />
      <path d="M32 39 C34 26, 52 24, 67 34 C61 31, 46 31, 32 39 Z" fill="url(#hairAv)" />
      <circle cx="43" cy="45" r="2.6" fill="#2E2235" />
      <circle cx="57" cy="45" r="2.6" fill="#2E2235" />
      <circle cx="43.8" cy="44" r="0.9" fill="#FFFFFF" />
      <circle cx="57.8" cy="44" r="0.9" fill="#FFFFFF" />
      <ellipse cx="38" cy="50" rx="3.2" ry="1.8" fill="#F69CA7" opacity="0.55" />
      <ellipse cx="62" cy="50" rx="3.2" ry="1.8" fill="#F69CA7" opacity="0.55" />
      <path d="M45 52 Q50 56 55 52" stroke="#9C5748" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      {/* Cute waving cloud accent */}
      <circle cx="78" cy="72" r="9" fill="#FFFFFF" />
      <circle cx="85" cy="74" r="6" fill="#FFFFFF" />
      <circle cx="73" cy="75" r="5.5" fill="#FFFFFF" />
    </svg>
  );
}

export function ClayBucketIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="kLav" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C9AEF8" />
          <stop offset="100%" stopColor="#946AE6" />
        </linearGradient>
      </defs>
      <rect x="10" y="10" width="44" height="44" rx="14" fill="url(#kLav)" />
      <rect x="18" y="18" width="28" height="28" rx="8" fill="#FAF6FF" />
      <path d="M24 27 H40 M24 33 H37 M24 39 H33" stroke="#946AE6" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function ClayFolderKpiIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="kPeach" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F99AA7" />
          <stop offset="100%" stopColor="#E66C7E" />
        </linearGradient>
      </defs>
      <path d="M8 20 C8 15 12 12 17 12 H27 L32 18 H47 C52 18 56 22 56 27 V46 C56 51 52 54 47 54 H17 C12 54 8 51 8 46 V20 Z" fill="url(#kPeach)" />
      <rect x="14" y="25" width="36" height="23" rx="6" fill="#FFF7F6" />
      <circle cx="25" cy="36" r="3" fill="#E66C7E" />
      <rect x="31" y="34" width="13" height="4" rx="2" fill="#F5A8B3" />
    </svg>
  );
}

export function ClayFileKpiIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="kMint" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7DE0A5" />
          <stop offset="100%" stopColor="#46B877" />
        </linearGradient>
      </defs>
      <rect x="14" y="9" width="36" height="46" rx="11" fill="url(#kMint)" />
      <path d="M23 24 H41 M23 32 H41 M23 40 H34" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function ClayStarStorageIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="kGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE17D" />
          <stop offset="100%" stopColor="#F5B841" />
        </linearGradient>
      </defs>
      <path
        d="M32 9 L38.6 22.4 L53.4 24.5 L42.7 34.9 L45.2 49.6 L32 42.6 L18.8 49.6 L21.3 34.9 L10.6 24.5 L25.4 22.4 Z"
        fill="url(#kGold)"
        stroke="#F5B841"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ClaySproutPot({ className = 'w-12 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <path d="M32 34 V20" stroke="#53B87D" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="24" cy="20" rx="8" ry="5" transform="rotate(-24 24 20)" fill="#7AD9A0" />
      <ellipse cx="40" cy="18" rx="8" ry="5" transform="rotate(24 40 18)" fill="#58C183" />
      <rect x="18" y="33" width="28" height="22" rx="7" fill="#F8A8B2" />
      <rect x="16" y="31" width="32" height="7" rx="3.5" fill="#FBBEC6" />
      <circle cx="27" cy="44" r="1.8" fill="#462F38" />
      <circle cx="37" cy="44" r="1.8" fill="#462F38" />
      <path d="M30 47 Q32 49 34 47" stroke="#462F38" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function ClayFolderBadge({ colorIndex }: { colorIndex: number }) {
  const palettes = [
    ['#C8B1F8', '#9D79EC'], // Lavender
    ['#FBB5C0', '#EA7C8F'], // Peach pink
    ['#8AE0AF', '#51BD82'], // Mint
    ['#FDE084', '#EEB643'], // Butter yellow
  ];
  const [c1, c2] = palettes[colorIndex % palettes.length];
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" fill="none" aria-hidden="true">
      <path d="M4 11 C4 8 6.5 6 9.5 6 H15 L18 9.5 H26.5 C29.5 9.5 32 12 32 15 V26 C32 29 29.5 31 26.5 31 H9.5 C6.5 31 4 29 4 26 V11 Z" fill={c2} />
      <rect x="6" y="13" width="24" height="15" rx="4" fill={c1} />
    </svg>
  );
}
