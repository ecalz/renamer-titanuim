import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle2, Edit2, Save, X, FileText, Search } from "lucide-react";

interface MappingEditorProps {
  mappings: any[];
  excelOptions: string[];
  imageBuffers: any[];
  onMappingChange: (index: number, newName: string) => void;
}

export function MappingEditor({ mappings, excelOptions, imageBuffers, onMappingChange }: MappingEditorProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [zoomedFile, setZoomedFile] = useState<any | null>(null);

  const isPdf = (fileName: string) => fileName.toLowerCase().endsWith('.pdf');

  const getFileUrl = (fileData: any) => {
    const type = isPdf(fileData.originalName) ? "application/pdf" : "image/*";
    const blob = new Blob([new Uint8Array(fileData.buffer)], { type });
    return URL.createObjectURL(blob);
  };

  return (
    <div className="space-y-4">
      {mappings.map((mapping, index) => {
        const fileData = imageBuffers.find(i => i.originalName === mapping.originalName);
        if (!fileData) return null;

        const pdfMode = isPdf(mapping.originalName);
        const fileUrl = getFileUrl(fileData);

        return (
          <Card key={index} className={`p-4 border-2 ${mapping.status === "success" ? "border-green-200" : "border-amber-200"}`}>
            <div className="flex gap-4">
              
              {/* Thumbnail + Tooltip Section */}
              <div className="relative group flex-shrink-0 w-16 h-16 bg-slate-100 rounded border overflow-hidden cursor-zoom-in"
                   onClick={() => setZoomedFile(fileData)}>
                
                {pdfMode ? (
                  <div className="flex flex-col items-center justify-center h-full bg-slate-50">
                    <FileText className="w-8 h-8 text-red-500" />
                    <span className="text-[10px] font-bold text-red-600 mt-0.5">PDF</span>
                  </div>
                ) : (
                  <img src={fileUrl} className="w-full h-full object-cover" alt="Thumbnail" />
                )}

                {/* --- Hover Tooltip START --- */}
                <div className="absolute left-0 top-0 z-50 hidden group-hover:block pointer-events-none">
                  <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white p-2 rounded-xl shadow-2xl border w-[800px] h-[1000px]">
                    {pdfMode ? (
                      <iframe 
                        src={`${fileUrl}#toolbar=0&navpanes=0&scrollbar=0`} 
                        className="w-full h-full rounded-lg"
                      />
                    ) : (
                      <img src={fileUrl} className="max-w-full max-h-full object-contain mx-auto" />
                    )}
                  </div>
                </div>
                {/* --- Hover Tooltip END --- */}

                <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <Search className="w-4 h-4 text-white" />
                </div>
              </div>

              {/* Data Section */}
              <div className="flex-1">
                <p className="text-xs text-slate-500">Original: {mapping.originalName}</p>
                {editingIndex === index ? (
                  <div className="flex gap-2 mt-1">
                    <select 
                      value={editValue} 
                      onChange={(e) => setEditValue(e.target.value)}
                      className="flex-1 p-1 border rounded text-sm bg-white"
                    >
                      <option value="">-- Select name from Excel --</option>
                      {excelOptions.map((opt, i) => <option key={i} value={opt}>{opt}</option>)}
                    </select>
                    
                    {/* This button now correctly triggers the update and closes the edit mode */}
                    <Button 
                      size="sm" 
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                      onClick={() => { 
                        if (editValue) {
                          onMappingChange(index, editValue); 
                          setEditingIndex(null); 
                          setEditValue("");
                        }
                      }}
                    >
                      <Save className="w-4 h-4"/>
                    </Button>
                    
                    <Button size="sm" variant="outline" onClick={() => setEditingIndex(null)}>
                      <X className="w-4 h-4"/>
                    </Button>
                    </div>
  
                ) : (
                  <div className="flex items-center justify-between bg-white p-2 rounded border mt-1">
                    <div className="flex items-center gap-2">
                      {mapping.status === "success" ? 
                        <CheckCircle2 className="w-4 h-4 text-green-500" /> : 
                        <AlertCircle className="w-4 h-4 text-amber-500" />
                      }
                      <span className="text-sm font-bold truncate max-w-[300px]">{mapping.newName}</span>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => { setEditingIndex(index); setEditValue(mapping.newName); }}>
                      <Edit2 className="w-4 h-4"/>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </Card>
        );
      })}

      {/* Full-Screen Zoom Modal (Kept for detailed reading on click) */}
      {zoomedFile && (
        <div className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 md:p-10"
             onClick={() => setZoomedFile(null)}>
          <div className="relative w-full max-w-5xl h-full flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden"
               onClick={e => e.stopPropagation()}>
            <div className="p-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-700 truncate">{zoomedFile.originalName}</h3>
              <Button variant="ghost" size="sm" onClick={() => setZoomedFile(null)} className="rounded-full">
                <X className="w-6 h-6" />
              </Button>
            </div>
            <div className="flex-1 overflow-hidden">
              {isPdf(zoomedFile.originalName) ? (
                <iframe src={getFileUrl(zoomedFile)} className="w-full h-full" title="PDF Preview" />
              ) : (
                <div className="w-full h-full flex justify-center bg-slate-200 overflow-auto">
                   <img src={getFileUrl(zoomedFile)} className="max-w-full h-fit object-contain shadow-lg" alt="Zoomed" />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}