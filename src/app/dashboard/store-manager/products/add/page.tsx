import { AddProductForm } from "@/components/dashboard/AddProductForm";

export default function AddProductPage() {
  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Store Manager
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          Add Product
        </h2>
        <p className="text-sm text-neutral-600">
          Create a new grocery product for your assigned store. The store is
          determined from your signed-in account and cannot be changed here.
        </p>
      </div>

      <AddProductForm />
    </div>
  );
}
