export type Locale = 'en' | 'ar';
export type Product = {
  id: string; name: {en: string; ar: string}; brand: string; category: string;
  colour: string | null; price: number | null; sizes: string[]; stock: Record<string, number>;
  description: {en: string; ar: string}; condition: string; measurements: string;
  images: string[]; published: boolean; sample: boolean; verified: boolean;
  enquiry?:boolean; sourcePost?: string; stockPaused?: boolean; archived?: boolean;
};
export type OrderStatus = 'new' | 'contacting' | 'confirmed' | 'approved' | 'cancelled';
export type Order = {
  id: string; requestKey: string; fingerprint: string; createdAt: string; status: OrderStatus;
  customer: {name: string; phone: string; wilaya: string; commune: string; address: string; deliveryType: 'home' | 'desk'; deskName?: string};
  items: {productId: string; name: string; size: string; quantity: number; unitPrice: number;unitCost?:number;image?:string}[];
  subtotal: number; shipping: number; total: number; locale: Locale;
  notes: string; timeline: {at: string; message: string}[];
  spreadsheetStatus: 'not_connected'; carrierStatus: 'not_requested' | 'awaiting_connection' | 'sending' | 'review' | 'sent' | 'rejected';
  parcelAction?: 'validating'|'deleting'|'review'|'validated'|'deleted';
  tracking: string | null; test: boolean;
};
export type PickupDesk = {name:string; commune:string; address:string};
export type Rate = {code: string; name: {en:string; ar:string}; home: number | null; desk: number | null; communes: string[]; desks: PickupDesk[]; verified: boolean};
export type StockLot={id:string;name:string;size:string;quantity:number;unitCost:number;price:number;received:string;productId?:string};
export type Database = {inventory?:StockLot[];studio?: import("./studio-config").StudioConfig; version: 1 | 2 | 3 | 4 | 5; products: Product[]; orders: Order[]; rates: Rate[]};
