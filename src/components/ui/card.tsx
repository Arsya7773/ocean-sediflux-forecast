import * as React from "react";
import { cn } from "@/lib/utils";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  accent?: React.ReactNode;
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, title, subtitle, accent, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        // Outer Container: Membuat ketebalan garis tepi magis sebesar 1px
        "group relative rounded-xl p-[1px] overflow-hidden transition-all duration-500 ease-out",
        "hover:shadow-2xl hover:shadow-cyan-500/10 hover:-translate-y-0.5",
        "animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-2 duration-500",
        className
      )}
    >
      {/* Sparkle Glow Track: Animasi putaran cahaya gradien warna samudera */}
      <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_35%,#0ea5e9_45%,#00adb5_50%,#14b8a6_55%,transparent_85%)] animate-[spin_8s_linear_infinite] opacity-25 group-hover:opacity-100 group-hover:animate-[spin_4s_linear_infinite] transition-all duration-700 pointer-events-none z-0" />
      
      {/* Inner Mask Shield: Melindungi konten grafik/teks di atasnya */}
      <div className="w-full h-full bg-card text-card-foreground rounded-[11px] relative z-10 flex flex-col" {...props}>
        {(title || subtitle || accent) ? (
          <>
            <div className="flex flex-col space-y-1.5 p-6 border-b border-border/30">
              <div className="flex items-center justify-between gap-2">
                {title && <div className="font-semibold leading-none tracking-tight text-foreground">{title}</div>}
                {accent && <div className="shrink-0">{accent}</div>}
              </div>
              {subtitle && <div className="text-sm text-muted-foreground font-medium">{subtitle}</div>}
            </div>
            <div className="p-6 pt-4 flex-1 flex flex-col">{children}</div>
          </>
        ) : (
          children
        )}
      </div>
    </div>
  ),
);
Card.displayName = "Card";

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex flex-col space-y-1.5 p-6 border-b border-border/30", className)} {...props} />
  ),
);
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("font-semibold leading-none tracking-tight text-foreground", className)} {...props} />
  ),
);
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("text-sm text-muted-foreground font-medium", className)} {...props} />
  ),
);
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("p-6 pt-4", className)} {...props} />
  ),
);
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex items-center p-6 pt-0 border-t border-border/30", className)} {...props} />
  ),
);
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };