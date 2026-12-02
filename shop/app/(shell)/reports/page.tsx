"use client";

import { useMemo } from "react";

import { ShopIcon } from "@/components/icons";
import { Card, PageHeader } from "@/components/ui";
import { formatMoney, vehicleLabel } from "@/lib/format";
import { useShop } from "@/lib/shop-context";

export default function ReportsPage() {
  const { state } = useShop();

  const stats = useMemo(() => {
    if (!state) return null;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const payments = state.payments ?? [];
    const monthPayments = payments.filter((item) => new Date(item.paidAt) >= monthStart);
    const revenue = monthPayments.reduce((sum, item) => sum + item.amount, 0);
    const closed = state.repairOrders.filter((item) => item.status === "picked_up");
    const monthClosed = closed.filter(
      (item) => item.pickedUpAt && new Date(item.pickedUpAt) >= monthStart,
    );
    const active = state.repairOrders.filter(
      (item) => item.status !== "picked_up" && item.status !== "cancelled",
    );
    const awaiting = active.filter(
      (item) =>
        item.status === "awaiting_approval" ||
        item.estimate?.status === "sent" ||
        (item.foundProblems ?? []).some((fp) => fp.estimate.status === "sent"),
    );
    const byService = new Map<string, number>();
    for (const order of monthClosed) {
      byService.set(order.serviceSummary, (byService.get(order.serviceSummary) ?? 0) + 1);
    }
    const topServices = [...byService.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    return {
      revenue,
      monthClosed: monthClosed.length,
      active: active.length,
      awaiting: awaiting.length,
      appointmentsToday: state.appointments.filter((item) => {
        const at = new Date(item.scheduledAt);
        return (
          item.status !== "cancelled" &&
          at.getFullYear() === now.getFullYear() &&
          at.getMonth() === now.getMonth() &&
          at.getDate() === now.getDate()
        );
      }).length,
      topServices,
      recentPayments: [...monthPayments]
        .sort((a, b) => +new Date(b.paidAt) - +new Date(a.paidAt))
        .slice(0, 8),
    };
  }, [state]);

  if (!state || !stats) return null;

  return (
    <div className="grid gap-6">
      <PageHeader title="Reports" icon="reports" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <p className="text-sm text-gt-muted">Month revenue</p>
          <p className="mt-2 text-3xl font-extrabold">{formatMoney(stats.revenue)}</p>
        </Card>
        <Card>
          <p className="text-sm text-gt-muted">Completed this month</p>
          <p className="mt-2 text-3xl font-extrabold">{stats.monthClosed}</p>
        </Card>
        <Card>
          <p className="text-sm text-gt-muted">Active ROs</p>
          <p className="mt-2 text-3xl font-extrabold">{stats.active}</p>
        </Card>
        <Card>
          <p className="text-sm text-gt-muted">Awaiting approval</p>
          <p className="mt-2 text-3xl font-extrabold">{stats.awaiting}</p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <ShopIcon name="jobs" className="h-[18px] w-[18px] text-gt-primary-deep" />
            Top services this month
          </h2>
          {stats.topServices.length === 0 ? (
            <p className="text-gt-muted">No completed work yet this month.</p>
          ) : (
            <div className="grid gap-2">
              {stats.topServices.map(([name, count]) => (
                <div key={name} className="flex items-center justify-between gap-3 rounded-xl bg-gt-card-alt px-4 py-3">
                  <p className="font-medium">{name}</p>
                  <p className="font-bold text-gt-primary-deep">{count}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <ShopIcon name="today" className="h-[18px] w-[18px] text-gt-primary-deep" />
            Recent payments
          </h2>
          {stats.recentPayments.length === 0 ? (
            <p className="text-gt-muted">No payments recorded this month.</p>
          ) : (
            <div className="grid gap-2">
              {stats.recentPayments.map((payment) => {
                const customer = state.customers.find((item) => item.id === payment.customerId);
                const order = state.repairOrders.find((item) => item.id === payment.repairOrderId);
                const vehicle = state.vehicles.find((item) => item.id === order?.vehicleId);
                return (
                  <div key={payment.id} className="rounded-xl bg-gt-card-alt px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-bold">{formatMoney(payment.amount)}</p>
                      <p className="text-sm text-gt-muted">
                        {payment.methodBrand} •••• {payment.methodLast4}
                      </p>
                    </div>
                    <p className="mt-1 text-sm text-gt-muted">
                      {customer?.fullName}
                      {vehicle ? ` · ${vehicleLabel(vehicle)}` : ""}
                      {order ? ` · RO #${order.number}` : ""}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
      <Card>
        <p className="text-sm text-gt-muted">Appointments scheduled today</p>
        <p className="mt-2 text-2xl font-extrabold">{stats.appointmentsToday}</p>
      </Card>
    </div>
  );
}
