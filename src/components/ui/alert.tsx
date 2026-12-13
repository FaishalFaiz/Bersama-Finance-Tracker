import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils/cn";

type Tone = "success" | "error" | "info";

interface AlertProps {
  tone?: Tone;
  children: React.ReactNode;
}

const tones: Record<Tone, { container: string; icon: string; iconName: string }> = {
  success: {
    container:
      "border-primary-container/30 bg-primary-container/10 text-on-primary-container",
    icon: "text-primary",
    iconName: "check_circle",
  },
  error: {
    container: "border-error/25 bg-error-container/40 text-on-error-container",
    icon: "text-error",
    iconName: "error",
  },
  info: {
    container:
      "border-outline-variant/40 bg-surface-container-low text-on-surface-variant",
    icon: "text-primary",
    iconName: "info",
  },
};

export function Alert({ tone = "info", children }: AlertProps) {
  const style = tones[tone];

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "font-body-md text-body-md flex items-start gap-2.5 rounded-xl border px-4 py-3",
        style.container,
      )}
    >
      <Icon
        name={style.iconName}
        filled
        className={cn("mt-0.5 text-[18px]", style.icon)}
      />
      <div className="flex-1">{children}</div>
    </div>
  );
}
