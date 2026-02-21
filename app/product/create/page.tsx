// D:\nitatwebservice\projectapi\app\product\create\page.tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type DiscountType = "none" | "percent" | "fixed";
type StockStatus = "in_stock" | "out_of_stock" | "preorder";
type ProductStatus = "draft" | "active" | "archived";

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

function safeJsonParse(s: string): JsonValue | null {
  try {
    return JSON.parse(s) as JsonValue;
  } catch {
    return null;
  }
}

function csvToArray(csv: string): string[] {
  return csv
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <div className="mt-1 text-sm text-rose-600">{msg}</div>;
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  step,
  readOnly,
  placeholder,
  hint,
  error,
}: {
  label: string;
  value: string;
  onChange?: (v: string) => void;
  type?: string;
  step?: string;
  readOnly?: boolean;
  placeholder?: string;
  hint?: string;
  error?: string;
}) {
  return (
    <div>
      <div className="font-semibold text-gray-800">{label}</div>
      <input
        className={`mt-1 w-full rounded border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gray-900/10 ${
          readOnly ? "bg-gray-100 border-gray-200 text-gray-700" : "bg-blue-50 border-amber-100"
        }`}
        value={value}
        readOnly={readOnly}
        type={type}
        step={step}
        placeholder={placeholder}
        onChange={(e) => onChange?.(e.target.value)}
      />
      {hint ? <div className="mt-1 text-xs text-gray-500">{hint}</div> : null}
      <FieldError msg={error} />
    </div>
  );
}

function Textarea({
  label,
  value,
  onChange,
  rows = 3,
  mono,
  placeholder,
  hint,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  mono?: boolean;
  placeholder?: string;
  hint?: string;
  error?: string;
}) {
  return (
    <div>
      <div className="font-semibold text-gray-800">{label}</div>
      <textarea
        className={`mt-1 w-full rounded border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gray-900/10 bg-blue-50 border-amber-100 ${
          mono ? "font-mono" : ""
        }`}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint ? <div className="mt-1 text-xs text-gray-500">{hint}</div> : null}
      <FieldError msg={error} />
    </div>
  );
}

type FormErrors = Partial<Record<string, string>>;

