"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { cn } from "@/lib/utils/cn";
import { formatRupiah, formatRupiahBalance } from "@/lib/utils/format";

export function LaporanClient({
  chartData,
  totalIncome,
  totalExpense,
}: {
  chartData: { date: string; pemasukan: number; pengeluaran: number }[];
  totalIncome: number;
  totalExpense: number;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">
            Laporan & Wawasan
          </h1>
          <p className="font-caption text-caption text-on-surface-variant">
            Tinjau pola pengeluaran dan pemasukan Anda
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-gutter md:grid-cols-3">
        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
          <p className="font-caption text-caption text-on-surface-variant">
            Total Pemasukan
          </p>
          <p className="font-headline-lg text-headline-lg text-primary tabular-nums tracking-tight">
            {formatRupiah(totalIncome)}
          </p>
        </div>
        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
          <p className="font-caption text-caption text-on-surface-variant">
            Total Pengeluaran
          </p>
          <p className="font-headline-lg text-headline-lg text-tertiary tabular-nums tracking-tight">
            {formatRupiah(totalExpense)}
          </p>
        </div>
        <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
          <p className="font-caption text-caption text-on-surface-variant">
            Saldo Bersih
          </p>
          <p className={cn("font-headline-lg text-headline-lg tabular-nums tracking-tight", totalIncome >= totalExpense ? "text-primary" : "text-tertiary")}>
            {formatRupiahBalance(totalIncome - totalExpense)}
          </p>
        </div>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        {/* Chart (8 columns) */}
        <div className="lg:col-span-8">
          <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
            <h2 className="font-title-md text-title-md text-on-surface mb-4">
              Tren Pemasukan & Pengeluaran
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12, fill: "#3c4a42" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: "#3c4a42" }}
                    axisLine={false}
                    tickLine={false}
                    label={{ value: "Rupiah", angle: -90, position: "insideLeft" }}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    formatter={(value) => formatRupiah(Number(value ?? 0))}
                  />
                  <Legend />
                  <Bar
                    dataKey="pemasukan"
                    stackId="a"
                    fill="#10b981"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="pengeluaran"
                    stackId="a"
                    fill="#a43a3a"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-3 font-caption text-caption text-on-surface-variant">
              Data harian untuk bulan ini. Setiap batang menunjukkan pemasukan
              dan pengeluaran per hari.
            </p>
          </div>
        </div>

        {/* Insights (4 columns) */}
        <div className="lg:col-span-4 flex flex-col gap-gutter">
          <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
            <h2 className="font-title-md text-title-md text-on-surface mb-4">
              Ringkasan
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md text-on-surface-variant">
                  Rata-rata pengeluaran per hari
                </span>
                <span className="font-label-md text-label-md text-on-surface tabular-nums">
                  {chartData.length > 0 ? formatRupiah(totalExpense / chartData.length) : formatRupiah(0)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md text-on-surface-variant">
                  Hari dengan pengeluaran terbanyak
                </span>
                <span className="font-label-md text-label-md text-on-surface tabular-nums">
                  {chartData.length > 0 ? formatRupiah(Math.max(...chartData.map((d) => d.pengeluaran))) : formatRupiah(0)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-label-md text-label-md text-on-surface-variant">
                  Saldo akhir bulan
                </span>
                <span className={cn("font-label-md text-label-md tabular-nums", totalIncome >= totalExpense ? "text-primary" : "text-tertiary")}>
                  {formatRupiahBalance(totalIncome - totalExpense)}
                </span>
              </div>
            </div>
          </div>

          <div className="ambient-shadow border-outline-variant/50 bg-surface-container-lowest rounded-xl border p-6">
            <h2 className="font-title-md text-title-md text-on-surface mb-4">
              Tips
            </h2>
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <span className="text-primary shrink-0">💡</span>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  Catat transaksi segera setelah terjadi agar data lebih akurat.
                </p>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary shrink-0">💡</span>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  Gunakan Telegram untuk catat cepat kapan saja, di mana saja.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
