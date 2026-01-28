import { AlertCircle, CheckCircle2, AlertTriangle, Info } from "lucide-react";
import { Card } from "@/components/ui/card";

type LogEntry = {
  timestamp: string;
  level: "info" | "warning" | "error" | "success";
  message: string;
};

interface LogViewerProps {
  logs: LogEntry[];
  title?: string;
}

export function LogViewer({ logs, title = "Processing Logs" }: LogViewerProps) {
  const getLogIcon = (level: string) => {
    switch (level) {
      case "success":
        return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case "error":
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-amber-600" />;
      case "info":
      default:
        return <Info className="w-4 h-4 text-blue-600" />;
    }
  };

  const getLogColor = (level: string) => {
    switch (level) {
      case "success":
        return "bg-green-50 border-green-200";
      case "error":
        return "bg-red-50 border-red-200";
      case "warning":
        return "bg-amber-50 border-amber-200";
      case "info":
      default:
        return "bg-blue-50 border-blue-200";
    }
  };

  const getTextColor = (level: string) => {
    switch (level) {
      case "success":
        return "text-green-900";
      case "error":
        return "text-red-900";
      case "warning":
        return "text-amber-900";
      case "info":
      default:
        return "text-blue-900";
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  };

  if (logs.length === 0) {
    return null;
  }

  return (
    <Card className="p-6 bg-slate-50 border-slate-200">
      <h3 className="font-semibold text-slate-900 mb-4">{title}</h3>
      <div className="space-y-2 max-h-96 overflow-y-auto font-mono text-sm">
        {logs.map((log, index) => (
          <div
            key={index}
            className={`flex items-start gap-3 p-3 rounded border ${getLogColor(log.level)}`}
          >
            <div className="flex-shrink-0 mt-0.5">
              {getLogIcon(log.level)}
            </div>
            <div className="flex-1 min-w-0">
              <div className={`flex items-center gap-2 ${getTextColor(log.level)}`}>
                <span className="font-medium uppercase text-xs">
                  {log.level}
                </span>
                <span className="text-xs opacity-75">
                  {formatTime(log.timestamp)}
                </span>
              </div>
              <p className={`mt-1 text-xs break-words ${getTextColor(log.level)}`}>
                {log.message}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
