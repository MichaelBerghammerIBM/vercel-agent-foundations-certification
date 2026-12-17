import { tool } from "ai"
import { start } from "workflow/api"
import { z } from "zod"
import { ApiRequestError, getCategories, getOrder, getProductById, getProducts, getProductStock } from "@/lib/api"
import { formatPrice } from "@/lib/format"
import { returnFlow } from "@/lib/workflows/return-flow"
import { type OrderStatus, RETURNABLE_STATUSES } from "@/lib/types"

function toolError(error: unknown, action: string) {
  console.error(`Tool failed while ${action}:`, error instanceof ApiRequestError ? `${error.status} ${error.code}` : error)
  return {
    status: "error" as const,
    message: `Something went wrong while ${action}. Please try again later.`,
  }
}

export type ProductSummary = {
  id: string
  name: string
  price: string
  image: string | null
  href: string
}

export type SearchProductsResult = { status: "ok"; products: ProductSummary[]; mayHaveMore: boolean } | { status: "empty"; message: string } | { status: "error"; message: string }

export const searchProducts = tool({
  description:
    "Search the Ship It Shop catalog by text and/or category, or browse the full catalog by omitting both. Use it whenever the shopper wants to find, browse or compare products. Returns product id, name, formatted price, image and link. Call again with a higher page to show more results.",
  inputSchema: z.object({
    query: z.string().trim().max(100).optional().describe("Free-text search, e.g. 'hoodie'. Omit to browse."),
    category: z.string().trim().max(50).optional().describe("Category slug to narrow results. Use a slug from getAllCategories, never guess."),
    limit: z.number().int().min(1).max(12).default(6).describe("Number of products to return (1-12)."),
    page: z.number().int().min(1).max(50).default(1).describe("Page number, starting at 1, for 'show more'."),
  }),
  execute: async ({ query, category, limit, page }): Promise<SearchProductsResult> => {
    "use step"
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
          message: page > 1 ? "No more products match this search." : "No products matched that search.",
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
      return toolError(error, "searching products")
    }
  },
})

export type CategorySummary = {
  slug: string
  name: string
  productCount: number
}

export type GetAllCategoriesResult = { status: "ok"; categories: CategorySummary[] } | { status: "empty"; message: string } | { status: "error"; message: string }

export const getAllCategories = tool({
  description:
    "List the store's current product categories (slug, name, product count). Use it when the shopper asks what the store sells, and before filtering searchProducts by category when you don't already know the exact slug.",
  inputSchema: z.object({}),
  execute: async (): Promise<GetAllCategoriesResult> => {
    "use step"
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
      return toolError(error, "loading categories")
    }
  },
})

export type Availability = "in_stock" | "low_stock" | "out_of_stock" | "unknown"

export type ProductDetails = ProductSummary & {
  description: string
  images: string[]
  tags: string[]
  category: string
  availability: Availability
}

export type GetProductDetailsResult = { status: "ok"; product: ProductDetails } | { status: "not_found"; message: string } | { status: "error"; message: string }

export const getProductDetails = tool({
  description:
    "Get the full details of one product: description, price, images, tags and stock availability. Use it when the shopper asks about a specific product. Pass the id returned by searchProducts.",
  inputSchema: z.object({
    productId: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .regex(/^[A-Za-z0-9_-]+$/)
      .describe("Product id or slug exactly as returned by searchProducts."),
  }),
  execute: async ({ productId }): Promise<GetProductDetailsResult> => {
    "use step"
    try {
      const [product, stock] = await Promise.all([
        getProductById(productId),
        // A failed stock lookup must not hide the product; availability stays unknown.
        getProductStock(productId).catch((error) => {
          if (error instanceof ApiRequestError) return null
          throw error
        }),
      ])
      const availability: Availability = !stock ? "unknown" : !stock.inStock ? "out_of_stock" : stock.lowStock ? "low_stock" : "in_stock"
      return {
        status: "ok",
        product: {
          id: product.id,
          name: product.name,
          price: formatPrice(product.price, product.currency),
          image: product.images[0] ?? null,
          href: `/products/${encodeURIComponent(product.id)}`,
          description: product.description,
          images: product.images,
          tags: product.tags,
          category: product.category,
          availability,
        },
      }
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 404) {
        return {
          status: "not_found",
          message: "No product with that id exists. Use searchProducts to find the right id.",
        }
      }
      return toolError(error, "loading the product")
    }
  },
})

// Shopper-facing wording per order status; the API's status names mean little to shoppers.
const NOT_RETURNABLE_MESSAGES: Record<OrderStatus, string> = {
  paid: "This order hasn't shipped yet, so it can't be returned. You can contact support to cancel it instead.",
  cancelled: "This order was cancelled, so there's nothing to return.",
  fulfilled: "This order can be returned.",
}

export type ReturnOrderResult =
  | { status: "ok"; orderId: string; runId: string; message: string }
  | { status: "not_found"; message: string }
  | { status: "not_eligible"; message: string }
  | { status: "error"; message: string }

export const returnOrder = tool({
  description:
    "File a return for an order. The return is processed in the background, so the result confirms the request was received, not that the refund is done. This changes data: only call it after the shopper has confirmed the order id and reason. Needs the order id and the return reason.",
  inputSchema: z.object({
    orderId: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .regex(/^[A-Za-z0-9_-]+$/)
      .describe("The order id the shopper gave you. Never invent one."),
    reason: z.string().trim().min(3).max(500).describe("Why the shopper wants to return the order, in their words."),
  }),
  execute: async ({ orderId, reason }): Promise<ReturnOrderResult> => {
    "use step"
    try {
      const order = await getOrder(orderId)
      if (!RETURNABLE_STATUSES.includes(order.status)) {
        return {
          status: "not_eligible",
          message: NOT_RETURNABLE_MESSAGES[order.status],
        }
      }
      const run = await start(returnFlow, [order.id, reason])
      return {
        status: "ok",
        orderId: order.id,
        runId: run.runId,
        message: "Return request filed. It's being processed and the customer will be notified.",
      }
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 404) {
        return {
          status: "not_found",
          message: "I couldn't find that order. Please check the order id.",
        }
      }
      return toolError(error, "filing the return")
    }
  },
})
