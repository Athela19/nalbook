import { FiTool } from "react-icons/fi";

export default function DevelopmentPlaceholder({ title }: { title: string }) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="flex w-full max-w-lg flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-inverse px-6 py-12 text-center">
        <span className="text-primary">
          <FiTool size={40} />
        </span>
        <h1 className="text-xl font-semibold text-primary">{title}</h1>
        <p className="text-sm text-zinc-500">
          Fitur ini sedang dalam proses development.
        </p>
      </div>
    </main>
  );
}
