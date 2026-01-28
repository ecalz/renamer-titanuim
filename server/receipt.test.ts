import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as XLSX from "xlsx";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("receipt.processFiles", () => {
  it("should find the largest Expenses sheet and extract Column K data", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    // Create test Excel file with multiple Expenses sheets
    const wb = XLSX.utils.book_new();
    
    // Add Expenses-01
    const ws1 = XLSX.utils.aoa_to_sheet([
      ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"],
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, "Lunch_at_Cafe"],
    ]);
    XLSX.utils.book_append_sheet(wb, ws1, "Expenses-01");

    // Add Expenses-03 (should be selected)
    const ws3 = XLSX.utils.aoa_to_sheet([
      ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"],
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, "Coffee_at_Starbucks"],
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, "Dinner_at_Restaurant"],
    ]);
    XLSX.utils.book_append_sheet(wb, ws3, "Expenses-03");

    const excelBuffer = XLSX.write(wb, { type: "buffer" });

    // Create dummy image buffers
    const imageBuffers = [
      {
        buffer: Buffer.from("dummy image 1"),
        originalName: "IMG_001.jpg",
        extension: ".jpg",
      },
      {
        buffer: Buffer.from("dummy image 2"),
        originalName: "IMG_002.jpg",
        extension: ".jpg",
      },
    ];

    const result = await caller.receipt.processFiles({
      excelBuffer,
      imageBuffers,
    });

    expect(result.success).toBe(true);
    expect(result.sheetName).toBe("Expenses-03");
    expect(result.mappings).toHaveLength(2);
    expect(result.mappings[0].newName).toBe("Coffee_at_Starbucks.jpg");
    expect(result.mappings[1].newName).toBe("Dinner_at_Restaurant.jpg");
  });

  it("should handle special characters in filenames", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"],
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 'Coffee: "Best" <Premium>'],
    ]);
    XLSX.utils.book_append_sheet(wb, ws, "Expenses-01");

    const excelBuffer = XLSX.write(wb, { type: "buffer" });

    const imageBuffers = [
      {
        buffer: Buffer.from("dummy image"),
        originalName: "IMG_001.jpg",
        extension: ".jpg",
      },
    ];

    const result = await caller.receipt.processFiles({
      excelBuffer,
      imageBuffers,
    });

    expect(result.success).toBe(true);
    expect(result.mappings[0].newName).toBe('Coffee_ _Best_ _Premium_.jpg');
  });

  it("should handle duplicate names by adding suffix", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"],
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, "Lunch"],
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, "Lunch"],
    ]);
    XLSX.utils.book_append_sheet(wb, ws, "Expenses-01");

    const excelBuffer = XLSX.write(wb, { type: "buffer" });

    const imageBuffers = [
      {
        buffer: Buffer.from("dummy image 1"),
        originalName: "IMG_001.jpg",
        extension: ".jpg",
      },
      {
        buffer: Buffer.from("dummy image 2"),
        originalName: "IMG_002.jpg",
        extension: ".jpg",
      },
    ];

    const result = await caller.receipt.processFiles({
      excelBuffer,
      imageBuffers,
    });

    expect(result.success).toBe(true);
    expect(result.mappings[0].newName).toBe("Lunch.jpg");
    expect(result.mappings[1].newName).toBe("Lunch_1.jpg");
  });

  it("should return warning when more images than names", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"],
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, "Lunch"],
    ]);
    XLSX.utils.book_append_sheet(wb, ws, "Expenses-01");

    const excelBuffer = XLSX.write(wb, { type: "buffer" });

    const imageBuffers = [
      {
        buffer: Buffer.from("dummy image 1"),
        originalName: "IMG_001.jpg",
        extension: ".jpg",
      },
      {
        buffer: Buffer.from("dummy image 2"),
        originalName: "IMG_002.jpg",
        extension: ".jpg",
      },
    ];

    const result = await caller.receipt.processFiles({
      excelBuffer,
      imageBuffers,
    });

    expect(result.success).toBe(true);
    expect(result.mappings[1].status).toBe("warning");
    expect(result.mappings[1].message).toContain("more images than rows");
  });

  it("should return error when no Expenses sheet found", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([[1, 2, 3]]);
    XLSX.utils.book_append_sheet(wb, ws, "Data");

    const excelBuffer = XLSX.write(wb, { type: "buffer" });

    const imageBuffers = [
      {
        buffer: Buffer.from("dummy image"),
        originalName: "IMG_001.jpg",
        extension: ".jpg",
      },
    ];

    const result = await caller.receipt.processFiles({
      excelBuffer,
      imageBuffers,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("No 'Expenses-##' sheet found");
  });

  it("should return error when Column K is empty", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"],
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, ""],
    ]);
    XLSX.utils.book_append_sheet(wb, ws, "Expenses-01");

    const excelBuffer = XLSX.write(wb, { type: "buffer" });

    const imageBuffers = [
      {
        buffer: Buffer.from("dummy image"),
        originalName: "IMG_001.jpg",
        extension: ".jpg",
      },
    ];

    const result = await caller.receipt.processFiles({
      excelBuffer,
      imageBuffers,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("No data found in Column K");
  });
});

describe("receipt.generateZip", () => {
  it("should generate a valid ZIP file with renamed images", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const imageBuffers = [
      {
        buffer: Buffer.from("image content 1"),
        originalName: "IMG_001.jpg",
        extension: ".jpg",
      },
      {
        buffer: Buffer.from("image content 2"),
        originalName: "IMG_002.jpg",
        extension: ".jpg",
      },
    ];

    const mappings = [
      { originalName: "IMG_001.jpg", newName: "Lunch.jpg" },
      { originalName: "IMG_002.jpg", newName: "Coffee.jpg" },
    ];

    const result = await caller.receipt.generateZip({
      imageBuffers,
      mappings,
    });

    expect(result.success).toBe(true);
    expect(result.zipBuffer).toBeDefined();
    expect(result.zipBuffer.length).toBeGreaterThan(0);
  });
});
