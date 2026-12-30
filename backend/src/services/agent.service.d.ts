import { Content } from '@google/genai';
export interface EcommerceServices {
    searchProducts: (params: {
        query?: string;
        category?: string;
        maxPrice?: number;
        limit: number;
    }) => Promise<Array<{
        id: number;
        name: string;
        price: number;
        stockQty: number;
        category: string;
    }>>;
    manageCart: (userId: number, params: {
        action: 'add' | 'remove' | 'update';
        productId: number;
        quantity?: number;
    }) => Promise<{
        success: boolean;
        message: string;
        cartTotal?: number;
    }>;
    checkCompatibility: (userId: number, productId: number) => Promise<{
        compatible: boolean;
        conflicts?: string[];
        message?: string;
        reason?: string;
    }>;
}
export declare function runEcommerceAgent(params: {
    userId: number;
    userMessage: string;
    history: Content[];
    services: EcommerceServices;
}): Promise<{
    reply: string;
    cartUpdated: boolean;
    executedActions: string[];
}>;
//# sourceMappingURL=agent.service.d.ts.map