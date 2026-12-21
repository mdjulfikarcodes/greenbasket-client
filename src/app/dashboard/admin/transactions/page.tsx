"use client";

import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Eye,
  Filter,
  X,
} from "lucide-react";

import { PaymentStatusBadge } from "@/components/dashboard/OrderBadges";
import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { TransactionDetailsDialog } from "@/components/dashboard/TransactionDetailsDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAdminTransactions } from "@/hooks/useCatalog";
import { formatOrderDate, PAYMENT_METHOD_LABELS } from "@/lib/orders";
import { formatProductPrice } from "@/lib/products";
import type { PaymentStatus, Transaction } from "@/types/catalog";

const TRANSACTIONS_PAGE_LIMIT = 10;

type PaymentStatusFilter = PaymentStatus | "ALL";

const PAYMENT_STATUS_FILTERS: ReadonlyArray<{
  value: PaymentStatusFilter;
  label: string;
}> = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "PAID", label: "Paid" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
];

function getOrderNumber(transaction: Transaction) {
  const orderNumber = transaction.orderNumber?.trim();
  return orderNumber ? orderNumber : "Unavailable";
}

function getCustomerName(transaction: Transaction) {
  const customerName = transaction.customerName?.trim();
  return customerName ? customerName : "Unknown customer";
}

function getCustomerEmail(transaction: Transaction) {
  const customerEmail = transaction.customerEmail?.trim();
  return customerEmail ? customerEmail : "Email unavailable";
}

function TransactionsSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80"
    >
      <div className="space-y-3 p-4 sm:p-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="h-14 animate-pulse rounded-lg bg-neutral-200/80"
          />
        ))}
      </div>
    </Card>
  );
}

