"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type StarLayerProps = React.ComponentProps<"div"> & {
  count?: number;
  size?: number;
  duration?: number;
  starColor?: string;
};

function generateStars(count: number, starColor: string) {
  // Deterministic PRNG so SSR and client match cleanly with low paint cost
  const shadows: string[] = [];
  let seed = count * 7919 + 104729;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const x = Math.floor(nextRand() * 2400);
    const y = Math.floor(nextRand() * 1200);
    shadows.push(`${x}px ${y}px ${starColor}`);
  }
  return shadows.join(", ");
}

function StarLayer({
  count = 60,
  size = 1,
  duration = 90,
  starColor = "#fff",
  className,
  style,
  ...props
}: StarLayerProps) {
  const boxShadow = React.useMemo(
    () => generateStars(Math.min(count, 80), starColor),
    [count, starColor]
  );

  return (
    <div
      data-slot="star-layer"
      style={{
        animation: `star-drift ${duration}s linear infinite`,
        willChange: "transform",
        ...style,
      }}
      className={cn("absolute top-0 left-0 w-full h-[1200px] pointer-events-none", className)}
      {...props}
    >
      <div
        className="absolute bg-transparent rounded-full"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          boxShadow,
        }}
      />
      <div
        className="absolute bg-transparent rounded-full top-[1200px]"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          boxShadow,
        }}
      />
    </div>
  );
}

type StarsBackgroundProps = React.ComponentProps<"div"> & {
  factor?: number;
  speed?: number;
  starColor?: string;
  pointerEvents?: boolean;
};

function StarsBackground({
  children,
  className,
  speed = 60,
  starColor = "#fff",
  pointerEvents = false,
  ...props
}: StarsBackgroundProps) {
  return (
    <div
      data-slot="stars-background"
      className={cn(
        "relative size-full overflow-hidden",
        pointerEvents ? "pointer-events-auto" : "pointer-events-none",
        className
      )}
      {...props}
    >
      <div className="absolute inset-0 pointer-events-none">
        <StarLayer count={70} size={1} duration={speed} starColor={starColor} />
        <StarLayer count={35} size={2} duration={speed * 1.8} starColor={starColor} />
        <StarLayer count={15} size={2.5} duration={speed * 2.5} starColor={starColor} />
      </div>
      {children}
    </div>
  );
}

export { StarLayer, StarsBackground, type StarLayerProps, type StarsBackgroundProps };
