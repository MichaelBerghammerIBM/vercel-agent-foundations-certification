import { tool } from "ai"
import { z } from "zod"
import { ApiRequestError, getCategories, getProducts } from "@/lib/api"
import { formatPrice } from "@/lib/format"

export type ProductSummary = {
  id: string
  name: string
  price: string
  image: string | null
  href: string
}

export type SearchProductsResult =
  | { status: "ok"; products: ProductSummary[]; mayHaveMore: boolean }
  | { status: "empty"; message: string }
  | { status: "error"; message: string }

export const searchProducts = tool({
  description:
    "Search the Ship It Shop catalog by text and/or category, or browse the full catalog by omitting both. Use it whenever the shopper wants to find, browse or compare products. Returns product id, name, formatted price, image and link. Call again with a higher page to show more results.",
  inputSchema: z.object({
    query: z
      .string()
      .trim()
      .max(100)
      .optional()
      .describe("Free-text search, e.g. 'hoodie'. Omit to browse."),
    category: z
      .string()
      .trim()
      .max(50)
      .optional()
      .describe(
        "Category slug to narrow results. Use a slug from getAllCategories, never guess.",
      ),
    limit: z
      .number()
      .int()
      .min(1)
      .max(12)
      .default(6)
      .describe("Number of products to return (1-12)."),
    page: z
      .number()
      .int()
      .min(1)
      .max(50)
      .default(1)
      .describe("Page number, starting at 1, for 'show more'."),
  }),
  execute: async ({
    query,
    category,
    limit,
    page,
  }): Promise<SearchProductsResult> => {
    try {
      const products = await getProducts({
        search: query || undefined,
        category: category || undefined,
        limit,
        page,
      })
      if (products.length === 0) {
        return {
          status: "empty",
          message:
            page > 1
              ? "No more products match this search."
              : "No products matched that search.",
        }
      }
      return {
        status: "ok",
        products: products.map((p) => ({
          id: p.id,
          name: p.name,
          price: formatPrice(p.price, p.currency),
          image: p.images[0] ?? null,
          href: `/products/${encodeURIComponent(p.id)}`,
        })),
        mayHaveMore: products.length === limit,
      }
    } catch (error) {
      console.error(
        "searchProducts failed:",
        error instanceof ApiRequestError ? `${error.status} ${error.code}` : error,
      )
      return {
        status: "error",
        message: "The product search is unavailable right now.",
      }
    }
  },
})

export type CategorySummary = {
  slug: string
  name: string
  productCount: number
}

export type GetAllCategoriesResult =
  | { status: "ok"; categories: CategorySummary[] }
  | { status: "empty"; message: string }
  | { status: "error"; message: string }

export const getAllCategories = tool({
  description:
    "List the store's current product categories (slug, name, product count). Use it when the shopper asks what the store sells, and before filtering searchProducts by category when you don't already know the exact slug.",
  inputSchema: z.object({}),
  execute: async (): Promise<GetAllCategoriesResult> => {
    try {
      const categories = await getCategories()
      if (categories.length === 0) {
        return { status: "empty", message: "No categories are available." }
      }
      return {
        status: "ok",
        categories: categories.map((c) => ({
          slug: c.slug,
          name: c.name,
          productCount: c.productCount,
        })),
      }
    } catch (error) {
      console.error(
        "getAllCategories failed:",
        error instanceof ApiRequestError ? `${error.status} ${error.code}` : error,
      )
      return {
        status: "error",
        message: "The category list is unavailable right now.",
      }
    }
  },
})
