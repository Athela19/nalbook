import type { FormEvent, ReactNode } from "react";

interface FormProps {
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  action?: (formData: FormData) => void | Promise<void>;
  className?: string;
  children: ReactNode;
}

export default function Form({
  onSubmit,
  action,
  className = "flex flex-col gap-4",
  children,
}: FormProps) {
  return (
    <form onSubmit={onSubmit} action={action} className={className}>
      {children}
    </form>
  );
}
