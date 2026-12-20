import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/shadcnui/button";
import { cn } from "@/lib/utils";

interface CreateAppButtonProps {
  variant?: "default" | "outline" | "secondary";
  size?: "sm" | "default" | "lg";
  className?: string;
  label?: string;
}

export const CreateAppButton = ({
  variant = "default",
  size = "sm",
  className,
  label = "Create Application",
}: CreateAppButtonProps) => {
  return (
    <Link
      href="/apps/new"
      className={cn(buttonVariants({ variant, size }), className)}
    >
      <Plus className="size-4" />
      <span>{label}</span>
    </Link>
  );
};
