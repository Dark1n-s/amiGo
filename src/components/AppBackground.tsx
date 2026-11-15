interface AppBackgroundProps {
  variant?: 'hero' | 'studio';
}

export function AppBackground({ variant = 'studio' }: AppBackgroundProps) {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[#090908]">
      <div
        className={`absolute inset-0 ${
          variant === 'hero' ? 'bg-beams-hero' : 'bg-beams-studio'
        }`}
      />
      <div className="absolute inset-0 bg-dot-matrix bg-dot-fade" />
      <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#dfc296]/30 to-transparent" />
      <div className="absolute inset-0 bg-noise opacity-[0.028] mix-blend-overlay" />
    </div>
  );
}