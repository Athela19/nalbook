import type { ReactNode } from "react";
import { getWhatsAppUrl } from "@/lib/whatsapp";

type WhatsAppLinkProps = {
  children: ReactNode;
  message?: string;
  className?: string;
};

export function WhatsAppLink({
  children,
  message,
  className,
}: WhatsAppLinkProps) {
  const href = getWhatsAppUrl(message);

  if (!href) return <span className={className}>{children}</span>;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
    </a>
  );
}
