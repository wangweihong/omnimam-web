import * as React from "react";
import { cn } from "@/lib/utils";

type SliderProps = Omit<React.ComponentPropsWithoutRef<"input">, "type" | "onChange"> & {
  onValueChange?: (value: number) => void;
};

export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(function Slider({ className, onValueChange, ...props }, ref) {
  return (
    <input
      ref={ref}
      type="range"
      className={cn("ui-slider", className)}
      onChange={(event) => onValueChange?.(event.currentTarget.valueAsNumber)}
      {...props}
    />
  );
});
