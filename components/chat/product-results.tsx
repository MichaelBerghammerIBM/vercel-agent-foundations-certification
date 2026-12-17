import Image from "next/image";
import Link from "next/link";
import type { ProductSummary } from "@/lib/tools";

export function ProductResults({ products }: { products: ProductSummary[] }) {
  return (
    <ul
      aria-label="Product results"
      className="mt-2 grid w-full grid-cols-2 gap-2"
    >
      {products.map((product) => (
        <li key={product.id}>
          <Link
            href={product.href}
            className="group block overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <div className="relative aspect-square overflow-hidden bg-secondary">
              {product.image && (
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  sizes="(min-width: 640px) 160px, 45vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              )}
            </div>
            <div className="p-2">
              <h3 className="line-clamp-2 text-sm font-medium text-foreground">
                {product.name}
              </h3>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {product.price}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