export default function AdminTransactionsPage() {
  const [page, setPage] = useState(1);
  const [paymentStatusFilter, setPaymentStatusFilter] =
    useState<PaymentStatusFilter>("ALL");
  const [selectedTransactionId, setSelectedTransactionId] = useState<
    string | null
  >(null);

  const filterParam =
    paymentStatusFilter === "ALL" ? undefined : paymentStatusFilter;

  const { data, isLoading, error, errorCode, refetch } = useAdminTransactions(
    page,
    TRANSACTIONS_PAGE_LIMIT,
    filterParam
  );

  const transactions: Transaction[] = data?.transactions ?? [];
  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 0;
  const totalTransactions = pagination?.total ?? 0;
  const currentPage = pagination?.page ?? page;
  const isUnavailable = errorCode === "NOT_FOUND";
  const isFiltered = paymentStatusFilter !== "ALL";
  const activeFilterLabel =
    PAYMENT_STATUS_FILTERS.find(
      (filter) => filter.value === paymentStatusFilter
    )?.label ?? "";

  function handleFilterChange(nextFilter: PaymentStatusFilter) {
    if (nextFilter === paymentStatusFilter) {
      return;
    }

    setPaymentStatusFilter(nextFilter);
    setPage(1);
    refetch();
  }

  function handlePageChange(nextPage: number) {
    if (nextPage === page || nextPage < 1 || nextPage > totalPages) {
      return;
    }

    setPage(nextPage);
    refetch();
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Admin
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          Manage Transactions
        </h2>
        <p className="text-sm text-neutral-600">
          Review customer payment transactions, filter by payment status, and
          inspect read-only transaction details.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-neutral-200/80 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-sm font-semibold text-neutral-800">
          <Filter className="size-4 text-neutral-500" aria-hidden="true" />
          Payment Status
        </p>
        <div
          role="group"
          aria-label="Filter transactions by payment status"
          className="flex flex-wrap items-center gap-2"
        >
          {PAYMENT_STATUS_FILTERS.map((filter) => {
            const isActive = filter.value === paymentStatusFilter;

            return (
              <Button
                key={filter.value}
                type="button"
                variant={isActive ? "default" : "outline"}
                size="sm"
                disabled={isLoading}
                aria-pressed={isActive}
                onClick={() => handleFilterChange(filter.value)}
                className={
                  isActive
                    ? "h-8 rounded-full px-3 text-xs font-semibold shadow-xs"
                    : "h-8 rounded-full border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                }
              >
                {filter.label}
              </Button>
            );
          })}
        </div>
      </div>

      {error ? (
        <DashboardApiNotice
          variant={isUnavailable ? "unavailable" : "error"}
          title="Unable to load transactions"
          message={
            isUnavailable
              ? "The admin transactions endpoint was not found on the backend API. Check that the API is running and try again."
              : error
          }
          onRetry={refetch}
        />
      ) : isLoading ? (
        <>
          <p role="status" className="sr-only">
            Loading transactions...
          </p>
          <TransactionsSkeleton />
        </>
      ) : transactions.length === 0 ? (
        <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <CreditCard className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-neutral-900">
                {isFiltered
                  ? "No matching transactions"
                  : "No payment transactions available"}
              </h3>
              <p className="mx-auto max-w-md text-sm text-neutral-600">
                {isFiltered
                  ? `No transactions with the "${activeFilterLabel}" payment status were found. Try another payment status.`
                  : "No payment transactions are available."}
              </p>
            </div>
            {isFiltered ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleFilterChange("ALL")}
                className="mt-1 h-9 gap-2 rounded-lg border-neutral-200 bg-white px-4 text-sm font-medium"
              >
                <X className="size-4" aria-hidden="true" />
                Clear Filter
              </Button>
            ) : null}
          </div>
        </Card>
      ) : (
        <>
          <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
            <div className="hidden overflow-x-auto xl:block">
              <table
                aria-label="Payment transactions"
                className="w-full min-w-[1040px] text-left text-sm"
              >
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50/60 text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                    <th scope="col" className="px-4 py-3">
                      Transaction ID
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Order Number
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Customer
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Amount
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Payment Method
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Payment Status
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Transaction Date
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr
                      key={transaction._id}
                      className="border-b border-neutral-100 last:border-b-0 hover:bg-neutral-50/60"
                    >
                      <td className="px-4 py-3">
                        <span
                          title={transaction.transactionId}
                          className="block max-w-[190px] truncate font-mono text-xs font-semibold text-neutral-900"
                        >
                          {transaction.transactionId}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-neutral-900">
                        {getOrderNumber(transaction)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-neutral-900">
                          {getCustomerName(transaction)}
                        </p>
                        <p className="text-xs break-all text-neutral-500">
                          {getCustomerEmail(transaction)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-neutral-900">
                        {formatProductPrice(transaction.amount)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-neutral-700">
                        {PAYMENT_METHOD_LABELS[transaction.paymentMethod]}
                      </td>
                      <td className="px-4 py-3">
                        <PaymentStatusBadge
                          status={transaction.paymentStatus}
                        />
                      </td>
                      <td className="px-4 py-3 text-neutral-600">
                        {formatOrderDate(transaction.transactionTime)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setSelectedTransactionId(transaction.transactionId)
                          }
                          aria-label={`View details for transaction ${transaction.transactionId}`}
                          className="h-8 gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          View Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul
              aria-label="Payment transactions"
              className="divide-y divide-neutral-100 xl:hidden"
            >
              {transactions.map((transaction) => (
                <li
                  key={transaction._id}
                  className="space-y-4 px-4 py-4 sm:px-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                        Transaction ID
                      </p>
                      <p className="font-mono text-xs font-semibold break-all text-neutral-900">
                        {transaction.transactionId}
                      </p>
                    </div>
                    <PaymentStatusBadge status={transaction.paymentStatus} />
                  </div>

                  <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
                    <div className="min-w-0 space-y-0.5">
                      <dt className="text-xs font-medium text-neutral-500">
                        Order Number
                      </dt>
                      <dd className="font-medium text-neutral-900">
                        {getOrderNumber(transaction)}
                      </dd>
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <dt className="text-xs font-medium text-neutral-500">
                        Transaction Date
                      </dt>
                      <dd className="text-neutral-700">
                        {formatOrderDate(transaction.transactionTime)}
                      </dd>
                    </div>
                    <div className="min-w-0 space-y-0.5 sm:col-span-2">
                      <dt className="text-xs font-medium text-neutral-500">
                        Customer
                      </dt>
                      <dd className="font-medium break-words text-neutral-900">
                        {getCustomerName(transaction)}
                      </dd>
                      <dd className="text-xs break-all text-neutral-500">
                        {getCustomerEmail(transaction)}
                      </dd>
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <dt className="text-xs font-medium text-neutral-500">
                        Amount
                      </dt>
                      <dd className="font-semibold text-neutral-900">
                        {formatProductPrice(transaction.amount)}
                      </dd>
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <dt className="text-xs font-medium text-neutral-500">
                        Payment Method
                      </dt>
                      <dd className="text-neutral-700">
                        {PAYMENT_METHOD_LABELS[transaction.paymentMethod]}
                      </dd>
                    </div>
                  </dl>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSelectedTransactionId(transaction.transactionId)
                    }
                    aria-label={`View details for transaction ${transaction.transactionId}`}
                    className="h-9 w-full gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium sm:w-auto"
                  >
                    <Eye className="size-3.5" aria-hidden="true" />
                    View Details
                  </Button>
                </li>
              ))}
            </ul>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-neutral-600">
              Page {currentPage} of {totalPages} · {totalTransactions}{" "}
              {totalTransactions === 1 ? "transaction" : "transactions"}
            </p>
            {totalPages > 1 ? (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="h-9 gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium"
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages}
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="h-9 gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium"
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            ) : null}
          </div>
        </>
      )}

      {selectedTransactionId ? (
        <TransactionDetailsDialog
          key={selectedTransactionId}
          open
          transactionId={selectedTransactionId}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedTransactionId(null);
            }
          }}
        />
      ) : null}
    </div>
  );
}