export default function ProductCreatePage() {
  const router = useRouter();

  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // success message (ถ้าท่านอยากให้โชว์ก่อน redirect สามารถใช้ได้ แต่ตอนนี้จะ redirect ทันที)
  const [success, setSuccess] = useState<string | null>(null);

  // field-level errors
  const [errors, setErrors] = useState<FormErrors>({});

  // form state
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [name, setName] = useState("");

  // slug: ใน Blade เป็น readonly/ให้ระบบสร้าง — หน้า create ก็ไม่ต้องกรอก
  // ถ้าท่านอยากให้แก้ได้ ให้เพิ่ม state slug ได้
  const slugReadOnlyValue = useMemo(() => "", []);

  const [shortDesc, setShortDesc] = useState("");
  const [desc, setDesc] = useState("");

  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");

  const [tagsCsv, setTagsCsv] = useState("");
  const [galleryCsv, setGalleryCsv] = useState("");
  const [coverUrl, setCoverUrl] = useState("");

  const [attrsJson, setAttrsJson] = useState("");

  const [price, setPrice] = useState("0");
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

  const [status, setStatus] = useState<ProductStatus>("draft");
  const [publishedAt, setPublishedAt] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);

  const [metaTitle, setMetaTitle] = useState("");
  const [metaDesc, setMetaDesc] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");

  const [notes, setNotes] = useState("");

  const validateClient = (): FormErrors => {
    const e: FormErrors = {};
    if (!sku.trim()) e.sku = "กรุณากรอก SKU";
    if (!name.trim()) e.name = "กรุณากรอกชื่อสินค้า";

    // price
    const p = Number(price);
    if (!Number.isFinite(p) || p < 0) e.price = "ราคาขายไม่ถูกต้อง";

    // stock/reserved
    const sq = Number(stockQty);
    const rq = Number(reservedQty);
    if (!Number.isFinite(sq) || sq < 0) e.stock_qty = "จำนวนสต๊อกไม่ถูกต้อง";
    if (!Number.isFinite(rq) || rq < 0) e.reserved_qty = "จำนวนจองไม่ถูกต้อง";

    // discount value required only if discountType != none
    if (discountType !== "none") {
      const dv = Number(discountValue);
      if (!discountValue.trim() || !Number.isFinite(dv) || dv < 0) {
        e.discount_value = "กรุณากรอกมูลค่าส่วนลดให้ถูกต้อง";
      }
    }

    // attributes json if provided
    const attrs = attrsJson.trim();
    if (attrs) {
      const parsed = safeJsonParse(attrs);
      if (!parsed || typeof parsed !== "object") e.attributes = "Attributes ต้องเป็น JSON ที่ถูกต้อง";
    }

    return e;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    setErr(null);
    setSuccess(null);
    setErrors({});

    try {
      const clientErrors = validateClient();
      if (Object.keys(clientErrors).length) {
        setErrors(clientErrors);
        throw new Error("กรุณาตรวจสอบข้อมูลที่กรอก");
      }

      // attributes json
      let attributes: JsonValue | null = null;
      const attrs = attrsJson.trim();
      if (attrs) attributes = safeJsonParse(attrs);

      const tagsArr = tagsCsv.trim() ? csvToArray(tagsCsv) : null;
      const galleryArr = galleryCsv.trim() ? csvToArray(galleryCsv) : null;

      const payload = {
        sku: sku.trim(),
        barcode: barcode.trim() ? barcode.trim() : null,
        name: name.trim(),
        // slug: ให้ backend สร้าง (ตรงกับ Blade)
        short_description: shortDesc.trim() ? shortDesc.trim() : null,
        description: desc.trim() ? desc.trim() : null,
        category_name: category.trim() ? category.trim() : null,
        brand_name: brand.trim() ? brand.trim() : null,
        tags: tagsArr,
        price: price.trim() ? Number(price) : 0,
        compare_at_price: compareAt.trim() ? compareAt.trim() : null,
        cost: cost.trim() ? cost.trim() : null,
        tax_rate: taxRate.trim() ? taxRate.trim() : null,
        discount_type: discountType,
        discount_value: discountType === "none" ? null : (discountValue.trim() ? discountValue.trim() : null),
        stock_qty: Number(stockQty || 0),
        reserved_qty: Number(reservedQty || 0),
        reorder_point: reorderPoint.trim() ? Number(reorderPoint) : null,
        stock_status: stockStatus,
        weight_kg: weightKg.trim() ? weightKg.trim() : null,
        length_cm: lengthCm.trim() ? lengthCm.trim() : null,
        width_cm: widthCm.trim() ? widthCm.trim() : null,
        height_cm: heightCm.trim() ? heightCm.trim() : null,
        shipping_class: shippingClass.trim() ? shippingClass.trim() : null,
        cover_image_url: coverUrl.trim() ? coverUrl.trim() : null,
        gallery_images: galleryArr,
        status,
        is_featured: isFeatured ? 1 : 0,
        published_at: publishedAt ? new Date(publishedAt).toISOString() : null,
        meta_title: metaTitle.trim() ? metaTitle.trim() : null,
        meta_description: metaDesc.trim() ? metaDesc.trim() : null,
        meta_keywords: metaKeywords.trim() ? metaKeywords.trim() : null,
        notes: notes.trim() ? notes.trim() : null,
        attributes,
      };

      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(t || `HTTP ${res.status}`);
      }

      // ถ้าท่านอยากโชว์ก่อนค่อยกลับ ให้ setSuccess แล้ว setTimeout ได้
      setSuccess("เพิ่มสินค้าสำเร็จ");

      // กลับไปหน้า list ทันที
      router.push("/product");
      router.refresh();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Create failed");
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
            <h2 className="text-xl text-gray-900">เพิ่มสินค้า</h2>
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
          <form onSubmit={submit} className="space-y-6">
            {/* SKU / Barcode / Name / Slug */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="SKU :" value={sku} onChange={setSku} placeholder="เช่น SKU-0001" error={errors.sku} />
              <Input label="Barcode :" value={barcode} onChange={setBarcode} placeholder="เช่น 885xxxx" />

              <Input label="ชื่อสินค้า :" value={name} onChange={setName} placeholder="ชื่อสินค้า" error={errors.name} />

              <Input
                label="Slug :"
                value={slugReadOnlyValue}
                readOnly
                hint="* ระบบจะสร้างจากชื่อสินค้าอัตโนมัติ"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Textarea
                label="คำอธิบายสั้น :"
                value={shortDesc}
                onChange={setShortDesc}
                rows={2}
                placeholder="สรุปสั้น ๆ"
              />
              <Textarea
                label="รายละเอียด :"
                value={desc}
                onChange={setDesc}
                rows={5}
                placeholder="รายละเอียดสินค้าแบบยาว"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="หมวดหมู่ :" value={category} onChange={setCategory} placeholder="เช่น โทรศัพท์มือถือ" />
              <Input label="แบรนด์ :" value={brand} onChange={setBrand} placeholder="เช่น Apple" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Tags (คั่นด้วย ,) :" value={tagsCsv} onChange={setTagsCsv} placeholder="เช่น 5G,ใหม่,โปรโมชัน" />
              <Input
                label="Gallery Images (คั่นด้วย ,) :"
                value={galleryCsv}
                onChange={setGalleryCsv}
                placeholder="url1,url2,url3"
                hint="* ใส่หลาย URL คั่นด้วยเครื่องหมายจุลภาค"
              />
            </div>

            {/* Price/Tax/Discount */}
            <div className="border-t pt-4">
              <h3 className="font-bold text-gray-800">ราคา / ภาษี / ส่วนลด</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="ราคาขาย :"
                value={price}
                onChange={setPrice}
                type="number"
                step="0.01"
                error={errors.price}
              />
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
                error={errors.discount_value}
              />
            </div>

            {/* Stock */}
            <div className="border-t pt-4">
              <h3 className="font-bold text-gray-800">สต๊อก / คลัง</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="จำนวนในสต๊อก :"
                value={stockQty}
                onChange={setStockQty}
                type="number"
                error={errors.stock_qty}
              />
              <Input
                label="จองแล้ว :"
                value={reservedQty}
                onChange={setReservedQty}
                type="number"
                error={errors.reserved_qty}
              />
              <Input
                label="จุดเตือนสั่งซื้อ (reorder) :"
                value={reorderPoint}
                onChange={setReorderPoint}
                type="number"
              />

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
                <Input label="Shipping Class :" value={shippingClass} onChange={setShippingClass} placeholder="เช่น standard / bulky" />
              </div>
            </div>

            {/* Media */}
            <div className="border-t pt-4">
              <h3 className="font-bold text-gray-800">รูป / สื่อ</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Cover Image URL :" value={coverUrl} onChange={setCoverUrl} placeholder="https://...jpg" />
              <Input
                label="Gallery Images (คั่นด้วย ,) :"
                value={galleryCsv}
                onChange={setGalleryCsv}
                placeholder="url1,url2,url3"
              />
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
                error={errors.attributes}
              />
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
        </div>
      </div>
    </div>
  );
}