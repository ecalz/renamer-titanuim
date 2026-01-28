import { useState, useEffect } from "react";
import * as XLSX from "xlsx";

const parseMetadata = (str: string) => {
  const firstPart = str.split(/[^0-9]/)[0]; 
  const id = firstPart ? parseInt(firstPart, 10) : 0;
  const dateMatch = str.match(/(\d{4}\d{2}\d{2})|(\d{8})/);
  let normalizedDate = "no-date";
  if (dateMatch) {
    const rawDate = dateMatch[0].replace(/[^0-9]/g, '');
    if (rawDate.length === 8) normalizedDate = `${rawDate.slice(0,4)}-${rawDate.slice(4,6)}-${rawDate.slice(6,8)}`;
  }
  return { id, normalizedDate, raw: str };
};

const Home = () => {
  const [receiptFiles, setReceiptFiles] = useState<any[]>([]);
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState("");
  const [columns, setColumns] = useState<{label: string, index: number}[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number>(10); 
  const [amountColIndex, setAmountColIndex] = useState<number>(-1); 
  const [ledgerOptions, setLedgerOptions] = useState<any[]>([]);
  const [finalMappings, setFinalMappings] = useState<Record<string, string>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [scanProgress, setScanProgress] = useState({ current: 0, total: 0 });
  const [isReady, setIsReady] = useState(false);

  const compressImage = (dataUrl: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d")!;
        const MAX_WIDTH = 1200; 
        const scale = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scale;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.5));
      };
      img.src = dataUrl;
    });
  };

  const refreshLedgerData = (wb: XLSX.WorkBook, sheetName: string, titleIdx: number, amtIdx: number) => {
    const ws = wb.Sheets[sheetName];
    if (!ws) return;
    const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
    const processed = data.slice(1)
      .map(row => {
        const rawAmt = amtIdx !== -1 ? String(row[amtIdx] || "0") : "0";
        const amount = parseFloat(rawAmt.replace(/[^\d.,]/g, '').replace(',', '.'));
        return { ...parseMetadata(String(row[titleIdx] || "")), amount };
      })
      .filter(val => val.raw !== "" && val.raw !== "undefined")
      .sort((a, b) => a.id - b.id); 
    setLedgerOptions(processed);
  };

  useEffect(() => {
    if (workbook && selectedSheet) refreshLedgerData(workbook, selectedSheet, selectedIndex, amountColIndex);
  }, [workbook, selectedSheet, selectedIndex, amountColIndex]);

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const data = new Uint8Array(event.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: "array" });
      const expenseSheets = wb.SheetNames.filter(n => n.toLowerCase().includes("expense")).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      const latestSheet = expenseSheets[expenseSheets.length - 1] || wb.SheetNames[0];
      const rawData = XLSX.utils.sheet_to_json(wb.Sheets[latestSheet], { header: 1 }) as any[][];
      const headerRow = rawData[0] || [];
      const colMap = Array.from({ length: Math.max(headerRow.length, 26) }, (_, i) => ({
        label: `Col ${XLSX.utils.encode_col(i)}${headerRow[i] ? ` (${headerRow[i]})` : ''}`,
        index: i
      }));
      setWorkbook(wb); setSheetNames(wb.SheetNames); setSelectedSheet(latestSheet); setColumns(colMap); setIsReady(true);
    };
    reader.readAsArrayBuffer(file);
  };

  const handleReceipts = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setIsProcessing(true);
    setScanProgress({ current: 0, total: files.length });
    
    const results: any[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const isPdf = f.type === "application/pdf";
      let preview = "";
      // @ts-ignore
      const pdf = isPdf ? await window.pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise : null;
      if (pdf) {
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        canvas.height = viewport.height; canvas.width = viewport.width;
        await page.render({ canvasContext: ctx!, viewport }).promise;
        preview = canvas.toDataURL("image/jpeg", 0.7);
      } else { preview = URL.createObjectURL(f); }
      // @ts-ignore
      const { data: { text } } = await Tesseract.recognize(preview, 'eng');
      const amountMatches = text.match(/(\d+[.,]\d{2})/g);
      const extractedAmount = amountMatches ? parseFloat(amountMatches[amountMatches.length - 1].replace(',', '.')) : 0;
      results.push({ file: f, preview, extractedAmount, meta: parseMetadata(f.name) });
      setScanProgress(prev => ({ ...prev, current: i + 1 }));
    }

    const tempMappings: Record<string, string> = {};
    const usedIndices = new Set<number>();
    
    results.forEach(pf => {
      const idx = ledgerOptions.findIndex((o, i) => !usedIndices.has(i) && o.amount > 0 && Math.abs(o.amount - pf.extractedAmount) < 0.01);
      if (idx !== -1) { tempMappings[pf.file.name] = ledgerOptions[idx].raw; usedIndices.add(idx); }
    });
    results.forEach(pf => {
      if (tempMappings[pf.file.name]) return;
      const idx = ledgerOptions.findIndex((o, i) => !usedIndices.has(i) && pf.meta.normalizedDate !== "no-date" && o.normalizedDate === pf.meta.normalizedDate);
      if (idx !== -1) { tempMappings[pf.file.name] = ledgerOptions[idx].raw; usedIndices.add(idx); }
    });
    let ptr = 0;
    results.forEach(pf => {
      if (tempMappings[pf.file.name]) return;
      while (usedIndices.has(ptr)) ptr++;
      if (ledgerOptions[ptr]) { tempMappings[pf.file.name] = ledgerOptions[ptr].raw; usedIndices.add(ptr); }
    });

    const finalSortedQueue = results.sort((a, b) => {
      const idA = parseMetadata(tempMappings[a.file.name] || "").id;
      const idB = parseMetadata(tempMappings[b.file.name] || "").id;
      return idA - idB || a.meta.normalizedDate.localeCompare(b.meta.normalizedDate);
    });

    setReceiptFiles(finalSortedQueue);
    setFinalMappings(tempMappings);
    setIsProcessing(false);
  };

  const generateMasterZip = async () => {
    // @ts-ignore
    const zip = new JSZip();
    // @ts-ignore
    const { jsPDF } = window.jspdf;
    const masterPdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true });

    // RE-SORT BASED ON FINAL SELECTIONS
    const exportQueue = [...receiptFiles].sort((a, b) => {
      const metaA = parseMetadata(finalMappings[a.file.name] || "");
      const metaB = parseMetadata(finalMappings[b.file.name] || "");
      return metaA.id - metaB.id;
    });

    for (let i = 0; i < exportQueue.length; i++) {
      const rf = exportQueue[i];
      const name = finalMappings[rf.file.name];
      if (!name) continue;
      
      const ultraCompressed = await compressImage(rf.preview);
      
      // Individual PDF
      const singlePdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true });
      singlePdf.setFontSize(10);
      singlePdf.text(name, 15, 12);
      singlePdf.addImage(ultraCompressed, 'JPEG', 15, 18, 180, 0, undefined, 'FAST');
      zip.file(`${name}.pdf`, singlePdf.output('blob'));
      
      // Master Combined PDF
      if (i > 0) masterPdf.addPage();
      masterPdf.setFontSize(10);
      masterPdf.text(name, 15, 12);
      masterPdf.addImage(ultraCompressed, 'JPEG', 15, 18, 180, 0, undefined, 'FAST');
    }
    
    zip.file(`_MASTER_REPORT.pdf`, masterPdf.output('blob'));
    const content = await zip.generateAsync({ type: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(content);
    link.download = `Export_${selectedSheet}.zip`;
    link.click();
  };

  const mappedValues = Object.values(finalMappings);
  const duplicates = mappedValues.filter((v, i) => mappedValues.indexOf(v) !== i && v !== "");

  return (
    <div className="min-h-screen bg-slate-50 p-6 font-sans text-slate-900 pb-32">
      <div className="max-w-3xl mx-auto flex flex-col gap-4">
        <header className="flex justify-between items-center border-b pb-2 border-slate-200">
          <h1 className="text-2xl font-black italic uppercase tracking-tighter">RE-NAMER <span className="text-blue-600">TITANIUM</span></h1>
          {duplicates.length > 0 && <span className="text-[10px] font-black text-white bg-red-600 px-3 py-1 rounded-full animate-bounce uppercase">Duplicate</span>}
        </header>

        <section className="bg-white rounded-2xl border-2 p-5 border-dashed border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-4 text-[11px] font-black uppercase text-slate-400 tracking-widest">
            <h2>1. Excel Config</h2>
            <label className="bg-slate-900 text-white px-5 py-2 rounded-xl font-bold text-xs cursor-pointer">Upload Ledger<input type="file" accept=".xlsx,.xls" onChange={handleExcelUpload} className="hidden" /></label>
          </div>
          {isReady && (
  <div className="grid grid-cols-2 gap-x-3 gap-y-4">
    {/* Worksheet Selector */}
    <div className="col-span-2">
      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-tighter mb-1 ml-1">Worksheet Name</label>
      <select 
        value={selectedSheet} 
        onChange={e => setSelectedSheet(e.target.value)} 
        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500/20"
      >
        {sheetNames.map(s => <option key={s}>{s}</option>)}
      </select>
    </div>

    {/* Title Column Selector */}
    <div className="col-span-1">
      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-tighter mb-1 ml-1">Title Column</label>
      <select 
        value={selectedIndex} 
        onChange={e => setSelectedIndex(Number(e.target.value))} 
        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500/20"
      >
        {columns.map(c => <option key={c.index} value={c.index}>{c.label}</option>)}
      </select>
    </div>

    {/* Amount Column Selector */}
    <div className="col-span-1">
      <label className="block text-[10px] font-black text-blue-400 uppercase tracking-tighter mb-1 ml-1">Amount Column</label>
      <select 
        value={amountColIndex} 
        onChange={e => setAmountColIndex(Number(e.target.value))} 
        className="w-full p-2.5 bg-blue-50 border border-blue-100 rounded-xl text-xs font-bold text-blue-700 outline-none focus:ring-2 focus:ring-blue-500/20"
      >
        <option value={-1}>-- Select --</option>
        {columns.map(c => <option key={c.index} value={c.index}>{c.label}</option>)}
      </select>
    </div>
  </div>
)}
        </section>

        <section className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <h2 className="text-[11px] font-black uppercase tracking-widest text-blue-600">2. Verification</h2>
            <label className={`px-6 py-2.5 rounded-xl font-black text-xs uppercase ${isReady ? 'bg-blue-600 text-white cursor-pointer' : 'bg-slate-200 text-slate-400'}`}>Add Receipts{isReady && <input type="file" multiple onChange={handleReceipts} className="hidden" />}</label>
          </div>

          {isProcessing && (
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] font-black uppercase text-blue-600 animate-pulse">Scanning...</span>
                <span className="text-[10px] font-black text-slate-400">{scanProgress.current} / {scanProgress.total}</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-blue-600 transition-all duration-300" style={{ width: `${(scanProgress.current / scanProgress.total) * 100}%` }} /></div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {!isProcessing && receiptFiles.map((rf, i) => {
              const currentVal = finalMappings[rf.file.name] || "";
              const ledgerEntry = ledgerOptions.find(o => o.raw === currentVal);
              const isAmtVerified = ledgerEntry && rf.extractedAmount > 0 && Math.abs(ledgerEntry.amount - rf.extractedAmount) < 0.01;
              const ocrMatch = ledgerOptions.find(o => o.amount > 0 && Math.abs(o.amount - rf.extractedAmount) < 0.01);
              const sortMatch = ledgerOptions.find(o => rf.meta.normalizedDate !== "no-date" && o.normalizedDate === rf.meta.normalizedDate);

              return (
                <div key={i} className={`flex items-center gap-4 p-3 rounded-2xl border bg-white shadow-sm transition-all ${duplicates.includes(currentVal) ? 'border-red-500' : 'border-slate-100'}`}>
                  <div className="w-14 h-14 bg-slate-100 rounded-xl overflow-hidden flex-shrink-0 relative group border">
                    <img src={rf.preview} className="w-full h-full object-cover" />
                    <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 z-[9999] hidden group-hover:block border-[12px] border-white shadow-2xl rounded-3xl bg-white overflow-hidden max-w-[90vw] max-h-[90vh]">
                      <img src={rf.preview} className="w-auto h-[85vh] object-contain" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between mb-1">
                      <div className="flex gap-2">
                        <span className="text-[8px] font-bold text-slate-400 uppercase truncate max-w-[80px]">{rf.file.name}</span>
                        {ocrMatch && currentVal === ocrMatch.raw && <span className="text-[8px] bg-emerald-500 text-white px-1.5 py-0.5 rounded font-black">AI</span>}
                        {sortMatch && currentVal === sortMatch.raw && !(ocrMatch && currentVal === ocrMatch.raw) && <span className="text-[8px] bg-blue-500 text-white px-1.5 py-0.5 rounded font-black">SORT</span>}
                      </div>
                      {rf.extractedAmount > 0 && (
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded border ${isAmtVerified ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100 animate-pulse'}`}>
                          €{rf.extractedAmount.toFixed(2)} {isAmtVerified ? '✓' : '!!'}
                        </span>
                      )}
                    </div>
                    <select value={currentVal} onChange={e => setFinalMappings({...finalMappings, [rf.file.name]: e.target.value})} className="w-full p-2.5 rounded-xl text-[11px] font-black bg-slate-50 outline-none">
                      {currentVal && <option value={currentVal}>{currentVal}</option>}
                      {ocrMatch && <optgroup label="AI MATCH"><option value={ocrMatch.raw}>{ocrMatch.raw}</option></optgroup>}
                      {sortMatch && <optgroup label="SORT MATCH"><option value={sortMatch.raw}>{sortMatch.raw}</option></optgroup>}
                      <optgroup label="DESCENDING">
                        {[...ledgerOptions].sort((a,b) => b.id - a.id).map((opt, idx) => (<option key={idx} value={opt.raw}>{opt.raw}</option>))}
                      </optgroup>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {receiptFiles.length > 0 && !isProcessing && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full max-w-3xl px-6 z-[60]">
            <button onClick={generateMasterZip} disabled={duplicates.length > 0} className={`w-full py-6 rounded-2xl text-[12px] font-black uppercase tracking-widest shadow-2xl transition-all ${duplicates.length > 0 ? 'bg-slate-300' : 'bg-slate-900 text-white hover:scale-[1.01]'}`}>
               {duplicates.length > 0 ? "Resolve Duplicates" : "Download Verified Archive"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;