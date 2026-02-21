// app/api/products/route.ts
import { NextResponse } from "next/server";
import { query } from "@/lib/db";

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

type CreateProductBody = Partial<{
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

function safeJsonParse(s: string): JsonValue | null {
  try {
    return JSON.parse(s) as JsonValue;
  } catch {
    return null;
  }
}

function toTinyInt(v: unknown): 0 | 1 {
  if (v === true || v === 1 || v === "1") return 1;
  return 0;
}

function toMysqlDateTime(input: unknown): string | null {
  if (input === null || input === undefined) return null;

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
    return s; // assume already mysql datetime
  }

  return null;
}

/** ทำ slug ให้สะอาด */
function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * หา slug ที่ไม่ซ้ำ: base, base-2, base-3, ...
 * หมายเหตุ: ยังมี race condition ได้ ถ้ายิงพร้อมกันหลาย request
 * เราเลยมี retry ตอน insert อีกชั้นหนึ่ง
 */
async function makeUniqueSlug(base: string): Promise<string> {
  const b = slugify(base);
  if (!b) return `product-${Date.now()}`;

  const exists = await query<{ c: number }[]>({
    query: "SELECT COUNT(*) as c FROM products WHERE slug = ?",
    values: [b],
  });

  if (!exists?.[0] || exists[0].c === 0) return b;

  const rows = await query<{ slug: string }[]>({
    query: "SELECT slug FROM products WHERE slug LIKE ? ORDER BY slug DESC LIMIT 50",
    values: [`${b}%`],
  });

  const used = new Set((rows ?? []).map((r) => r.slug));
  for (let i = 2; i < 10_000; i++) {
    const candidate = `${b}-${i}`;
    if (!used.has(candidate)) return candidate;
  }

  return `${b}-${Date.now()}`;
}

function isDupSlugError(e: unknown): boolean {
  const err = e as MySqlError;
  if (err?.code === "ER_DUP_ENTRY" || err?.errno === 1062) {
    // ถ้าอยากชัวร์เฉพาะ slug unique index:
    if (typeof err.sqlMessage === "string" && err.sqlMessage.includes("products_slug_unique")) {
      return true;
    }
    // เผื่อ index name ต่างกันก็ยังถือว่า dup-entry
    return true;
  }
  return false;
}

/**
 * GET /api/products
 */
export async function GET(_request: Request) {
  const rows = await query<ProductRow[]>({
    query: "SELECT * FROM products WHERE deleted_at IS NULL ORDER BY id DESC",
    values: [],
  });

  const mapped = (rows ?? []).map((r) => ({
    ...r,
    tags: typeof r.tags === "string" ? safeJsonParse(r.tags) : r.tags,
    gallery_images:
      typeof r.gallery_images === "string" ? safeJsonParse(r.gallery_images) : r.gallery_images,
    attributes: typeof r.attributes === "string" ? safeJsonParse(r.attributes) : r.attributes,
  }));

  return NextResponse.json(mapped, { status: 200 });
}

/**
 * POST /api/products
 * - auto-unique slug
 * - retry ถ้าเจอ duplicate slug (กันยิงพร้อมกัน)
 */
