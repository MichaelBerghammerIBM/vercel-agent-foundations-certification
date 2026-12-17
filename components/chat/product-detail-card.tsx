"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { Availability, ProductDetails } from "@/lib/tools"

const AVAILABILITY: Record<
  Availability,
  {
    label: string
    variant: "default" | "secondary" | "destructive" | "outline"
  }
> = {
  in_stock: { label: "In stock", variant: "default" },
  low_stock: { label: "Only a few left", variant: "secondary" },
  out_of_stock: { label: "Out of stock", variant: "destructive" },
  unknown: { label: "Availability unknown", variant: "outline" },
}

export function ProductDetailCard({ product }: { product: ProductDetails }) {
  const [selected, setSelected] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)
  const descRef = useRef<HTMLParagraphElement>(null)

  // Only offer "Show more" when the clamped text is actually truncated.
  useEffect(() => {
    const el = descRef.current
    if (!el || expanded) return
    const check = () => setOverflows(el.scrollHeight > el.clientHeight)
    check()
    const observer = new ResizeObserver(check)
    observer.observe(el)
    return () => observer.disconnect()
  }, [expanded, product.description])
  const availability = AVAILABILITY[product.availability]
  const main = product.images[selected] ?? product.image

  return (
    <article
      aria-label={product.name}
      className="mt-2 w-full overflow-hidden rounded-lg border border-border bg-card"
    >
      <div className="relative aspect-square bg-secondary">
        {main && (
          <Image
            src={main}
            alt={product.name}
            fill
            sizes="(min-width: 640px) 320px, 90vw"
            className="object-cover"
          />
        )}
      </div>

      {product.images.length > 1 && (
        <ul
          className="flex gap-2 overflow-x-auto p-2"
          aria-label="Product images"
        >
          {product.images.map((src, i) => (
            <li
              key={src}
              className="shrink-0"
            >
              <button
                type="button"
                onClick={() => setSelected(i)}
                aria-label={`Show image ${i + 1} of ${product.images.length}`}
                aria-pressed={i === selected}
                className={cn(
                  "relative block size-12 overflow-hidden rounded-md border bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  i === selected ? "border-foreground" : "border-border",
                )}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-medium text-foreground">{product.name}</h3>
          <p className="shrink-0 text-base font-medium">{product.price}</p>
        </div>

        <Badge variant={availability.variant}>{availability.label}</Badge>

        <div>
          <p
            ref={descRef}
            id={`desc-${product.id}`}
            className={cn("text-sm text-muted-foreground", !expanded && "line-clamp-4")}
          >
            {product.description}
          </p>
          {(overflows || expanded) && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              aria-controls={`desc-${product.id}`}
              className="mt-1 text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              {expanded ? "Show less" : "Show more"}
            </button>
          )}
        </div>

        {product.tags.length > 0 && (
          <ul
            className="flex flex-wrap gap-1"
            aria-label="Tags"
          >
            {product.tags.map((tag) => (
              <li key={tag}>
                <Badge
                  variant="outline"
                  className="text-muted-foreground"
                >
                  {tag}
                </Badge>
              </li>
            ))}
          </ul>
        )}

        <Link
          href={product.href}
          className="inline-flex h-9 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          View product
        </Link>
      </div>
    </article>
  )
}
