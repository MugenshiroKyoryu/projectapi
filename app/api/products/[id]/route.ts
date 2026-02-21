import { NextResponse } from "next/server";
import { query } from "@/lib/db";

type RouteParams = { id: string };
type Ctx = { params: RouteParams | Promise<RouteParams> };

type DiscountType = "none" | "percent" | "fixed";
type StockStatus = "in_stock" | "out_of_stock" | "preorder";
type ProductStatus = "draft" | "active" | "archived";

/** JSON-safe type (แทน any) */
type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

type MySqlOkPacket = {
  affectedRows: number;
  insertId?: number;
};

type MySqlError = {
  code?: string;
  errno?: number;
  sqlState?: string;
  sqlMessage?: string;
};

export type ProductRow = {
  id: number;
  sku: string;
  barcode: string | null;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  category_name: string | null;
  brand_name: string | null;
  tags: JsonValue | null; // JSON
  price: string;
  compare_at_price: string | null;
  cost: string | null;
  tax_rate: string | null;
  discount_type: DiscountType;
  discount_value: string | null;
  stock_qty: number;
  reserved_qty: number;
  reorder_point: number | null;
  stock_status: StockStatus;
  weight_kg: string | null;
  length_cm: string | null;
  width_cm: string | null;
  height_cm: string | null;
  shipping_class: string | null;
  cover_image_url: string | null;
  gallery_images: JsonValue | null; // JSON
  status: ProductStatus;
  is_featured: 0 | 1;
  published_at: string | null;
  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string | null;
  notes: string | null;
  attributes: JsonValue | null; // JSON
  created_at: string | null;
  updated_at: string | null;
  deleted_at: string | null;
};

type UpdateProductBody = Partial<{
  sku: string;
  barcode: string | null;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  category_name: string | null;
  brand_name: string | null;
  tags: JsonValue | null;
  price: number | string;
  compare_at_price: number | string | null;
  cost: number | string | null;
  tax_rate: number | string | null;
  discount_type: DiscountType;
  discount_value: number | string | null;
  stock_qty: number;
  reserved_qty: number;
  reorder_point: number | null;
  stock_status: StockStatus;
  weight_kg: number | string | null;
  length_cm: number | string | null;
  width_cm: number | string | null;
  height_cm: number | string | null;
  shipping_class: string | null;
  cover_image_url: string | null;
  gallery_images: JsonValue | null;
  status: ProductStatus;
  is_featured: boolean | 0 | 1;
  published_at: string | Date | null;
  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string | null;
  notes: string | null;
  attributes: JsonValue | null;
}>;

function toTinyInt(v: unknown): 0 | 1 | undefined {
  if (v === undefined) return undefined;
  if (v === true || v === 1 || v === "1") return 1;
  if (v === false || v === 0 || v === "0") return 0;
  return undefined;
}

function toMysqlDateTime(input: unknown): string | null | undefined {
  if (input === undefined) return undefined;
  if (input === null) return null;

  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return input.toISOString().slice(0, 19).replace("T", " ");
  }

  if (typeof input === "string") {
    const s = input.trim();
    if (!s) return null;

    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 19).replace("T", " ");
    }
    return s;
  }

  return null;
}

function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function isDupSlugError(e: unknown): boolean {
  const err = e as MySqlError;
  if (err?.code === "ER_DUP_ENTRY" || err?.errno === 1062) {
    if (typeof err.sqlMessage === "string" && err.sqlMessage.includes("products_slug_unique")) {
      return true;
    }
    return true;
  }
  return false;
}

async function getId(ctx: Ctx): Promise<number | null> {
  const p = await ctx.params;
  const id = Number(p.id);
  return Number.isFinite(id) ? id : null;
}

/**
 * หา slug ที่ไม่ซ้ำ โดย "ยกเว้น" record id ปัจจุบัน (สำคัญสำหรับ PUT)
 */
async function makeUniqueSlugForUpdate(base: string, selfId: number): Promise<string> {
  const b = slugify(base);
  if (!b) return `product-${Date.now()}`;

  const exists = await query<{ c: number }[]>({
    query: "SELECT COUNT(*) as c FROM products WHERE slug = ? AND id <> ?",
    values: [b, selfId],
  });

  if (!exists?.[0] || exists[0].c === 0) return b;

  const rows = await query<{ slug: string }[]>({
    query:
      "SELECT slug FROM products WHERE slug LIKE ? AND id <> ? ORDER BY slug DESC LIMIT 50",
    values: [`${b}%`, selfId],
  });

  const used = new Set((rows ?? []).map((r) => r.slug));
  for (let i = 2; i < 10_000; i++) {
    const candidate = `${b}-${i}`;
    if (!used.has(candidate)) return candidate;
  }

  return `${b}-${Date.now()}`;
}

