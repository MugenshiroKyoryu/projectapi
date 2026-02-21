// D:\nitatwebservice\projectapi\app\product\view\[id]\page.tsx
import Image from "next/image";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

type ProductRow = {
  id: number;
  sku: string;
  barcode: string | null;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;

  category_name: string | null;
  brand_name: string | null;

  price: string;
  compare_at_price: string | null;
  cost: string | null;
  tax_rate: string | null;

  discount_type: string | null;
  discount_value: string | null;

  stock_qty: number | null;
  reserved_qty: number | null;
  reorder_point: number | null;
  stock_status: string | null;
  stock_status_text?: string | null;

  weight_kg: string | null;
  length_cm: string | null;
  width_cm: string | null;
  height_cm: string | null;
  shipping_class: string | null;

  cover_image_url: string | null;
  gallery_images: JsonValue | null;
  attributes: JsonValue | null;

  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string | null;

  is_featured: number | boolean | null;
  status: string | null;
  published_at: string | null;
  notes: string | null;
};

function safeJsonParse(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function toArrayOfStrings(value: unknown): string[] {
  const v = safeJsonParse(value);
  if (Array.isArray(v)) return v.filter((x) => typeof x === "string") as string[];
  return [];
}

function toObjectOrArray(value: unknown): Record<string, unknown> | unknown[] | null {
  const v = safeJsonParse(value);
  if (v && typeof v === "object") return v as Record<string, unknown> | unknown[];
  return null;
}

function n2(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "-";
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return "-";
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

function yn(value: ProductRow["is_featured"]): string {
  return value === true || value === 1 ? "ใช่" : "ไม่ใช่";
}

async function getBaseUrlFromHeaders(): Promise<string> {
  const h = await headers();

  const proto = h.get("x-forwarded-proto") ?? "http";
  const host = h.get("x-forwarded-host") ?? h.get("host");

  if (!host) return "http://localhost:3000";
  return `${proto}://${host}`;
}

async function getProductById(id: string): Promise<ProductRow | null> {
  const base = await getBaseUrlFromHeaders();

  const res = await fetch(`${base}/api/products/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });

  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to load product: ${res.status}`);

  const data = (await res.json()) as ProductRow | ProductRow[];
  return Array.isArray(data) ? (data[0] ?? null) : data;
}

export default async function ProductViewPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const p = await params;
  const id = p?.id;

  if (!id) notFound();

  const product = await getProductById(id);
  if (!product) notFound();

  const gallery = toArrayOfStrings(product.gallery_images);
  const attrs = toObjectOrArray(product.attributes);

  return (
    <div className="py-12">
      <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
        <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg p-6">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 className="font-semibold text-xl text-gray-800 leading-tight">รายละเอียดสินค้า</h2>

            <div className="flex justify-end gap-2">
              <Link
                href="/product"
                className="bg-gray-500 hover:bg-gray-500/80 text-white text-xs font-bold px-4 py-3 rounded"
              >
                กลับ
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-bold mb-2">ข้อมูลพื้นฐาน</h3>
              <p>
                <strong>รหัสสินค้า:</strong> {product.id ?? "-"}
              </p>
              <p>
                <strong>รหัสสินค้า (SKU):</strong> {product.sku ?? "-"}
              </p>
              <p>
                <strong>บาร์โค้ด:</strong> {product.barcode ?? "-"}
              </p>
              <p>
                <strong>ชื่อสินค้า:</strong> {product.name ?? "-"}
              </p>
              <p>
                <strong>ลิงก์ (Slug):</strong> {product.slug ?? "-"}
              </p>
              <p>
                <strong>หมวดหมู่:</strong> {product.category_name ?? "-"}
              </p>
              <p>
                <strong>แบรนด์:</strong> {product.brand_name ?? "-"}
              </p>
            </div>

            <div>
              <h3 className="font-bold mb-2">ข้อมูลราคา</h3>
              <p>
                <strong>ราคาขาย:</strong> {n2(product.price)} บาท
              </p>
              <p>
                <strong>ราคาก่อนลด:</strong> {n2(product.compare_at_price)} บาท
              </p>
              <p>
                <strong>ต้นทุน:</strong> {n2(product.cost)} บาท
              </p>
              <p>
                <strong>อัตราภาษี:</strong> {product.tax_rate ?? "-"} %
              </p>
              <p>
                <strong>ส่วนลด:</strong> {product.discount_type ?? "-"}{" "}
                {product.discount_value ? `(${product.discount_value})` : ""}
              </p>
            </div>

            <div>
              <h3 className="font-bold mb-2">ข้อมูลสต๊อก</h3>
              <p>
                <strong>จำนวนในคลัง:</strong> {product.stock_qty ?? "-"}
              </p>
              <p>
                <strong>จำนวนที่จองแล้ว:</strong> {product.reserved_qty ?? "-"}
              </p>
              <p>
                <strong>จุดสั่งซื้อใหม่:</strong> {product.reorder_point ?? "-"}
              </p>
              <p>
                <strong>สถานะสต๊อก:</strong> {product.stock_status_text ?? product.stock_status ?? "-"}
              </p>
            </div>

            <div>
              <h3 className="font-bold mb-2">ขนาดและน้ำหนัก</h3>
              <p>
                <strong>น้ำหนัก:</strong> {product.weight_kg ?? "-"} กิโลกรัม
              </p>
              <p>
                <strong>ความยาว:</strong> {product.length_cm ?? "-"} ซม.
              </p>
              <p>
                <strong>ความกว้าง:</strong> {product.width_cm ?? "-"} ซม.
              </p>
              <p>
                <strong>ความสูง:</strong> {product.height_cm ?? "-"} ซม.
              </p>
              <p>
                <strong>ประเภทการจัดส่ง:</strong> {product.shipping_class ?? "-"}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="font-bold mb-2">คำอธิบายสินค้า</h3>
            <p>
              <strong>คำอธิบายสั้น:</strong> {product.short_description ?? "-"}
            </p>
            <p className="mt-2">
              <strong>รายละเอียดเพิ่มเติม:</strong>
            </p>
            <div className="bg-gray-100 p-3 rounded whitespace-pre-wrap wrap-break-word">
              {product.description ?? "-"}
            </div>
          </div>

          <div className="mt-6">
            <h3 className="font-bold mb-2">รูปภาพสินค้า</h3>

            {product.cover_image_url ? (
              <div className="mb-3">
                <strong>รูปปก:</strong>
                <br />
                <div className="mt-2 relative w-40 h-40">
                  <Image
                    src={product.cover_image_url}
                    alt="cover"
                    fill
                    sizes="160px"
                    className="rounded border object-cover"
                  />
                </div>
              </div>
            ) : null}

            {gallery.length > 0 ? (
              <div>
                <strong>รูปภาพเพิ่มเติม:</strong>
                <div className="flex gap-3 mt-2 flex-wrap">
                  {gallery.map((img, idx) => (
                    <div key={`${img}-${idx}`} className="relative w-24 h-24">
                      <Image
                        src={img}
                        alt={`gallery-${idx}`}
                        fill
                        sizes="96px"
                        className="rounded border object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-6">
            <h3 className="font-bold mb-2">ข้อมูล SEO</h3>
            <p>
              <strong>Meta Title:</strong> {product.meta_title ?? "-"}
            </p>
            <p>
              <strong>Meta Description:</strong> {product.meta_description ?? "-"}
            </p>
            <p>
              <strong>Meta Keywords:</strong> {product.meta_keywords ?? "-"}
            </p>
          </div>

          <div className="mt-6">
            <h3 className="font-bold mb-2">ข้อมูลเพิ่มเติม</h3>
            <p>
              <strong>สินค้าแนะนำ:</strong> {yn(product.is_featured)}
            </p>
            <p>
              <strong>สถานะสินค้า:</strong> {product.status ?? "-"}
            </p>
            <p>
              <strong>วันที่เผยแพร่:</strong> {product.published_at ?? "-"}
            </p>
            <p>
              <strong>หมายเหตุ:</strong> {product.notes ?? "-"}
            </p>

            {attrs ? (
              <div className="mt-3">
                <strong>คุณสมบัติสินค้า:</strong>
                <pre className="bg-gray-100 p-3 rounded text-sm overflow-auto">
                  {JSON.stringify(attrs, null, 2)}
                </pre>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}