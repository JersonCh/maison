export type Gender = "Hombre" | "Mujer" | "Unisex";
export type CommercialType = "disenador" | "arabe" | "nicho";

export interface ProductVariant {
    size: string;
    price: number;
    oldPrice?: number;
    isDecant?: boolean;
}

export interface Product {
    id: number;
    slug: string;
    brand: string;
    name: string;
    gender: Gender;
    concentration?: string;
    family: string;
    commercialType?: CommercialType;
    description: string;
    image: string;
    gallery: string[];
    variants: ProductVariant[];
    oldPrice?: number;
    stock?: number;
    featured?: boolean;
    isTester?: boolean;
    recent?: boolean;
    active?: boolean;
    createdAt?: string;
}
