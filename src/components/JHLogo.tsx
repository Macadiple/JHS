interface JHLogoProps {
  size?: 'sm' | 'md';
  subtitleColor?: 'cream' | 'crimson';
}

export function JHLogo({ size = 'md', subtitleColor = 'cream' }: JHLogoProps) {
  const markSize = size === 'sm' ? 'w-8 h-7 sm:w-10 sm:h-9' : 'w-12 h-11';
  const titleSize = size === 'sm' ? 'text-[15px] sm:text-lg' : 'text-[21px]';
  const subSize = size === 'sm' ? 'text-[7px] sm:text-[8.5px]' : 'text-[9.5px]';
  const subTracking =
    size === 'sm' ? 'tracking-[0.16em] sm:tracking-[0.23em]' : 'tracking-[0.23em]';

  return (
    <div className={`inline-flex items-center ${size === 'sm' ? 'gap-2 sm:gap-3' : 'gap-3'} shrink-0 select-none`}>
      {/* Shared-stem JH monogram with diagonal split: Crisp White J to Crimson Red H */}
      <svg
        className={`${markSize} shrink-0`}
        viewBox="0 0 64 58"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* J letterform in Crisp White (#FFFFFF) with rounded U-hook and tall shared stem */}
        <path
          d="M22 4H30V39C30 47.2843 24.4036 54 16.5 54C8.59644 54 4 47.8 4 39.5V34H12V39.2C12 43.4 13.9 46 17 46C20.1 46 22 43.4 22 39V4Z"
          fill="#FFFFFF"
        />
        {/* H crossbar + right stem in Crimson Red (#C1292E) with clean 45-degree diagonal split across shared stem */}
        <path
          d="M22 24H49V4H57V54H49V32H30L22 24Z"
          fill="#C1292E"
        />
      </svg>

      <div className="leading-none">
        <div
          className={`font-slab font-bold tracking-[0.06em] ${titleSize} text-white whitespace-nowrap`}
        >
          JANATA
        </div>
        <div
          className={`font-sans font-semibold ${subSize} ${subTracking} uppercase mt-1 whitespace-nowrap ${
            subtitleColor === 'crimson' ? 'text-[#E35D61]' : 'text-[#F7F4EC]/80'
          }`}
        >
          HARDWARE STORE
        </div>
      </div>
    </div>
  );
}
