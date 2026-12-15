import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function Card({ children, className, ...props }: CardProps) {
  return (
    <div
      {...props}
      className={cn(
        "bg-surface-container-low border-outline-variant/50 rounded-xl border p-6 ambient-shadow",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  children,
  className,
}: HTMLAttributes<HTMLDivElement> & { children: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col space-y-1.5 pb-6", className)}>
      {children}
    </div>
  );
}

export function CardTitle({
  children,
  className,
}: HTMLAttributes<HTMLHeadingElement> & { children: React.ReactNode }) {
  return (
    <h3
      className={cn(
        "font-headline-md text-headline-md text-on-surface tracking-tight",
        className,
      )}
    >
      {children}
    </h3>
  );
}

export function CardContent({
  children,
  className,
}: HTMLAttributes<HTMLDivElement> & { children: React.ReactNode }) {
  return (
    <div className={cn("pt-6", className)}>{children}</div>
  );
}