import { Button as BaseButton } from "@base-ui/react/button";
import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import { cn } from "cn";
import type { ComponentProps } from "react";

const buttonVariants = cva(
  "inline-flex h-8 shrink-0 items-center justify-center gap-2 rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        outline: "border bg-transparent hover:bg-accent",
        ghost: "bg-transparent hover:bg-accent",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export const Button = ({
  className,
  variant,
  ...props
}: ComponentProps<typeof BaseButton> & VariantProps<typeof buttonVariants>) => (
  <BaseButton
    className={cn(buttonVariants({ variant }), className)}
    {...props}
  />
);