export async function GET(_request: Request, ctx: Ctx) {
  const id = await getId(ctx);
  if (id === null) return NextResponse.json({ message: "invalid id" }, { status: 400 });

  const rows = await query<ProductRow[]>({
    query: "SELECT * FROM products WHERE id = ?",
    values: [id],
  });

  if (!rows || rows.length === 0) {
    return NextResponse.json({ message: "not found" }, { status: 404 });
  }

  return NextResponse.json(rows[0], { status: 200 });
}

export async function PUT(request: Request, ctx: Ctx) {
  const id = await getId(ctx);
  if (id === null) return NextResponse.json({ message: "invalid id" }, { status: 400 });

  const body = (await request.json()) as UpdateProductBody;

  const allowed: (keyof UpdateProductBody)[] = [
    "sku",
    "barcode",
    "name",
    "slug",
    "short_description",
    "description",
    "category_name",
    "brand_name",
    "tags",
    "price",
    "compare_at_price",
    "cost",
    "tax_rate",
    "discount_type",
    "discount_value",
    "stock_qty",
    "reserved_qty",
    "reorder_point",
    "stock_status",
    "weight_kg",
    "length_cm",
    "width_cm",
    "height_cm",
    "shipping_class",
    "cover_image_url",
    "gallery_images",
    "status",
    "is_featured",
    "published_at",
    "meta_title",
    "meta_description",
    "meta_keywords",
    "notes",
    "attributes",
  ];

  const sets: string[] = [];
  const values: unknown[] = [];

  // ถ้าจะอัปเดต slug ให้ทำให้ unique ก่อน
  let resolvedSlug: string | undefined;

  if (Object.prototype.hasOwnProperty.call(body, "slug")) {
    const raw = body.slug;
    if (raw !== undefined) {
      const base = String(raw ?? "").trim();
      resolvedSlug = await makeUniqueSlugForUpdate(base, id);
    }
  }

  for (const key of allowed) {
    if (!Object.prototype.hasOwnProperty.call(body, key)) continue;

    let v: unknown = body[key];

    if (key === "slug" && resolvedSlug !== undefined) {
      v = resolvedSlug;
    }

    // JSON columns -> stringified
    if (key === "tags" || key === "gallery_images" || key === "attributes") {
      v = v === null ? null : JSON.stringify(v);
    }

    // boolean -> tinyint(1)
    if (key === "is_featured") {
      const t = toTinyInt(v);
      if (t === undefined) continue;
      v = t;
    }

    // datetime -> MySQL DATETIME
    if (key === "published_at") {
      v = toMysqlDateTime(v);
      if (v === undefined) continue;
    }

    sets.push(`${String(key)} = ?`);
    values.push(v);
  }

  if (sets.length === 0) {
    return NextResponse.json({ message: "no fields to update" }, { status: 400 });
  }

  values.push(id);

  // retry กันกรณี race condition: ยังชน slug เพราะมี request อื่นแทรก
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const result = await query<MySqlOkPacket>({
        query: `UPDATE products SET ${sets.join(", ")} WHERE id = ?`,
        values,
      });

      const ok = result.affectedRows > 0;

      return NextResponse.json(
        {
          message: ok ? "success" : "error",
          status: 200,
          id,
          slug: resolvedSlug,
        },
        { status: 200 }
      );
    } catch (e) {
      if (!isDupSlugError(e)) throw e;

      // ถ้า slug ซ้ำจริง ๆ ให้ generate ใหม่แล้วแทนค่าใน values ตำแหน่ง slug
      if (resolvedSlug !== undefined) {
        const base = body.slug?.trim() ? String(body.slug) : resolvedSlug;
        resolvedSlug = await makeUniqueSlugForUpdate(`${base}-${attempt + 2}`, id);

        const slugIndexInSets = sets.findIndex((s) => s.startsWith("slug = ?"));
        if (slugIndexInSets >= 0) {
          values[slugIndexInSets] = resolvedSlug;
        }
      } else {
        // ถ้าไม่ได้ตั้งใจอัปเดต slug แต่ดันชน unique แปลว่าคุณส่ง slug มาอยู่ดี
        throw e;
      }
    }
  }

  return NextResponse.json({ message: "could not resolve unique slug" }, { status: 409 });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const id = await getId(ctx);
  if (id === null) return NextResponse.json({ message: "invalid id" }, { status: 400 });

  const result = await query<MySqlOkPacket>({
    query: "DELETE FROM products WHERE id = ?",
    values: [id],
  });

  const ok = result.affectedRows > 0;

  return NextResponse.json(
    { message: ok ? "success" : "error", status: 200, id },
    { status: 200 }
  );
}