import { z } from "zod";
import { router, publicProcedure } from "./_core/trpc.ts"; 
import fs from "fs/promises";
import path from "path";

export const appRouter = router({
  // This matches the frontend call
  processSingleReceipt: publicProcedure
    .input(z.object({
      imageBuffer: z.string(), 
      newName: z.string(),     
    }))
    .mutation(async ({ input }) => {
      const { imageBuffer, newName } = input;
      const buffer = Buffer.from(imageBuffer, 'base64');
      
      const tempPath = path.join(process.cwd(), 'temp_processed');
      await fs.mkdir(tempPath, { recursive: true });
      
      const filePath = path.join(tempPath, `${newName}.png`);
      await fs.writeFile(filePath, buffer);

      return { success: true };
    }),

  generateZip: publicProcedure.mutation(async () => {
    return { success: true };
  })
});

export type AppRouter = typeof appRouter;