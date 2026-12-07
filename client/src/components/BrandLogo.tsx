interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-8 w-8 shrink-0"
      >
        <rect x="1.5" y="1.5" width="29" height="29" rx="8.5" fill="#0D7377" />
        <rect
          x="1.5"
          y="1.5"
          width="29"
          height="29"
          rx="8.5"
          stroke="#0A5A5E"
          strokeOpacity="0.25"
        />
        {/* Architectural triage aperture cross */}
        <rect x="14.5" y="6.75" width="3" height="5.5" rx="1.5" fill="#FFFFFF" />
        <rect x="14.5" y="19.75" width="3" height="5.5" rx="1.5" fill="#FFFFFF" />
        <rect x="6.75" y="14.5" width="5.5" height="3" rx="1.5" fill="#FFFFFF" />
        <rect x="19.75" y="14.5" width="5.5" height="3" rx="1.5" fill="#FFFFFF" />
        {/* Precision focal diamond */}
        <rect
          x="14.1"
          y="14.1"
          width="3.8"
          height="3.8"
          rx="0.9"
          transform="rotate(45 16 16)"
          fill="#F4A293"
        />
      </svg>

      <div className="flex flex-col leading-none">
        <span className="font-display text-[17px] font-bold tracking-[-0.02em] text-[#0F292E]">
          Crisis<span className="text-[#0D7377]">Sense</span>
        </span>
        {!compact && (
          <span className="mt-0.5 text-[11px] font-medium tracking-tight text-[#5C6F75]">
            Clinical Triage Command
          </span>
        )}
      </div>
    </div>
  );
}
