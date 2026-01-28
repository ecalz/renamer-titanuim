import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle2 } from "lucide-react";

type Column = {
  letter: string;
  index: number;
  headerValue: string;
};

interface ColumnSelectorProps {
  columns: Column[];
  selectedColumn: string | null;
  onSelectColumn: (column: string) => void;
  isLoading?: boolean;
}

export function ColumnSelector({
  columns,
  selectedColumn,
  onSelectColumn,
  isLoading = false,
}: ColumnSelectorProps) {
  if (columns.length === 0) {
    return null;
  }

  return (
    <Card className="p-6 bg-blue-50 border-blue-200">
      <div className="mb-4">
        <h3 className="font-semibold text-slate-900 mb-2">Select Column for Expense Names</h3>
        <p className="text-sm text-slate-600">
          Choose which column contains the meaningful expense descriptions
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
        {columns.map((col) => (
          <button
            key={col.letter}
            onClick={() => onSelectColumn(col.letter)}
            disabled={isLoading}
            className={`p-3 rounded-lg border-2 transition-all text-left ${
              selectedColumn === col.letter
                ? "border-blue-600 bg-blue-100"
                : "border-slate-200 bg-white hover:border-slate-300"
            } ${isLoading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
          >
            <div className="flex items-start gap-2">
              {selectedColumn === col.letter ? (
                <CheckCircle2 className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              ) : (
                <div className="w-4 h-4 border border-slate-300 rounded-full flex-shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="font-medium text-slate-900 text-sm">
                  Column {col.letter}
                </div>
                <div className="text-xs text-slate-600 truncate">
                  {col.headerValue}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {selectedColumn && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-green-900">
              Column {selectedColumn} selected
            </p>
            <p className="text-xs text-green-700">
              {columns.find((c) => c.letter === selectedColumn)?.headerValue}
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}
