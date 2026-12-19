export default function FormMessage({ text }: { text: string }) {
  return (
    <p role="alert" className="text-center text-sm font-medium text-primary">
      {text}
    </p>
  );
}
