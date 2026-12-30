import { FunctionDeclaration } from '@google/genai';
import { z } from 'zod';
export declare const searchProductsSchema: z.ZodObject<{
    query: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodString>;
    maxPrice: z.ZodOptional<z.ZodNumber>;
    limit: z.ZodDefault<z.ZodNumber>;
}, z.core.$strip>;
export declare const manageCartSchema: z.ZodObject<{
    action: z.ZodEnum<{
        add: "add";
        remove: "remove";
        update: "update";
    }>;
    productId: z.ZodNumber;
    quantity: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export declare const ecommerceToolDeclarations: FunctionDeclaration[];
//# sourceMappingURL=agent.tools.d.ts.map