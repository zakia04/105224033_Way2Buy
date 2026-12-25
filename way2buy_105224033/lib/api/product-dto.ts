import type { Product, Prisma } from "@/generated/prisma/client";

export const productApiSelect = {
  id: true,
  name: true,
  category: true,
  origin: true,
  price: true,
  rating: true,
  illustration: true,
  description: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ProductSelect;

export const productPublicSelect = {
  id: true,
  name: true,
  category: true,
  origin: true,
  price: true,
  rating: true,
  illustration: true,
  description: true,
} satisfies Prisma.ProductSelect;

export const itemApiSelect = {
  id: true,
  name: true,
  description: true,
  tersedia: true,
} satisfies Prisma.ProductSelect;

export type ProductApiDto = Pick<
  Product,
  | "id"
  | "name"
  | "category"
  | "origin"
  | "price"
  | "rating"
  | "illustration"
  | "description"
  | "createdAt"
  | "updatedAt"
>;

export type ProductPublicDto = Pick<
  Product,
  | "id"
  | "name"
  | "category"
  | "origin"
  | "price"
  | "rating"
  | "illustration"
  | "description"
>;

export type ItemApiDto = Pick<
  Product,
  "id" | "name" | "description" | "tersedia"
>;

export function dtoProduk(product: ProductApiDto): ProductApiDto {
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    origin: product.origin,
    price: product.price,
    rating: product.rating,
    illustration: product.illustration,
    description: product.description,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

export function dtoProdukPublik(
  product: ProductPublicDto,
): ProductPublicDto {
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    origin: product.origin,
    price: product.price,
    rating: product.rating,
    illustration: product.illustration,
    description: product.description,
  };
}

export function dtoItem(product: ItemApiDto): ItemApiDto {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    tersedia: product.tersedia,
  };
}
