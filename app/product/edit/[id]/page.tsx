// D:\nitatwebservice\projectapi\app\product\[id]\edit\page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

type DiscountType = "none" | "percent" | "fixed";
type StockStatus = "in_stock" | "out_of_stock" | "preorder";
type ProductStatus = "draft" | "active" | "archived";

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
  tags: JsonValue | null;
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
  gallery_images: JsonValue | null;
  status: ProductStatus;
  is_featured: 0 | 1;
  published_at: string | null; // "YYYY-MM-DD HH:mm:ss" หรือ ISO
  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string | null;
  notes: string | null;
  attributes: JsonValue | null;
  created_at: string | null;
  updated_at: string | null;
};

function safeJsonParse(s: string): JsonValue | null {
  try {
    return JSON.parse(s) as JsonValue;
  } catch {
    return null;
  }
}

function toCsv(v: JsonValue | null): string {
  if (!v) return "";
  if (Array.isArray(v)) return v.map(String).join(",");
  if (typeof v === "string") return v;
  return "";
}

function csvToArray(csv: string): string[] {
  return csv
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function toPrettyJson(v: JsonValue | null): string {
  if (!v) return "";
  if (typeof v === "string") {
    // เผื่อ backend เก็บเป็น string json
    const parsed = safeJsonParse(v);
    if (parsed) return JSON.stringify(parsed, null, 2);
    return v;
  }
  return JSON.stringify(v, null, 2);
}

function toDatetimeLocal(value: string | null): string {
  if (!value) return "";
  // รองรับ "YYYY-MM-DD HH:mm:ss" หรือ ISO
  const iso = value.includes("T") ? value : value.replace(" ", "T");
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const mi = pad(d.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

function Input({
  label,
  value,
  onChange,
  readOnly,
  type = "text",
  step,
  hint,
}: {
  label: string;
  value: string;
  onChange?: (v: string) => void;
  readOnly?: boolean;
  type?: string;
  step?: string;
  hint?: string;
}) {
  return (
    <div>
      <div className="font-semibold text-gray-800">{label}</div>
      <input
        className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gray-900/10 ${
          readOnly ? "bg-gray-100 border-gray-200 text-gray-700" : "bg-blue-50 border-amber-100"
        }`}
        value={value}
        readOnly={readOnly}
        type={type}
        step={step}
        onChange={(e) => onChange?.(e.target.value)}
      />
      {hint ? <div className="mt-1 text-xs text-gray-500">{hint}</div> : null}
    </div>
  );
}

function Textarea({
  label,
  value,
  onChange,
  rows = 3,
  mono,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  mono?: boolean;
  hint?: string;
}) {
  return (
    <div>
      <div className="font-semibold text-gray-800">{label}</div>
      <textarea
        className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gray-900/10 bg-blue-50 border-amber-100 ${
          mono ? "font-mono" : ""
        }`}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint ? <div className="mt-1 text-xs text-gray-500">{hint}</div> : null}
    </div>
  );
}

export default function ProductEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const id = useMemo(() => Number(params?.id), [params]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [product, setProduct] = useState<ProductRow | null>(null);

  // form state
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  const [shortDesc, setShortDesc] = useState("");
  const [desc, setDesc] = useState("");

  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");

  const [tagsCsv, setTagsCsv] = useState("");
  const [galleryCsv, setGalleryCsv] = useState("");
  const [attrsJson, setAttrsJson] = useState("");

  const [price, setPrice] = useState("");
  const [compareAt, setCompareAt] = useState("");
  const [cost, setCost] = useState("");
  const [taxRate, setTaxRate] = useState("");

  const [discountType, setDiscountType] = useState<DiscountType>("none");
  const [discountValue, setDiscountValue] = useState("");

  const [stockQty, setStockQty] = useState("0");
  const [reservedQty, setReservedQty] = useState("0");
  const [reorderPoint, setReorderPoint] = useState("");
  const [stockStatus, setStockStatus] = useState<StockStatus>("in_stock");

  const [weightKg, setWeightKg] = useState("");
  const [lengthCm, setLengthCm] = useState("");
  const [widthCm, setWidthCm] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [shippingClass, setShippingClass] = useState("");

  const [coverUrl, setCoverUrl] = useState("");

  const [status, setStatus] = useState<ProductStatus>("draft");
  const [publishedAt, setPublishedAt] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);

  const [metaTitle, setMetaTitle] = useState("");
  const [metaDesc, setMetaDesc] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");

  const [notes, setNotes] = useState("");

  const load = async () => {
    setLoading(true);
    setErr(null);
    setSuccess(null);

    try {
      if (!Number.isFinite(id)) throw new Error("invalid id");

      const res = await fetch(`/api/products/${id}`, { cache: "no-store" });
      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(t || `HTTP ${res.status}`);
      }

      const data = (await res.json()) as ProductRow;
      setProduct(data);

      setSku(data.sku ?? "");
      setBarcode(data.barcode ?? "");
      setName(data.name ?? "");
      setSlug(data.slug ?? "");

      setShortDesc(data.short_description ?? "");
      setDesc(data.description ?? "");

      setCategory(data.category_name ?? "");
      setBrand(data.brand_name ?? "");

      setTagsCsv(toCsv(data.tags));
      setGalleryCsv(toCsv(data.gallery_images));
      setAttrsJson(toPrettyJson(data.attributes));

      setPrice(data.price ?? "");
      setCompareAt(data.compare_at_price ?? "");
      setCost(data.cost ?? "");
      setTaxRate(data.tax_rate ?? "");

      setDiscountType((data.discount_type ?? "none") as DiscountType);
      setDiscountValue(data.discount_value ?? "");

      setStockQty(String(data.stock_qty ?? 0));
      setReservedQty(String(data.reserved_qty ?? 0));
      setReorderPoint(data.reorder_point == null ? "" : String(data.reorder_point));
      setStockStatus((data.stock_status ?? "in_stock") as StockStatus);

      setWeightKg(data.weight_kg ?? "");
      setLengthCm(data.length_cm ?? "");
      setWidthCm(data.width_cm ?? "");
      setHeightCm(data.height_cm ?? "");
      setShippingClass(data.shipping_class ?? "");

      setCoverUrl(data.cover_image_url ?? "");

      setStatus((data.status ?? "draft") as ProductStatus);
      setPublishedAt(toDatetimeLocal(data.published_at));
      setIsFeatured(Boolean(data.is_featured));

      setMetaTitle(data.meta_title ?? "");
      setMetaDesc(data.meta_description ?? "");
      setMetaKeywords(data.meta_keywords ?? "");

      setNotes(data.notes ?? "");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setSuccess(null);

    try {
      // attributes json validate (ถ้ากรอกมา)
      let attributes: JsonValue | null = null;
      const attrs = attrsJson.trim();
      if (attrs) {
        const parsed = safeJsonParse(attrs);
        if (!parsed || typeof parsed !== "object") {
          throw new Error("Attributes ต้องเป็น JSON ที่ถูกต้อง");
        }
        attributes = parsed;
      }

      const tagsArr = tagsCsv.trim() ? csvToArray(tagsCsv) : null;
      const galleryArr = galleryCsv.trim() ? csvToArray(galleryCsv) : null;

      const payload = {
        sku,
        barcode: barcode.trim() ? barcode : null,
        name,
        // slug ในตัวอย่าง Laravel readonly — แต่ API ของคุณมี auto-unique อยู่แล้ว
        slug, // ถ้าจะไม่ให้ส่ง ก็ลบออกได้
        short_description: shortDesc.trim() ? shortDesc : null,
        description: desc.trim() ? desc : null,
        category_name: category.trim() ? category : null,
        brand_name: brand.trim() ? brand : null,
        tags: tagsArr,
        price: price.trim() ? price : 0,
        compare_at_price: compareAt.trim() ? compareAt : null,
        cost: cost.trim() ? cost : null,
        tax_rate: taxRate.trim() ? taxRate : null,
        discount_type: discountType,
        discount_value: discountValue.trim() ? discountValue : null,
        stock_qty: Number(stockQty || 0),
        reserved_qty: Number(reservedQty || 0),
        reorder_point: reorderPoint.trim() ? Number(reorderPoint) : null,
        stock_status: stockStatus,
        weight_kg: weightKg.trim() ? weightKg : null,
        length_cm: lengthCm.trim() ? lengthCm : null,
        width_cm: widthCm.trim() ? widthCm : null,
        height_cm: heightCm.trim() ? heightCm : null,
        shipping_class: shippingClass.trim() ? shippingClass : null,
        cover_image_url: coverUrl.trim() ? coverUrl : null,
        gallery_images: galleryArr,
        status,
        is_featured: isFeatured ? 1 : 0,
        // datetime-local จะได้ "YYYY-MM-DDTHH:mm" -> ส่งไปได้
        // ฝั่ง API ของคุณจะ toMysqlDateTime() แล้ว
        published_at: publishedAt ? new Date(publishedAt).toISOString() : null,
        meta_title: metaTitle.trim() ? metaTitle : null,
        meta_description: metaDesc.trim() ? metaDesc : null,
        meta_keywords: metaKeywords.trim() ? metaKeywords : null,
        notes: notes.trim() ? notes : null,
        attributes,
      };

      const res = await fetch(`/api/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
  const t = await res.text().catch(() => "");
  throw new Error(t || `HTTP ${res.status}`);
}

// กลับไปหน้า list ทันที
router.push("/product");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Save failed");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 py-10 px-4">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div className="text-center font-bold">
            <h2 className="text-xl text-gray-900">แก้ไขสินค้า</h2>
          </div>

          <Link
            className="font-bold rounded-lg text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3"
            href="/product"
          >
            Back
          </Link>
        </div>

        {/* Alerts */}
        {success ? (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              <p className="font-bold">{success}</p>
            </div>
          </div>
        ) : null}

        {err ? (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-rose-900">
            <p className="font-bold whitespace-pre-wrap break-words">{err}</p>
          </div>
        ) : null}

        {/* Card */}
        <div className="bg-white shadow-sm rounded-xl border border-gray-200 p-6">
          {loading ? (
            <div className="text-sm text-gray-700">กำลังโหลดข้อมูล...</div>
          ) : !product ? (
            <div className="text-sm text-gray-700">ไม่พบสินค้า</div>
          ) : (
            <form onSubmit={submit} className="space-y-6">
              {/* ID (readonly) */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
                <div className="md:col-span-1 font-semibold">ID :</div>
                <div className="md:col-span-4">
                  <input
                    className="w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-sm"
                    value={product.id}
                    readOnly
                  />
                </div>
              </div>

              {/* Basic */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="SKU :" value={sku} onChange={setSku} />
                <Input label="Barcode :" value={barcode} onChange={setBarcode} />
                <Input label="ชื่อสินค้า :" value={name} onChange={setName} />
                <Input
                  label="Slug :"
                  value={slug}
                  onChange={setSlug}
                  readOnly
                  hint="* ปกติระบบสร้างจากชื่อสินค้า (แนะนำให้อ่านอย่างเดียว)"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Textarea label="คำอธิบายสั้น :" value={shortDesc} onChange={setShortDesc} rows={2} />
                <Textarea label="รายละเอียด :" value={desc} onChange={setDesc} rows={5} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="หมวดหมู่ :" value={category} onChange={setCategory} />
                <Input label="แบรนด์ :" value={brand} onChange={setBrand} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Tags (คั่นด้วย ,) :" value={tagsCsv} onChange={setTagsCsv} />
                <Input
                  label="Gallery Images (คั่นด้วย ,) :"
                  value={galleryCsv}
                  onChange={setGalleryCsv}
                  hint="* ใส่หลาย URL คั่นด้วยเครื่องหมายจุลภาค"
                />
              </div>

              {/* Price/Tax/Discount */}
              <div className="border-t pt-4">
                <h3 className="font-bold text-gray-800">ราคา / ภาษี / ส่วนลด</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="ราคาขาย :" value={price} onChange={setPrice} type="number" step="0.01" />
                <Input label="ราคาก่อนลด :" value={compareAt} onChange={setCompareAt} type="number" step="0.01" />
                <Input label="ต้นทุน :" value={cost} onChange={setCost} type="number" step="0.01" />
                <Input label="อัตราภาษี (%) :" value={taxRate} onChange={setTaxRate} type="number" step="0.01" />

                <div>
                  <div className="font-semibold text-gray-800">ประเภทส่วนลด :</div>
                  <select
                    className="mt-1 w-full rounded-lg border bg-blue-50 border-amber-100 px-3 py-2 text-sm"
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                  >
                    <option value="none">ไม่ลด</option>
                    <option value="percent">เปอร์เซ็นต์ (%)</option>
                    <option value="fixed">ลดเป็นจำนวนเงิน</option>
                  </select>
                </div>

                <Input
                  label="มูลค่าส่วนลด :"
                  value={discountValue}
                  onChange={setDiscountValue}
                  type="number"
                  step="0.01"
                  hint="* ถ้าเป็น percent ให้ใส่ 10 = ลด 10%"
                />
              </div>

              {/* Stock */}
              <div className="border-t pt-4">
                <h3 className="font-bold text-gray-800">สต๊อก / คลัง</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="จำนวนในสต๊อก :" value={stockQty} onChange={setStockQty} type="number" />
                <Input label="จองแล้ว :" value={reservedQty} onChange={setReservedQty} type="number" />
                <Input label="จุดเตือนสั่งซื้อ (reorder) :" value={reorderPoint} onChange={setReorderPoint} type="number" />
                <div>
                  <div className="font-semibold text-gray-800">สถานะสต๊อก :</div>
                  <select
                    className="mt-1 w-full rounded-lg border bg-blue-50 border-amber-100 px-3 py-2 text-sm"
                    value={stockStatus}
                    onChange={(e) => setStockStatus(e.target.value as StockStatus)}
                  >
                    <option value="in_stock">มีสินค้า</option>
                    <option value="out_of_stock">สินค้าหมด</option>
                    <option value="preorder">พรีออเดอร์</option>
                  </select>
                </div>
              </div>

              {/* Shipping/Dimensions */}
              <div className="border-t pt-4">
                <h3 className="font-bold text-gray-800">ขนส่ง / มิติ</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input label="น้ำหนัก (kg) :" value={weightKg} onChange={setWeightKg} type="number" step="0.001" />
                <Input label="ยาว (cm) :" value={lengthCm} onChange={setLengthCm} type="number" step="0.01" />
                <Input label="กว้าง (cm) :" value={widthCm} onChange={setWidthCm} type="number" step="0.01" />
                <Input label="สูง (cm) :" value={heightCm} onChange={setHeightCm} type="number" step="0.01" />
                <div className="md:col-span-2">
                  <Input label="Shipping Class :" value={shippingClass} onChange={setShippingClass} />
                </div>
              </div>

              {/* Media */}
              <div className="border-t pt-4">
                <h3 className="font-bold text-gray-800">รูป / สื่อ</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Input label="Cover Image URL :" value={coverUrl} onChange={setCoverUrl} />
                  {coverUrl.trim() ? (
                    <div className="mt-2">
                      <a
                        href={coverUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 underline text-sm"
                      >
                        ดูรูป
                      </a>
                    </div>
                  ) : null}
                </div>
                <Input label="Gallery Images (คั่นด้วย ,) :" value={galleryCsv} onChange={setGalleryCsv} />
              </div>

              {/* Sale status */}
              <div className="border-t pt-4">
                <h3 className="font-bold text-gray-800">สถานะการขาย</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="font-semibold text-gray-800">สถานะสินค้า :</div>
                  <select
                    className="mt-1 w-full rounded-lg border bg-blue-50 border-amber-100 px-3 py-2 text-sm"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProductStatus)}
                  >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div>
                  <div className="font-semibold text-gray-800">วันที่เผยแพร่ :</div>
                  <input
                    className="mt-1 w-full rounded-lg border bg-blue-50 border-amber-100 px-3 py-2 text-sm"
                    type="datetime-local"
                    value={publishedAt}
                    onChange={(e) => setPublishedAt(e.target.value)}
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-gray-300"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <span className="font-semibold text-gray-800">ตั้งเป็นสินค้าแนะนำ (Featured)</span>
              </label>

              {/* SEO */}
              <div className="border-t pt-4">
                <h3 className="font-bold text-gray-800">SEO</h3>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <Input label="Meta Title :" value={metaTitle} onChange={setMetaTitle} />
                <Textarea label="Meta Description :" value={metaDesc} onChange={setMetaDesc} rows={2} />
                <Textarea label="Meta Keywords :" value={metaKeywords} onChange={setMetaKeywords} rows={2} />
              </div>

              {/* Others */}
              <div className="border-t pt-4">
                <h3 className="font-bold text-gray-800">อื่น ๆ</h3>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <Textarea label="Notes :" value={notes} onChange={setNotes} rows={2} />
                <Textarea
                  label="Attributes (JSON) :"
                  value={attrsJson}
                  onChange={setAttrsJson}
                  rows={6}
                  mono
                  hint='ตัวอย่าง: {"color":"Black","size":"M"}'
                />
              </div>

              {/* Readonly timestamps */}
              <div className="border-t pt-4">
                <h3 className="font-bold text-gray-800">เวลาในระบบ</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Created At :" value={product.created_at ?? ""} readOnly />
                <Input label="Updated At :" value={product.updated_at ?? ""} readOnly />
              </div>

              {/* Submit */}
              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className={`font-bold rounded-lg text-xs text-white px-5 py-3 transition ${
                    saving ? "bg-blue-300" : "bg-blue-600 hover:bg-blue-700"
                  }`}
                >
                  {saving ? "Saving..." : "Submit"}
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/product")}
                  className="font-bold rounded-lg text-xs bg-gray-200 hover:bg-gray-300 text-gray-800 px-5 py-3"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}