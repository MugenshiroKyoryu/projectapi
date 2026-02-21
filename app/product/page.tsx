"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type DiscountType = "none" | "percent" | "fixed";
type StockStatus = "in_stock" | "out_of_stock" | "preorder";
type ProductStatus = "draft" | "active" | "archived";

type ProductRow = {
  id: number;
  sku: string;
  name: string;
  slug: string;
  category_name: string | null;
  brand_name: string | null;
  price: string;
  compare_at_price: string | null;
  discount_type: DiscountType;
  discount_value: string | null;
  stock_qty: number;
  reserved_qty: number;
  stock_status: StockStatus;
  status: ProductStatus;
  is_featured: 0 | 1;
  published_at: string | null;
};

function safeNumber(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function fmtMoney(v: string | number | null | undefined): string {
  const n = safeNumber(v ?? 0);
  return n.toLocaleString("th-TH", { minimumFractionDigits: 2 });
}

function fmtDate(d: string | null | undefined): string {
  if (!d) return "";
  const iso = d.includes("T") ? d : d.replace(" ", "T");
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("th-TH");
}

function StatusPill({ status }: { status: ProductStatus }) {
  const cls =
    status === "active"
      ? "bg-emerald-100 text-emerald-800 ring-emerald-200"
      : status === "draft"
      ? "bg-amber-100 text-amber-800 ring-amber-200"
      : "bg-gray-100 text-gray-700 ring-gray-200";

  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs ring-1 ${cls}`}>
      {status}
    </span>
  );
}

export default function ProductPage() {
  const [items, setItems] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      if (!res.ok) throw new Error("โหลดข้อมูลไม่สำเร็จ");
      const data = (await res.json()) as ProductRow[];

      // ✅ เรียง id จากน้อย → มาก
      const sorted = [...data].sort((a, b) => a.id - b.id);

      setItems(sorted);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Network error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;

    return items.filter((p) =>
      [
        p.id,
        p.sku,
        p.name,
        p.slug,
        p.category_name,
        p.brand_name,
      ]
        .join(" ")
        .toLowerCase()
        .includes(s)
    );
  }, [items, q]);

  const handleDelete = async (id: number) => {
    if (!confirm("ยืนยันการลบ?")) return;
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-[1400px]">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold">ระบบจัดการสินค้า</h1>

          <div className="flex gap-2">
            <input
              className="w-72 rounded-lg border px-3 py-2 text-sm"
              placeholder="ค้นหา..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />

            <Link
              href="/product/create"
              className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              + เพิ่มสินค้า
            </Link>
          </div>
        </div>

        {err && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
            {err}
          </div>
        )}

        {loading && (
          <div className="mb-4 rounded-lg bg-white border p-3 text-sm">
            กำลังโหลดข้อมูล...
          </div>
        )}

        <div className="w-full">
  <table className="w-full table-auto text-sm">
    <thead className="bg-gray-50">
      <tr className="[&>th]:px-4 [&>th]:py-3 text-left font-semibold text-gray-700">
        <th>ID</th>
        <th>SKU</th>
        <th>ชื่อสินค้า</th>
        <th>Slug</th>
        <th>หมวดหมู่</th>
        <th>แบรนด์</th>
        <th className="text-right">ราคาขาย</th>
        <th className="text-right">ก่อนลด</th>
        <th>ส่วนลด</th>
        <th className="text-right">มูลค่า</th>
        <th className="text-center">สต๊อก</th>
        <th className="text-center">จอง</th>
        <th className="text-center">พร้อมขาย</th>
        <th>สถานะ</th>
        <th>แนะนำ</th>
        <th>เผยแพร่</th>
        <th>จัดการ</th>
      </tr>
    </thead>

    <tbody className="divide-y divide-gray-100">
      {filtered.map((item) => {
        const available = item.stock_qty - item.reserved_qty;

        return (
          <tr key={item.id} className="hover:bg-gray-50 transition">
            <td className="px-4 py-4">{item.id}</td>
            <td className="px-4 py-4 font-mono">{item.sku}</td>
            <td className="px-4 py-4 font-semibold">{item.name}</td>
            <td className="px-4 py-4 text-gray-500">{item.slug}</td>
            <td className="px-4 py-4">{item.category_name}</td>
            <td className="px-4 py-4">{item.brand_name}</td>

            <td className="px-4 py-4 text-right tabular-nums">
              {fmtMoney(item.price)}
            </td>

            <td className="px-4 py-4 text-right tabular-nums">
              {fmtMoney(item.compare_at_price)}
            </td>

            <td className="px-4 py-4">{item.discount_type}</td>

            <td className="px-4 py-4 text-right tabular-nums">
              {fmtMoney(item.discount_value)}
            </td>

            <td className="px-4 py-4 text-center">{item.stock_qty}</td>
            <td className="px-4 py-4 text-center">{item.reserved_qty}</td>
            <td className="px-4 py-4 text-center font-bold">{available}</td>

            <td className="px-4 py-4">
              <StatusPill status={item.status} />
            </td>

            <td className="px-4 py-4 text-center">
              {item.is_featured ? "yes" : "no"}
            </td>

            <td className="px-4 py-4">
              {fmtDate(item.published_at)}
            </td>

            <td className="px-4 py-4">
  <div className="flex gap-2">
    <Link
      href={`/product/view/${item.id}`}
      className="inline-flex items-center rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-300"
    >
      Detail
    </Link>

    <Link
      href={`/product/edit/${item.id}`}
      className="inline-flex items-center rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-300"
    >
      Edit
    </Link>

    <button
      onClick={() => handleDelete(item.id)}
      className="inline-flex items-center rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-300"
    >
      Delete
    </button>
  </div>
</td>
          </tr>
        );
      })}
    </tbody>
  </table>

  <div className="mt-4 text-sm text-gray-600">
    แสดง {filtered.length.toLocaleString("th-TH")} รายการ
  </div>
</div>
      </div>
    </div>
  );
}