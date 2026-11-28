import Image from "next/image";

export function BrandLockup({
  size = "md",
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: { logo: 24, text: "text-lg" },
    md: { logo: 30, text: "text-xl" },
    lg: { logo: 36, text: "text-2xl" },
  } as const;
  const cfg = sizes[size];
  
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Image
        src="/logo.png"
        alt="NalBook"
        width={cfg.logo}
        height={cfg.logo}
        priority
        className="shrink-0"
      />
      <h1 className={`${cfg.text} font-bold tracking-tight text-zinc-900`}>
        NalBook
      </h1>
    </div>
  );
}