export async function POST(request: Request) {
  const body = (await request.json()) as CreateProductBody;

  const sku = body.sku ?? "";
  const barcode = body.barcode ?? null;
  const name = body.name ?? "";
  const short_description = body.short_description ?? null;
  const description = body.description ?? null;

  const category_name = body.category_name ?? null;
  const brand_name = body.brand_name ?? null;

  const tags = body.tags === undefined ? null : body.tags;
  const tagsJson = tags === null ? null : JSON.stringify(tags);

  const price = body.price ?? 0;
  const compare_at_price = body.compare_at_price ?? null;
  const cost = body.cost ?? null;
  const tax_rate = body.tax_rate ?? null;

  const discount_type: DiscountType = body.discount_type ?? "none";
  const discount_value = body.discount_value ?? null;

  const stock_qty = body.stock_qty ?? 0;
  const reserved_qty = body.reserved_qty ?? 0;
  const reorder_point = body.reorder_point ?? null;
  const stock_status: StockStatus = body.stock_status ?? "in_stock";

  const weight_kg = body.weight_kg ?? null;
  const length_cm = body.length_cm ?? null;
  const width_cm = body.width_cm ?? null;
  const height_cm = body.height_cm ?? null;

  const shipping_class = body.shipping_class ?? null;

  const cover_image_url = body.cover_image_url ?? null;
  const gallery_images = body.gallery_images === undefined ? null : body.gallery_images;
  const galleryJson = gallery_images === null ? null : JSON.stringify(gallery_images);

  const status: ProductStatus = body.status ?? "draft";
  const is_featured: 0 | 1 = toTinyInt(body.is_featured);

  const published_at = toMysqlDateTime(body.published_at);

  const meta_title = body.meta_title ?? null;
  const meta_description = body.meta_description ?? null;
  const meta_keywords = body.meta_keywords ?? null;

  const notes = body.notes ?? null;
  const attributes = body.attributes === undefined ? null : body.attributes;
  const attributesJson = attributes === null ? null : JSON.stringify(attributes);

  // validation ขั้นต่ำ
  if (!sku || !name) {
    return NextResponse.json({ message: "sku and name are required" }, { status: 400 });
  }

  // base slug: ถ้ามี slug ส่งมาใช้เลย ไม่งั้นใช้ name
  const baseSlug = body.slug?.trim() ? body.slug : name;
  let slug = await makeUniqueSlug(baseSlug);

  // retry insert กัน race condition
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const result = await query<MySqlOkPacket>({
        query: `
          INSERT INTO products (
            sku, barcode, name, slug, short_description, description,
            category_name, brand_name, tags,
            price, compare_at_price, cost, tax_rate,
            discount_type, discount_value,
            stock_qty, reserved_qty, reorder_point, stock_status,
            weight_kg, length_cm, width_cm, height_cm,
            shipping_class,
            cover_image_url, gallery_images,
            status, is_featured, published_at,
            meta_title, meta_description, meta_keywords,
            notes, attributes,
            created_at, updated_at
          ) VALUES (
            ?, ?, ?, ?, ?, ?,
            ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?, ?,
            ?,
            ?, ?,
            ?, ?, ?,
            ?, ?, ?,
            ?, ?,
            NOW(), NOW()
          )
        `,
        values: [
          sku,
          barcode,
          name,
          slug,
          short_description,
          description,

          category_name,
          brand_name,
          tagsJson,

          price,
          compare_at_price,
          cost,
          tax_rate,

          discount_type,
          discount_value,

          stock_qty,
          reserved_qty,
          reorder_point,
          stock_status,

          weight_kg,
          length_cm,
          width_cm,
          height_cm,

          shipping_class,

          cover_image_url,
          galleryJson,

          status,
          is_featured,
          published_at,

          meta_title,
          meta_description,
          meta_keywords,

          notes,
          attributesJson,
        ],
      });

      const newId = result.insertId ?? 0;

      const rows = await query<ProductRow[]>({
        query: "SELECT * FROM products WHERE id = ?",
        values: [newId],
      });

      if (!rows || rows.length === 0) {
        return NextResponse.json({ message: "created but not found" }, { status: 201 });
      }

      const row = rows[0];
      const mapped = {
        ...row,
        tags: typeof row.tags === "string" ? safeJsonParse(row.tags) : row.tags,
        gallery_images:
          typeof row.gallery_images === "string"
            ? safeJsonParse(row.gallery_images)
            : row.gallery_images,
        attributes:
          typeof row.attributes === "string" ? safeJsonParse(row.attributes) : row.attributes,
      };

      return NextResponse.json(mapped, { status: 201 });
    } catch (e) {
      if (!isDupSlugError(e)) throw e;

      // ถ้า slug ซ้ำระหว่างทาง ให้ลอง slug ใหม่
      slug = await makeUniqueSlug(`${baseSlug}-${attempt + 2}`);
      continue;
    }
  }

  return NextResponse.json(
    { message: "could not generate unique slug" },
    { status: 409 }
  );
}