import * as React from "react"

const TooltipProvider = ({ children }: { children: React.ReactNode }) => <>{children}</>;
const TooltipRoot = ({ children }: { children: React.ReactNode }) => <div className="relative group inline-block">{children}</div>;
const TooltipTrigger = ({ children, ...props }: any) => <div {...props}>{children}</div>;
const TooltipContent = ({ children, className, ...props }: any) => (
  <div className={`invisible group-hover:visible absolute z-50 overflow-hidden rounded-md bg-slate-900 px-3 py-1.5 text-xs text-slate-50 animate-in fade-in-0 zoom-in-95 ${className}`} {...props}>
    {children}
  </div>
);

export { TooltipRoot as Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }