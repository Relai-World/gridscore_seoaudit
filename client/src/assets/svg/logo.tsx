// Use the new Relai logo from public assets
const relaiLogo = "/relai-logo-new.png";

export function RelaiLogo({ className = "h-8", dark = false }: { className?: string; dark?: boolean }) {
  return (
    <div className="flex items-center">
      <img
        src={relaiLogo}
        alt="relai"
        className={className}
        style={{
          width: 'auto',
          height: '56px',
          maxWidth: '160px',
          objectFit: 'contain',
          filter: dark ? 'brightness(0) invert(1)' : 'none'
        }}
      />
    </div>
  );
}
