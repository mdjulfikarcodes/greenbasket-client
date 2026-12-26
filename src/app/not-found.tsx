import Link from "next/link";
import { Home, ShoppingBasket } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-2xl bg-green-100 text-green-700">
          <ShoppingBasket className="size-10" />
        </div>

        <p className="text-7xl font-bold text-green-600">404</p>
        <h1 className="mt-4 text-3xl font-bold">Page not found</h1>
        <p className="mt-3 text-muted-foreground">
          The page you are looking for does not exist or may have moved.
        </p>

        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-3 font-medium text-white hover:bg-green-700"
        >
          <Home className="size-4" />
          Back to Home
        </Link>
      </div>
    </main>
  );
}