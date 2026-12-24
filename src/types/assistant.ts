export type GroceryAssistantAvailability = "in_stock" | "out_of_stock";

export interface GroceryAssistantProduct {
  id: string;
  productName: string;
  description: string;
  imageUrl: string;
  categoryId: string;
  categoryName: string | null;
  storeId: string;
  storeName: string;
  regularPrice: number;
  discountedPrice: number | null;
  price: number;
  unit: string;
  stockQuantity: number;
  availability: GroceryAssistantAvailability;
}

export interface GroceryAssistantData {
  message: string;
  needsClarification: boolean;
  recommendedProducts: GroceryAssistantProduct[];
}

export interface AssistantChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  needsClarification: boolean;
  recommendedProducts: GroceryAssistantProduct[];
}
