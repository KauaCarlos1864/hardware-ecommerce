import { EcommerceServices } from './agent.service';
import { Content } from '@google/genai';
export declare function getAgentHistory(userId: number, limit?: number): Promise<Content[]>;
export declare function saveAgentMessage(userId: number, role: 'user' | 'model', content: string): Promise<void>;
export declare function clearAgentHistory(userId: number): Promise<void>;
export declare const ecommerceServices: EcommerceServices;
//# sourceMappingURL=ecommerce.services.d.ts.map