export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  stockQty: number;
  soldCount?: number;
  category: string;
  attributes: Record<string, string | number>;
  imageUrl?: string | null;
  avgRating?: number;
  reviewCount?: number;
}

export interface Review {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  userName: string;
}

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  actions?: string[];
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  avatarUrl?: string | null;
  bio?: string | null;
}

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';


export const WELCOME_MESSAGE: ChatMessage = {
  role: 'assistant',
  text: 'Olá! Sou o Personal Shopper da loja. Me diga que peça você procura ou peça para eu adicionar algo no seu carrinho.',
};

export function renderStars(rating: number) {
  const rounded = Math.round(rating);
  return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
}
