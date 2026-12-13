import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils/cn";

interface SubmitButtonProps {
  children: React.ReactNode;
  pending?: boolean;
  icon?: string;
  className?: string;
}

export function SubmitButton({
  children,
  pending = false,
  icon = "arrow_forward",
  className,
}: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "ambient-shadow bg-primary-container font-label-lg text-label-lg text-on-primary hover:bg-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 font-semibold transition-all duration-200 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70",
        className,
      )}
    >
      {pending ? (
        <>
          <span className="border-on-primary/40 border-t-on-primary h-4 w-4 animate-spin rounded-full border-2" />
          <span>Memproses…</span>
        </>
      ) : (
        <>
          <span>{children}</span>
          <Icon name={icon} className="text-[18px]" />
        </>
      )}
    </button>
  );
}
