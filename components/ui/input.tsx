import * as React from "react";
import { cn } from "@/lib/utils";

const inputClasses =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 file:mr-2 file:border-0 file:bg-secondary file:px-2 file:py-0.5 file:text-xs file:rounded file:text-foreground";

function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputClasses, className)} {...props} />;
}

function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(inputClasses, "min-h-[90px] py-2", className)}
      {...props}
    />
  );
}

function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(inputClasses, "cursor-pointer appearance-none", className)}
      {...props}
    >
      {children}
    </select>
  );
}

function Label({
  className,
  children,
  htmlFor,
}: {
  className?: string;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        "mb-1.5 block text-sm font-medium leading-none text-foreground/90",
        className,
      )}
    >
      {children}
    </label>
  );
}

export { Input, Textarea, Select, Label, inputClasses };
