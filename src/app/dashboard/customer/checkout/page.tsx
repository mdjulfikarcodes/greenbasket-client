"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  ImageOff,
  Loader2,
  MapPin,
  ShoppingBag,
  ShoppingCart,
  Store,
} from "lucide-react";
import { toast } from "sonner";

import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCart } from "@/hooks/useCatalog";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import { ORDER_STATUS_LABELS } from "@/lib/orders";
import {
  getPaymentRedirectUrl,
  PAYMENT_METHOD_OPTIONS,
} from "@/lib/payments";
import { formatProductPrice } from "@/lib/products";
import { useCartContext } from "@/providers/CartProvider";
import {
  createCustomerOrder,
  initializeCustomerPayment,
} from "@/services/catalog";
import type { CartItem, PaymentMethod } from "@/types/catalog";

const DEFAULT_PAYMENT_METHOD: PaymentMethod = "CASH_ON_DELIVERY";
const DELIVERY_CONTACT_NUMBER_PATTERN = /^(?=.*\d)[+0-9(][0-9+\-(). ]{4,29}$/;

type SubmitStage =
  | "idle"
  | "creating-order"
  | "initializing-payment"
  | "redirecting";

interface PendingOnlineOrder {
  _id: string;
  orderNumber: string;
}

export interface CheckoutFormValues {
  customerName: string;
  contactNumber: string;
  address: string;
}

export type CheckoutField = keyof CheckoutFormValues;
export type CheckoutFieldErrors = Partial<Record<CheckoutField, string>>;

const EMPTY_VALUES: CheckoutFormValues = {
  customerName: "",
  contactNumber: "",
  address: "",
};

const FIELD_ORDER: CheckoutField[] = [
  "customerName",
  "contactNumber",
  "address",
];

const FIELD_IDS: Record<CheckoutField, string> = {
  customerName: "checkout-customer-name",
  contactNumber: "checkout-contact-number",
  address: "checkout-delivery-address",
};

const textareaClassName =
  "min-h-24 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm shadow-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30";

export function validateCheckoutForm(
  values: CheckoutFormValues
): CheckoutFieldErrors {
  const errors: CheckoutFieldErrors = {};

  const customerName = values.customerName.trim();
  if (!customerName) {
    errors.customerName = "Customer name is required.";
  } else if (customerName.length > 150) {
    errors.customerName = "Customer name must be at most 150 characters.";
  }

  const contactNumber = values.contactNumber.trim();
  if (!contactNumber) {
    errors.contactNumber = "Phone number is required.";
  } else if (contactNumber.length > 30) {
    errors.contactNumber = "Phone number must be at most 30 characters.";
  } else if (!DELIVERY_CONTACT_NUMBER_PATTERN.test(contactNumber)) {
    errors.contactNumber =
      "Enter a valid phone number (5-30 characters using digits, spaces, +, -, parentheses, or dots).";
  }

  const address = values.address.trim();
  if (!address) {
    errors.address = "Full delivery address is required.";
  } else if (address.length > 500) {
    errors.address = "Full delivery address must be at most 500 characters.";
  }

  return errors;
}

function Field({
  id,
  label,
  required = false,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-neutral-800">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-destructive">
            {" "}
            *
          </span>
        ) : null}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function CheckoutItemImage({ item }: { item: CartItem }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const normalizedSrc = item.imageUrl.trim();
  const showFallback = !normalizedSrc || failedSrc === normalizedSrc;

  return (
    <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-neutral-100 text-neutral-400 ring-1 ring-neutral-200/80 sm:size-20">
      {showFallback ? (
        <ImageOff className="size-5" aria-hidden="true" />
      ) : (
        <Image
          src={normalizedSrc}
          alt={item.productName}
          width={80}
          height={80}
          unoptimized
          onError={() => setFailedSrc(normalizedSrc)}
          className="size-full object-cover"
        />
      )}
    </div>
  );
}

function CheckoutPageSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">
        Loading checkout...
      </p>
      <div
        aria-hidden="true"
        className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]"
      >
        <div className="min-w-0 space-y-6">
          <Card className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80">
            <div className="space-y-5 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="size-10 shrink-0 animate-pulse rounded-xl bg-neutral-200" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 w-1/3 animate-pulse rounded-md bg-neutral-200" />
                  <div className="h-3 w-2/3 animate-pulse rounded-md bg-neutral-200" />
                </div>
              </div>
              {[1, 2, 3].map((field) => (
                <div key={field} className="space-y-2">
                  <div className="h-3 w-1/4 animate-pulse rounded-md bg-neutral-200" />
                  <div className="h-10 animate-pulse rounded-lg bg-neutral-200" />
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80">
            <div className="space-y-4 p-5 sm:p-6">
              <div className="h-4 w-1/4 animate-pulse rounded-md bg-neutral-200" />
              {[1, 2].map((row) => (
                <div key={row} className="flex items-start gap-4">
                  <div className="size-16 shrink-0 animate-pulse rounded-xl bg-neutral-200 sm:size-20" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-4 w-2/5 animate-pulse rounded-md bg-neutral-200" />
                    <div className="h-3 w-1/3 animate-pulse rounded-md bg-neutral-200" />
                    <div className="h-3 w-1/4 animate-pulse rounded-md bg-neutral-200" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80">
          <div className="space-y-4 p-5">
            <div className="h-4 w-1/2 animate-pulse rounded-md bg-neutral-200" />
            <div className="h-3 w-3/4 animate-pulse rounded-md bg-neutral-200" />
            <div className="h-px bg-neutral-100" />
            <div className="h-4 animate-pulse rounded-md bg-neutral-200" />
            <div className="h-4 animate-pulse rounded-md bg-neutral-200" />
            <div className="h-4 animate-pulse rounded-md bg-neutral-200" />
            <div className="h-14 animate-pulse rounded-lg bg-neutral-200" />
            <div className="h-10 animate-pulse rounded-lg bg-neutral-200" />
          </div>
        </Card>
      </div>
    </>
  );
}

export default function CustomerCheckoutPage() {
  const router = useRouter();
  const { data: cart, isLoading, error, errorCode, refetch } = useCart();
  const { refreshCart } = useCartContext();
  const [values, setValues] = useState<CheckoutFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<CheckoutFieldErrors>({});
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>(DEFAULT_PAYMENT_METHOD);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitStage, setSubmitStage] = useState<SubmitStage>("idle");
  const [pendingOnlineOrder, setPendingOnlineOrder] =
    useState<PendingOnlineOrder | null>(null);
  const isSubmittingRef = useRef(false);

  const isSubmitting = submitStage !== "idle";
  const isLocked = isSubmitting || pendingOnlineOrder !== null;
  const selectedPaymentOption =
    PAYMENT_METHOD_OPTIONS.find(
      (option) => option.value === paymentMethod
    ) ?? PAYMENT_METHOD_OPTIONS[0];
  const submitLabel =
    submitStage === "creating-order"
      ? "Creating Order..."
      : submitStage === "initializing-payment"
        ? pendingOnlineOrder
          ? "Retrying Payment..."
          : "Starting Payment..."
        : submitStage === "redirecting"
          ? "Redirecting to Payment..."
          : pendingOnlineOrder
            ? "Retry Online Payment"
            : paymentMethod === "ONLINE_PAYMENT"
              ? "Continue to Payment"
              : "Place Order";

  const items = cart?.items ?? [];
  const subtotal = cart?.subtotal ?? 0;
  const totalQuantity = cart?.totalQuantity ?? 0;
  const isUnavailable = errorCode === "NOT_FOUND";

  function updateField(field: CheckoutField, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous
    );
    setSubmitError(null);
  }

  function fieldProps(field: CheckoutField) {
    return {
      id: FIELD_IDS[field],
      disabled: isLocked,
      "aria-invalid": Boolean(errors[field]),
      "aria-describedby": errors[field]
        ? `${FIELD_IDS[field]}-error`
        : undefined,
    };
  }

  async function redirectToPaymentGateway(orderId: string) {
    setSubmitStage("initializing-payment");
    const payment = await initializeCustomerPayment(orderId);
    const gatewayUrl = getPaymentRedirectUrl(payment);

    if (!gatewayUrl) {
      throw new Error(
        "The payment gateway returned an unsafe redirect URL. Redirect was blocked."
      );
    }

    setSubmitStage("redirecting");
    window.location.assign(gatewayUrl);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting || isSubmittingRef.current) {
      return;
    }

    const validationErrors = validateCheckoutForm(values);
    setErrors(validationErrors);

    const firstInvalidField = FIELD_ORDER.find(
      (field) => validationErrors[field]
    );
    if (firstInvalidField) {
      document.getElementById(FIELD_IDS[firstInvalidField])?.focus();
      return;
    }

    isSubmittingRef.current = true;
    setSubmitError(null);
    setSubmitStage("creating-order");
    let pendingOrderForRetry = pendingOnlineOrder;

    try {
      if (pendingOrderForRetry) {
        await redirectToPaymentGateway(pendingOrderForRetry._id);
        return;
      }

      const order = await createCustomerOrder({
        deliveryInfo: {
          customerName: values.customerName.trim(),
          contactNumber: values.contactNumber.trim(),
          address: values.address.trim(),
        },
        paymentMethod,
      });

      if (paymentMethod === "ONLINE_PAYMENT") {
        pendingOrderForRetry = {
          _id: order._id,
          orderNumber: order.orderNumber,
        };
        setPendingOnlineOrder(pendingOrderForRetry);
        await redirectToPaymentGateway(order._id);
        return;
      }

      toast.success("Order placed successfully.", {
        description: `Order ${order.orderNumber} • ${formatProductPrice(order.totalPayable)} • ${ORDER_STATUS_LABELS[order.orderStatus]} • Payment ${order.paymentStatus}`,
      });
      refreshCart();
      router.push("/dashboard/customer/orders");
      router.refresh();
    } catch (caughtError) {
      const baseMessage = getAuthErrorMessage(
        caughtError,
        pendingOrderForRetry
          ? "Online payment could not be started. Please try again."
          : "Failed to place your order. Please try again."
      );
      const message = pendingOrderForRetry
        ? `Order ${pendingOrderForRetry.orderNumber} was created, but payment could not be started. ${baseMessage}`
        : baseMessage;
      setSubmitError(message);
      toast.error(message);
      isSubmittingRef.current = false;
      setSubmitStage("idle");
    }
  }

  useEffect(() => {
    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        isSubmittingRef.current = false;
        setSubmitStage("idle");
      }
    }

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Customer
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          Checkout
        </h2>
        <p className="text-sm text-neutral-600">
          Provide your delivery information, choose a payment method, and
          review your order before placing it.
        </p>
      </div>

      {error ? (
        <DashboardApiNotice
          variant={isUnavailable ? "unavailable" : "error"}
          title="Unable to load your cart"
          message={
            isUnavailable
              ? "The cart endpoint was not found on the backend API. Check that the API is running and try again."
              : error
          }
          onRetry={refetch}
        />
      ) : isLoading ? (
        <CheckoutPageSkeleton />
      ) : items.length === 0 ? (
        <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ShoppingCart className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-neutral-900">
                Your cart is empty
              </h3>
              <p className="mx-auto max-w-md text-sm text-neutral-600">
                Add products to your cart before proceeding to checkout.
              </p>
            </div>
            <Link
              href="/shop"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "mt-1 h-9 gap-2 rounded-lg border-neutral-200 bg-white px-4 text-sm font-medium"
              )}
            >
              <ShoppingCart className="size-4" aria-hidden="true" />
              Continue Shopping
            </Link>
          </div>
        </Card>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isSubmitting}
          className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]"
        >
          <div className="min-w-0 space-y-6">
            <Card className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80">
              <div className="space-y-5 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <MapPin className="size-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-neutral-900">
                      Delivery Information
                    </h3>
                    <p className="text-sm text-neutral-600">
                      Enter the name, phone number, and address for this
                      delivery.
                    </p>
                  </div>
                </div>

                <div className="space-y-5">
                  <Field
                    id={FIELD_IDS.customerName}
                    label="Customer Name"
                    required
                    error={errors.customerName}
                  >
                    <Input
                      {...fieldProps("customerName")}
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Ayesha Rahman"
                      className="h-10"
                      value={values.customerName}
                      onChange={(event) =>
                        updateField("customerName", event.target.value)
                      }
                    />
                  </Field>

                  <Field
                    id={FIELD_IDS.contactNumber}
                    label="Phone Number"
                    required
                    error={errors.contactNumber}
                  >
                    <Input
                      {...fieldProps("contactNumber")}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="e.g. +880 1712-345678"
                      className="h-10"
                      value={values.contactNumber}
                      onChange={(event) =>
                        updateField("contactNumber", event.target.value)
                      }
                    />
                  </Field>

                  <Field
                    id={FIELD_IDS.address}
                    label="Full Delivery Address"
                    required
                    error={errors.address}
                  >
                    <textarea
                      {...fieldProps("address")}
                      rows={4}
                      autoComplete="street-address"
                      placeholder="House, road, area, city"
                      className={textareaClassName}
                      value={values.address}
                      onChange={(event) =>
                        updateField("address", event.target.value)
                      }
                    />
                  </Field>
                </div>
              </div>
            </Card>

            <Card className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80">
              <div className="space-y-4 p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <CreditCard className="size-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-neutral-900">
                      Payment Method
                    </h3>
                    <p className="text-sm text-neutral-600">
                      Choose how you want to pay for this order.
                    </p>
                  </div>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Payment Method"
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                >
                  {PAYMENT_METHOD_OPTIONS.map((option) => {
                    const isSelected = paymentMethod === option.value;
                    const PaymentIcon =
                      option.value === "CASH_ON_DELIVERY"
                        ? Banknote
                        : CreditCard;

                    return (
                      <label
                        key={option.value}
                        className={cn(
                          "relative flex cursor-pointer flex-col gap-1.5 rounded-xl border p-3.5 transition-all duration-200",
                          isSelected
                            ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                            : "border-neutral-200 bg-white hover:border-primary/40 hover:bg-neutral-50/70",
                          isLocked && "cursor-not-allowed opacity-70"
                        )}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={option.value}
                          checked={isSelected}
                          disabled={isLocked}
                          onChange={() => {
                            setPaymentMethod(option.value);
                            setSubmitError(null);
                          }}
                          className="sr-only"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
                            <PaymentIcon
                              className={cn(
                                "size-4 transition-colors duration-200",
                                isSelected
                                  ? "text-primary"
                                  : "text-neutral-500"
                              )}
                              aria-hidden="true"
                            />
                            <span>{option.title}</span>
                          </span>
                          {isSelected ? (
                            <CheckCircle2
                              className="size-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                          ) : null}
                        </div>
                        <p className="text-xs leading-relaxed text-neutral-500">
                          {option.description}
                        </p>
                      </label>
                    );
                  })}
                </div>

                {pendingOnlineOrder ? (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800">
                    Order{" "}
                    <span className="font-semibold">
                      {pendingOnlineOrder.orderNumber}
                    </span>{" "}
                    was created with Online Payment. Delivery details and
                    payment method are locked while you retry starting the
                    payment session for that order.
                  </p>
                ) : null}
              </div>
            </Card>

            <Card className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80">
              <div className="space-y-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-neutral-900">
                    Cart Items
                  </h3>
                  <p className="text-xs font-medium text-neutral-500">
                    {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
                  </p>
                </div>

                <ul
                  aria-label="Cart items"
                  className="divide-y divide-neutral-100"
                >
                  {items.map((item) => (
                    <li
                      key={item.productId}
                      className="flex items-start gap-3 py-4 first:pt-0 last:pb-0 sm:gap-4"
                    >
                      <CheckoutItemImage item={item} />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1">
                            <h4 className="text-sm font-semibold break-words text-neutral-900">
                              {item.productName}
                            </h4>
                            <p className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-neutral-500">
                              <Store
                                className="size-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="truncate">{item.storeName}</span>
                            </p>
                          </div>
                          <p className="shrink-0 text-sm font-bold text-neutral-900">
                            {formatProductPrice(item.subtotal)}
                          </p>
                        </div>

                        <p className="mt-1.5 text-xs text-neutral-600">
                          Qty {item.quantity} ×{" "}
                          {formatProductPrice(item.unitPrice)}
                          {item.unit ? (
                            <span className="text-neutral-500">
                              {" "}
                              / {item.unit}
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          </div>

          <aside className="min-w-0 xl:sticky xl:top-24">
            <Card className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80">
              <div className="space-y-4 p-5">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-neutral-900">
                    Order Summary
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Review your order before placing it.
                  </p>
                </div>

                <dl className="space-y-3 border-t border-neutral-100 pt-4 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-neutral-600">Subtotal</dt>
                    <dd className="font-semibold text-neutral-900">
                      {formatProductPrice(subtotal)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-neutral-600">Discount</dt>
                    <dd className="text-right text-xs font-medium text-neutral-500">
                      Calculated at order placement
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-neutral-600">Delivery Charge</dt>
                    <dd className="text-right text-xs font-medium text-neutral-500">
                      Calculated at order placement
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-neutral-100 pt-3">
                    <dt className="font-semibold text-neutral-900">
                      Total Payable
                    </dt>
                    <dd className="text-right text-xs font-medium text-neutral-500">
                      Calculated at order placement
                    </dd>
                  </div>
                </dl>

                <p className="text-xs leading-relaxed text-neutral-500">
                  Final totals, order status, and payment status are confirmed
                  by the backend response when you place your order.
                </p>

                <div className="rounded-lg border border-neutral-200 bg-neutral-50/60 px-3 py-2.5 text-xs text-neutral-600">
                  <p>
                    <span className="font-semibold text-neutral-800">
                      Payment Method:
                    </span>{" "}
                    {selectedPaymentOption.title}
                  </p>
                  <p className="mt-1">
                    {paymentMethod === "ONLINE_PAYMENT"
                      ? "You will continue to the secure SSLCommerz gateway after your order is created. Your cart is kept until the backend verifies payment."
                      : "Pay in cash when your order is delivered. Payment status remains Pending until collection."}
                  </p>
                </div>

                {submitError ? (
                  <p
                    role="alert"
                    className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive"
                  >
                    {submitError}
                  </p>
                ) : null}

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  aria-busy={isSubmitting}
                  className="h-10 w-full gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs"
                >
                  {isSubmitting ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShoppingBag className="size-4" aria-hidden="true" />
                  )}
                  {submitLabel}
                </Button>
              </div>
            </Card>
          </aside>
        </form>
      )}
    </div>
  );
}
