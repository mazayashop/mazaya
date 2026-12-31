import { useEffect, useState } from "react"
import { supabase } from "./lib/supabase"

type Product = {
  id: string; name: string; sku: string; category: string; stock: number
  description: string; image_url: string; prices: Record<string, number>
  is_new: boolean; is_visible: boolean; price?: number
}
type Order = { id: string; order_number: string; customer_name: string; phone: string; city: string; address: string; country: string; currency: string; total: number; payment_method: string; status: string; created_at: string; items?: any }
type Category = { id: string; name: string; image_url: string; sort_order: number; is_visible: boolean; show_on_home: boolean }
type HeroImage = { id: string; image_url: string; sort_order: number; is_visible: boolean }

const COUNTRIES = [
  { code: "SA", label: "السعودية - SAR", currency: "SAR" },
  { code: "MA", label: "المغرب - MAD", currency: "MAD" },
  { code: "AE", label: "الإمارات - AED", currency: "AED" },
  { code: "KW", label: "الكويت - KWD", currency: "KWD" },
  { code: "QA", label: "قطر - QAR", currency: "QAR" },
  { code: "BH", label: "البحرين - BHD", currency: "BHD" },
  { code: "OM", label: "عمان - OMR", currency: "OMR" },
  { code: "JO", label: "الأردن - JOD", currency: "JOD" },
]

export default function Admin() {
  const [loggedIn, setLoggedIn] = useState(false)
  const [checking, setChecking] = useState(true)
  const [loading, setLoading] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [heroImages, setHeroImages] = useState<HeroImage[]>([])
  const [tab, setTab] = useState<"dashboard" | "products" | "categories" | "hero" | "orders" | "settings">("categories")
  const [settingsTab, setSettingsTab] = useState<"general" | "shipping" | "banner" | "social" | "pixels" | "reviews">("general")
  const [orderFilter, setOrderFilter] = useState("all")

  const [editingId, setEditingId] = useState<string | null>(null)
  const [pName, setPName] = useState(""); const [pSku, setPSku] = useState("")
  const [pCategory, setPCategory] = useState(""); const [pStock, setPStock] = useState("0")
  const [pDesc, setPDesc] = useState(""); const [pImage, setPImage] = useState("")
  const [pPrices, setPPrices] = useState<Record<string, string>>({ SAR: "", MAD: "", AED: "", KWD: "", QAR: "", BHD: "", OMR: "", JOD: "" })
  const [pIsNew, setPIsNew] = useState(true); const [pIsVisible, setPIsVisible] = useState(true)

  const [catSearch, setCatSearch] = useState("")
  const [homeLimit, setHomeLimit] = useState("6")
  const [editingCatId, setEditingCatId] = useState<string | null>(null)
  const [catName, setCatName] = useState("")
  const [catOrder, setCatOrder] = useState("1")
  const [catImage, setCatImage] = useState("")
  const [catShow, setCatShow] = useState(true)

  const [heroUrl, setHeroUrl] = useState("")
  const [heroOrder, setHeroOrder] = useState("1")

  const [settings, setSettings] = useState({
    store_name: "مزايا", slogan: "كل اللي تحتاجه في مكان واحد",
    banner_title: "كل اللي تحتاجه في مكان واحد", banner_subtitle: "عروض مميزة ومنتجات أصلية بأفضل الأسعار", banner_image: "",
    instagram: "mazaya.sa", tiktok: "mazaya.sa", x: "mazaya.sa", snapchat: "mazaya.sa", whatsapp: "",
    meta_pixel: "", tiktok_pixel: "", google_analytics: "",
  })
  const [shipping, setShipping] = useState([
    { country: "السعودية", code: "SA", price: 25, free_over: 200 },
    { country: "المغرب", code: "MA", price: 30, free_over: 520 },
    { country: "الإمارات", code: "AE", price: 20, free_over: 106 },
    { country: "الكويت", code: "KW", price: 2, free_over: 14.5 },
    { country: "قطر", code: "QA", price: 20, free_over: 134 },
    { country: "البحرين", code: "BH", price: 2, free_over: 20.5 },
    { country: "عمان", code: "OM", price: 2, free_over: 20.5 },
    { country: "الأردن", code: "JO", price: 3, free_over: 38.5 },
  ])

  useEffect(() => { checkSession() }, [])
  async function checkSession() {
    const { data } = await supabase.auth.getSession()
    if (data.session) {
      const { data: isAdmin } = await supabase.rpc("is_admin")
      if (isAdmin === true) { setLoggedIn(true); await loadData() }
    }
    setChecking(false)
  }
  async function login(e: React.FormEvent) {
    e.preventDefault(); setLoading(true)
    const fd = new FormData(e.currentTarget as HTMLFormElement)
    const { error } = await supabase.auth.signInWithPassword({ email: String(fd.get("email")), password: String(fd.get("password")) })
    if (error) { alert(error.message); setLoading(false); return }
    const { data: isAdmin } = await supabase.rpc("is_admin")
    if (isAdmin !== true) { await supabase.auth.signOut(); alert("هاد الحساب ماشي Admin."); setLoading(false); return }
    setLoggedIn(true); await loadData(); setLoading(false)
  }
  async function logout() { await supabase.auth.signOut(); setLoggedIn(false) }

  async function loadData() {
    const [p, o, c, s, h] = await Promise.all([
      supabase.from("products").select("*").order("created_at", { ascending: false }),
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("sort_order", { ascending: true }),
      supabase.from("settings").select("*").eq("id", 1).single(),
      supabase.from("hero_images").select("*").order("sort_order", { ascending: true }),
    ])
    if (!p.error) setProducts((p.data || []).map((x: any) => ({ ...x, prices: typeof x.prices === "string" ? JSON.parse(x.prices) : x.prices || { SAR: x.price } })))
    if (!o.error) setOrders(o.data || [])
    if (!c.error) {
      setCategories(c.data || [])
      if ((c.data || []).length > 0 && !pCategory) setPCategory(c.data[0].name)
    }
    if (!h.error) setHeroImages(h.data || [])
    if (s.data) {
      setSettings({
        store_name: s.data.store_name || "مزايا",
        slogan: s.data.slogan || "",
        banner_title: s.data.banner_title || "",
        banner_subtitle: s.data.banner_subtitle || "",
        banner_image: s.data.banner_image || "",
        instagram: s.data.instagram || "",
        tiktok: s.data.tiktok || "",
        x: s.data.x || "",
        snapchat: s.data.snapchat || "",
        whatsapp: s.data.whatsapp || "",
        meta_pixel: s.data.meta_pixel || "",
        tiktok_pixel: s.data.tiktok_pixel || "",
        google_analytics: s.data.google_analytics || "",
      })
      if (s.data.shipping) {
        try {
          const sh = typeof s.data.shipping === "string" ? JSON.parse(s.data.shipping) : s.data.shipping
          if (Array.isArray(sh) && sh.length > 0) setShipping(sh)
        } catch {}
      }
    }
  }

  function resetProductForm() {
    setEditingId(null); setPName(""); setPSku(""); setPCategory(categories[0]?.name || ""); setPStock("0"); setPDesc(""); setPImage("")
    setPPrices({ SAR: "", MAD: "", AED: "", KWD: "", QAR: "", BHD: "", OMR: "", JOD: "" }); setPIsNew(true); setPIsVisible(true)
  }
  function editProduct(p: Product) {
    setEditingId(p.id); setPName(p.name); setPSku(p.sku || ""); setPCategory(p.category); setPStock(String(p.stock)); setPDesc(p.description || ""); setPImage(p.image_url || "")
    const np: Record<string, string> = {}; Object.keys(pPrices).forEach(k => np[k] = p.prices?.[k] ? String(p.prices[k]) : ""); setPPrices(np); setPIsNew(p.is_new); setPIsVisible(p.is_visible)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }
  async function saveProduct(e: React.FormEvent) {
    e.preventDefault()
    if (!pCategory) { alert("ختار التصنيف أولا - ولا زيد تصنيف جديد من قسم التصنيفات"); return }
    const prices: Record<string, number> = {}
    Object.entries(pPrices).forEach(([k, v]) => { if (v !== "") prices[k] = Number(v) })
    const payload = { name: pName, sku: pSku, category: pCategory, stock: Number(pStock), description: pDesc, image_url: pImage, prices, price: prices["SAR"] || 0, currency: "SAR", is_new: pIsNew, is_visible: pIsVisible }
    let error
    if (editingId) { const r = await supabase.from("products").update(payload).eq("id", editingId); error = r.error } else { const r = await supabase.from("products").insert(payload); error = r.error }
    if (error) { alert(error.message); return }
    alert("تم حفظ المنتج ✅"); resetProductForm(); await loadData()
  }
  async function deleteProduct(id: string) { if (!confirm("واش متأكد؟")) return; await supabase.from("products").delete().eq("id", id); await loadData() }
  async function toggleProductVisible(p: Product) { await supabase.from("products").update({ is_visible: !p.is_visible }).eq("id", p.id); await loadData() }

  function resetCatForm() { setEditingCatId(null); setCatName(""); setCatOrder(String(categories.length + 1)); setCatImage(""); setCatShow(true) }
  function editCategory(c: Category) {
    setEditingCatId(c.id); setCatName(c.name); setCatOrder(String(c.sort_order)); setCatImage(c.image_url || ""); setCatShow(c.is_visible)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }
  async function saveCategory(e: React.FormEvent) {
    e.preventDefault()
    const payload = { name: catName, sort_order: Number(catOrder), image_url: catImage, is_visible: catShow, show_on_home: true }
    let error
    if (editingCatId) { const r = await supabase.from("categories").update(payload).eq("id", editingCatId); error = r.error }
    else { const r = await supabase.from("categories").insert(payload); error = r.error }
    if (error) { alert(error.message); return }
    alert(editingCatId ? "تم تعديل التصنيف ✅" : "تمت إضافة التصنيف ✅"); resetCatForm(); await loadData()
  }
  async function deleteCategory(id: string) { if (!confirm("واش متأكد بغيتي تحذف هاد التصنيف؟")) return; await supabase.from("categories").delete().eq("id", id); await loadData() }
  async function toggleCatVisible(c: Category) { await supabase.from("categories").update({ is_visible: !c.is_visible }).eq("id", c.id); await loadData() }
  async function moveCategory(c: Category, dir: -1 | 1) {
    const sorted = [...categories].sort((a, b) => a.sort_order - b.sort_order)
    const idx = sorted.findIndex(x => x.id === c.id)
    const other = sorted[idx + dir]
    if (!other) return
    await supabase.from("categories").update({ sort_order: other.sort_order }).eq("id", c.id)
    await supabase.from("categories").update({ sort_order: c.sort_order }).eq("id", other.id)
    await loadData()
  }
  async function changeCatImage(c: Category) {
    const url = prompt("لصق رابط الصورة الجديدة:", c.image_url || "")
    if (url === null) return
    await supabase.from("categories").update({ image_url: url }).eq("id", c.id); await loadData()
  }

  // ===== التحكم فصور البانر =====
  async function addHeroImage(e: React.FormEvent) {
    e.preventDefault()
    if (!heroUrl) { alert("لصق رابط التصويرة"); return }
    const { error } = await supabase.from("hero_images").insert({ image_url: heroUrl, sort_order: Number(heroOrder), is_visible: true })
    if (error) { alert(error.message); return }
    alert("تمت إضافة صورة البانر ✅")
    setHeroUrl(""); setHeroOrder(String(heroImages.length + 2))
    await loadData()
  }
  async function deleteHeroImage(id: string) {
    if (!confirm("واش متأكد بغيتي تحذف هاد التصويرة من البانر؟")) return
    await supabase.from("hero_images").delete().eq("id", id)
    await loadData()
  }
  async function toggleHeroVisible(h: HeroImage) {
    await supabase.from("hero_images").update({ is_visible: !h.is_visible }).eq("id", h.id)
    await loadData()
  }
  async function moveHero(h: HeroImage, dir: -1 | 1) {
    const sorted = [...heroImages].sort((a, b) => a.sort_order - b.sort_order)
    const idx = sorted.findIndex(x => x.id === h.id)
    const other = sorted[idx + dir]
    if (!other) return
    await supabase.from("hero_images").update({ sort_order: other.sort_order }).eq("id", h.id)
    await supabase.from("hero_images").update({ sort_order: h.sort_order }).eq("id", other.id)
    await loadData()
  }
  async function changeHeroImage(h: HeroImage) {
    const url = prompt("لصق رابط الصورة الجديدة:", h.image_url || "")
    if (url === null) return
    await supabase.from("hero_images").update({ image_url: url }).eq("id", h.id)
    await loadData()
  }

  async function updateOrderStatus(id: string, status: string) {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id)
    if (error) { alert(error.message); return }
    await loadData()
  }
  async function deleteOrder(id: string, orderNumber: string) {
    if (!confirm(`واش متأكد بغيتي تحذف الطلب #${orderNumber}؟\nهادشي ما كيرجعش.`)) return
    const { error } = await supabase.from("orders").delete().eq("id", id)
    if (error) { alert("ما تمسحش: " + error.message); return }
    alert("تم حذف الطلب ✅")
    await loadData()
  }
  async function deleteAllCancelled() {
    if (!confirm("واش متأكد بغيتي تمسح كاع الطلبات الملغية؟")) return
    await supabase.from("orders").delete().eq("status", "cancelled"); await loadData()
  }
  function callCustomer(phone: string) { window.open(`tel:${phone}`, "_blank") }
  function whatsappCustomer(phone: string, orderNumber: string) {
    const msg = encodeURIComponent(`سلام، معاك متجر مزايا، بخصوص الطلب #${orderNumber}`)
    window.open(`https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${msg}`, "_blank")
  }
  function statusLabel(s: string) {
    if (s === "pending") return "قيد الانتظار"
    if (s === "confirmed") return "مؤكد"
    if (s === "shipped") return "تم الشحن"
    if (s === "delivered") return "تم التوصيل"
    if (s === "cancelled") return "ملغى"
    return s
  }
  function statusStyle(s: string): React.CSSProperties {
    if (s === "pending") return { background: "#fef3c7", color: "#92400e", padding: "5px 12px", borderRadius: 999, fontSize: 13, fontWeight: 700 }
    if (s === "confirmed") return { background: "#dbeafe", color: "#1e40af", padding: "5px 12px", borderRadius: 999, fontSize: 13, fontWeight: 700 }
    if (s === "shipped") return { background: "#e0e7ff", color: "#4338ca", padding: "5px 12px", borderRadius: 999, fontSize: 13, fontWeight: 700 }
    if (s === "delivered") return { background: "#dcfce7", color: "#166534", padding: "5px 12px", borderRadius: 999, fontSize: 13, fontWeight: 700 }
    return { background: "#fee2e2", color: "#991b1b", padding: "5px 12px", borderRadius: 999, fontSize: 13, fontWeight: 700 }
  }

  async function saveSettings() {
    const cleanWhatsapp = settings.whatsapp.replace(/[^0-9]/g, "")
    const toSave = { ...settings, whatsapp: cleanWhatsapp }
    const { error } = await supabase.from("settings").upsert({ id: 1, ...toSave, shipping: JSON.stringify(shipping) })
    if (error) alert("ما تحفظش: " + error.message)
    else { setSettings(toSave); alert("تم حفظ الإعدادات ✅ - النمرة: " + cleanWhatsapp) }
  }

  const totalSales = orders.reduce((s, o) => s + Number(o.total || 0), 0)
  const lowStock = products.filter(p => p.stock < 5).length
  const visibleCats = categories.filter(c => c.is_visible).length
  const filteredCats = categories.filter(c => c.name.includes(catSearch)).sort((a, b) => a.sort_order - b.sort_order)
  const filteredOrders = orders.filter(o => orderFilter === "all" ? true : o.status === orderFilter)
  const pendingCount = orders.filter(o => o.status === "pending").length

  if (checking) return <div style={center}>جاري التحقق...</div>
  if (!loggedIn) {
    return (
      <div style={loginPage}>
        <form onSubmit={login} style={loginBox}>
          <h1 style={{ textAlign: "center", margin: 0 }}>MAZAYA</h1>
          <p style={{ textAlign: "center", color: "#666" }}>لوحة الإدارة</p>
          <input name="email" type="email" placeholder="البريد الإلكتروني" required style={input} />
          <input name="password" type="password" placeholder="كلمة المرور" required style={input} />
          <button style={btnBlack} disabled={loading}>{loading ? "جاري الدخول..." : "دخول"}</button>
        </form>
      </div>
    )
  }

  return (
    <div dir="rtl" style={page}>
      <header style={topbar}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 38, height: 38, background: "#111", color: "#fff", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>M</div>
          <div><div style={{ fontWeight: 800, fontSize: 18, lineHeight: 1 }}>MAZAYA</div><small style={{ color: "#888" }}>لوحة التحكم</small></div>
        </div>
        <button onClick={logout} style={logoutBtn}>تسجيل الخروج</button>
      </header>
      <div style={{ display: "flex" }}>
        <aside style={sidebar}>
          <button onClick={() => setTab("dashboard")} style={tab === "dashboard" ? sideActive : side}>📊 نظرة عامة</button>
          <button onClick={() => setTab("products")} style={tab === "products" ? sideActive : side}>🛍️ المنتجات</button>
          <button onClick={() => setTab("categories")} style={tab === "categories" ? sideActive : side}>📁 التصنيفات</button>
          <button onClick={() => setTab("hero")} style={tab === "hero" ? sideActive : side}>🖼️ صور البانر ({heroImages.length})</button>
          <button onClick={() => setTab("orders")} style={tab === "orders" ? sideActive : side}>📦 الطلبات {pendingCount > 0 ? `(${pendingCount})` : ""}</button>
          <button onClick={() => setTab("settings")} style={tab === "settings" ? sideActive : side}>⚙️ الإعدادات</button>
        </aside>
        <main style={content}>
          {tab === "dashboard" && (
            <>
              <h2 style={{ margin: "0 0 16px" }}>نظرة عامة</h2>
              <div style={stats}>
                <div style={stat}><span style={statLabel}>إجمالي المبيعات</span><strong style={statValue}>{totalSales} ر.س</strong></div>
                <div style={stat}><span style={statLabel}>إجمالي الطلبات</span><strong style={statValue}>{orders.length}</strong></div>
                <div style={stat}><span style={statLabel}>المنتجات</span><strong style={statValue}>{products.length}</strong></div>
                <div style={stat}><span style={statLabel}>مخزون منخفض</span><strong style={statValue}>{lowStock}</strong></div>
              </div>
              <section style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ marginTop: 0 }}>آخر الطلبات</h3>
                  <button onClick={() => setTab("orders")} style={btnSmall}>شوف كاع الطلبات →</button>
                </div>
                {orders.slice(0, 5).map(o => (
                  <div key={o.id} style={row}><div><strong>#{o.order_number}</strong><div style={muted}>{o.customer_name} • {o.phone}</div></div><div style={{ textAlign: "left" }}><strong>{o.total} {o.currency}</strong><div style={{ marginTop: 4 }}><span style={statusStyle(o.status)}>{statusLabel(o.status)}</span></div></div></div>
                ))}
                {orders.length === 0 && <p style={muted}>لا توجد طلبات حتى الآن.</p>}
              </section>
            </>
          )}
          {tab === "products" && (
            <>
              <section style={card}>
                <h2 style={{ marginTop: 0 }}>{editingId ? "✏️ تعديل المنتج" : "➕ إضافة منتج"}</h2>
                <form onSubmit={saveProduct} style={form}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                    <div><label style={label}>اسم المنتج</label><input value={pName} onChange={e => setPName(e.target.value)} required style={input} /></div>
                    <div><label style={label}>رمز SKU</label><input value={pSku} onChange={e => setPSku(e.target.value)} style={input} /></div>
                    <div><label style={label}>التصنيف - من التصنيفات اللي زدتيها فالأدمن</label><select value={pCategory} onChange={e => setPCategory(e.target.value)} style={select}>
                      {categories.length === 0 && <option value="">ما كاين حتى تصنيف - زيد واحد أولا</option>}
                      {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select></div>
                    <div><label style={label}>المخزون</label><input type="number" value={pStock} onChange={e => setPStock(e.target.value)} required style={input} /></div>
                  </div>
                  <label style={label}>الوصف</label><textarea value={pDesc} onChange={e => setPDesc(e.target.value)} style={{ ...input, minHeight: 90 }} />
                  <label style={label}>رابط الصورة</label><input value={pImage} onChange={e => setPImage(e.target.value)} style={input} />
                  <h3>الأسعار حسب الدولة</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
                    {COUNTRIES.map(c => (
                      <div key={c.currency}><label style={label}>{c.label}</label><input type="number" value={pPrices[c.currency] || ""} onChange={e => setPPrices({ ...pPrices, [c.currency]: e.target.value })} style={input} /></div>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: 20, marginTop: 12 }}>
                    <label style={{ display: "flex", gap: 8 }}><input type="checkbox" checked={pIsNew} onChange={e => setPIsNew(e.target.checked)} /> وصل حديثاً</label>
                    <label style={{ display: "flex", gap: 8 }}><input type="checkbox" checked={pIsVisible} onChange={e => setPIsVisible(e.target.checked)} /> ظاهر في الموقع</label>
                  </div>
                  <div style={{ display: "flex", gap: 10 }}><button style={btnBlack}>{editingId ? "تحديث المنتج" : "حفظ المنتج"}</button>{editingId && <button type="button" onClick={resetProductForm} style={btnGray}>إلغاء</button>}</div>
                </form>
              </section>
              <section style={card}>
                <h2>🛍️ المنتجات ({products.length})</h2>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead><tr style={{ background: "#f8f9fa" }}><th style={th}>الصورة</th><th style={th}>الاسم</th><th style={th}>السعر</th><th style={th}>المخزون</th><th style={th}>الحالة</th><th style={th}>إجراءات</th></tr></thead>
                  <tbody>
                    {products.map(p => (
                      <tr key={p.id} style={{ borderBottom: "1px solid #eee" }}>
                        <td style={td}>{p.image_url ? <img src={p.image_url} alt="" style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 10 }} /> : "—"}</td>
                        <td style={td}><strong>{p.name}</strong><div style={muted}>{p.sku}</div></td>
                        <td style={td}>{p.prices?.SAR ?? p.price} ر.س</td><td style={td}>{p.stock}</td>
                        <td style={td}>{p.is_visible ? "ظاهر" : "مخفي"}</td>
                        <td style={td}><button onClick={() => editProduct(p)} style={btnSmall}>تعديل</button> <button onClick={() => toggleProductVisible(p)} style={btnSmall}>{p.is_visible ? "إخفاء" : "إظهار"}</button> <button onClick={() => deleteProduct(p.id)} style={btnSmallRed}>حذف</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </>
          )}
          {tab === "categories" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div><h2 style={{ margin: 0 }}>📁 إدارة التصنيفات</h2><p style={muted}>عدّل أسماء التصنيفات وصورها وترتيبها - كيبانو أوتوماتيك فالمتجر دوائر</p></div>
                <button onClick={() => { resetCatForm(); window.scrollTo({ top: 0, behavior: "smooth" }) }} style={btnBlackSmall}>تصنيف جديد</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginTop: 16 }}>
                <div style={stat}><span style={statLabel}>كل التصنيفات</span><strong style={statValue}>{categories.length}</strong></div>
                <div style={stat}><span style={statLabel}>ظاهرة في المتجر</span><strong style={statValue}>{visibleCats}</strong></div>
                <div style={stat}>
                  <span style={statLabel}>عدد التصنيفات في الصفحة الرئيسية</span>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input type="number" value={homeLimit} onChange={e => setHomeLimit(e.target.value)} style={{ ...input, width: 80 }} />
                    <button onClick={saveSettings} style={btnBlackSmall}>حفظ العدد</button>
                  </div>
                </div>
              </div>
              <section style={card}>
                <input placeholder="🔍 ابحث عن تصنيف..." value={catSearch} onChange={e => setCatSearch(e.target.value)} style={input} />
              </section>
              <section style={card}>
                <h3 style={{ marginTop: 0 }}>{editingCatId ? "✏️ تعديل تصنيف" : "إضافة تصنيف"}</h3>
                <form onSubmit={saveCategory} style={form}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
                    <div><label style={label}>اسم التصنيف</label><input value={catName} onChange={e => setCatName(e.target.value)} required placeholder="مثال: العناية والجمال" style={input} /></div>
                    <div><label style={label}>ترتيب الظهور</label><input type="number" value={catOrder} onChange={e => setCatOrder(e.target.value)} style={input} /></div>
                    <div><label style={label}>رابط صورة التصنيف</label><input value={catImage} onChange={e => setCatImage(e.target.value)} placeholder="رابط صورة التصنيف" style={input} /></div>
                  </div>
                  {catImage && <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 12 }}><img src={catImage} alt="" style={{ width: 84, height: 84, borderRadius: "50%", objectFit: "cover", border: "3px solid #111" }} /><span style={muted}>هادي هي الدائرة اللي غادي تبان فالمتجر 👆</span></div>}
                  <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 12, cursor: "pointer" }}>
                    <input type="checkbox" checked={catShow} onChange={e => setCatShow(e.target.checked)} /> إظهار في واجهة المتجر
                  </label>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button style={btnBlack}>{editingCatId ? "تحديث التصنيف" : "إضافة التصنيف"}</button>
                    {editingCatId && <button type="button" onClick={resetCatForm} style={btnGray}>إلغاء</button>}
                  </div>
                </form>
              </section>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginTop: 16 }}>
                {filteredCats.map(c => {
                  const count = products.filter(p => p.category === c.name).length
                  return (
                    <div key={c.id} style={catCard}>
                      <div style={{ position: "relative" }}>
                        {c.image_url ? <img src={c.image_url} alt={c.name} style={{ width: "100%", height: 200, objectFit: "cover", borderRadius: 12 }} /> : <div style={{ height: 200, background: "#f1f1f1", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", color: "#999" }}>بلا صورة</div>}
                        <button onClick={() => changeCatImage(c)} style={changeImgBtn}>🖼️ تغيير الصورة</button>
                      </div>
                      <h3 style={{ margin: "12px 0 2px", textAlign: "center" }}>{c.name}</h3>
                      <p style={{ textAlign: "center", color: "#777", fontSize: 13, margin: "0 0 12px" }}>الترتيب: {c.sort_order} • ظاهر في المتجر: {c.is_visible ? "نعم" : "لا"} • {count} منتج</p>
                      <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap", borderTop: "1px solid #eee", paddingTop: 10 }}>
                        <button onClick={() => editCategory(c)} style={btnSmall}>تعديل الاسم والصورة</button>
                        <button onClick={() => toggleCatVisible(c)} style={btnSmall}>{c.is_visible ? "إخفاء" : "إظهار"}</button>
                        <button onClick={() => moveCategory(c, -1)} style={btnSmall}>↑</button>
                        <button onClick={() => moveCategory(c, 1)} style={btnSmall}>↓</button>
                        <button onClick={() => deleteCategory(c.id)} style={btnSmallRed}>حذف</button>
                      </div>
                    </div>
                  )
                })}
              </div>
              {filteredCats.length === 0 && <p style={{ textAlign: "center", color: "#777", marginTop: 20 }}>ما كاين حتى تصنيف.</p>}
            </>
          )}
          {tab === "hero" && (
            <>
              <div><h2 style={{ margin: 0 }}>🖼️ صور البانر - الواجهة</h2><p style={muted}>هاد التصاور هما اللي كيتبدلو كل 3 ثواني فالواجهة. زيد، مسح، خفي، وبدل الترتيب.</p></div>
              <section style={card}>
                <h3 style={{ marginTop: 0 }}>➕ إضافة صورة جديدة للبانر</h3>
                <form onSubmit={addHeroImage} style={form}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 120px", gap: 14 }}>
                    <div><label style={label}>رابط الصورة</label><input value={heroUrl} onChange={e => setHeroUrl(e.target.value)} required placeholder="لصق رابط الصورة هنا..." style={input} /></div>
                    <div><label style={label}>الترتيب</label><input type="number" value={heroOrder} onChange={e => setHeroOrder(e.target.value)} style={input} /></div>
                  </div>
                  {heroUrl && <img src={heroUrl} alt="" style={{ width: "100%", maxWidth: 300, height: 200, objectFit: "cover", borderRadius: 14, marginTop: 12 }} />}
                  <button style={btnBlack}>إضافة للبانر</button>
                </form>
              </section>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginTop: 16 }}>
                {heroImages.sort((a, b) => a.sort_order - b.sort_order).map((h, idx) => (
                  <div key={h.id} style={catCard}>
                    <div style={{ position: "relative" }}>
                      <img src={h.image_url} alt="" style={{ width: "100%", height: 200, objectFit: "cover", borderRadius: 12, opacity: h.is_visible ? 1 : 0.4 }} />
                      <span style={{ position: "absolute", top: 10, right: 10, background: "#111", color: "white", padding: "4px 10px", borderRadius: 999, fontSize: 12, fontWeight: 700 }}>#{idx + 1} - الترتيب {h.sort_order}</span>
                    </div>
                    <p style={{ textAlign: "center", color: "#777", fontSize: 13, margin: "10px 0" }}>{h.is_visible ? "✅ ظاهرة فالمتجر" : "🚫 مخفية"}</p>
                    <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap", borderTop: "1px solid #eee", paddingTop: 10 }}>
                      <button onClick={() => changeHeroImage(h)} style={btnSmall}>🖼️ تبديل الصورة</button>
                      <button onClick={() => toggleHeroVisible(h)} style={btnSmall}>{h.is_visible ? "إخفاء" : "إظهار"}</button>
                      <button onClick={() => moveHero(h, -1)} style={btnSmall}>↑</button>
                      <button onClick={() => moveHero(h, 1)} style={btnSmall}>↓</button>
                      <button onClick={() => deleteHeroImage(h.id)} style={btnSmallRed}>حذف</button>
                    </div>
                  </div>
                ))}
              </div>
              {heroImages.length === 0 && <p style={{ textAlign: "center", color: "#777", marginTop: 20 }}>ما كاين حتى صورة فالبانر - زيد وحدة.</p>}
            </>
          )}
          {tab === "orders" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <div><h2 style={{ margin: 0 }}>📦 الطلبات ({orders.length})</h2><p style={muted}>قيد الانتظار: {pendingCount} طلب</p></div>
                <button onClick={deleteAllCancelled} style={btnSmallRed}>حذف كاع الملغية</button>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
                <button onClick={() => setOrderFilter("all")} style={orderFilter === "all" ? pillActive : pill}>الكل ({orders.length})</button>
                <button onClick={() => setOrderFilter("pending")} style={orderFilter === "pending" ? pillActive : pill}>قيد الانتظار ({orders.filter(o => o.status === "pending").length})</button>
                <button onClick={() => setOrderFilter("confirmed")} style={orderFilter === "confirmed" ? pillActive : pill}>مؤكد</button>
                <button onClick={() => setOrderFilter("shipped")} style={orderFilter === "shipped" ? pillActive : pill}>تم الشحن</button>
                <button onClick={() => setOrderFilter("delivered")} style={orderFilter === "delivered" ? pillActive : pill}>تم التوصيل</button>
                <button onClick={() => setOrderFilter("cancelled")} style={orderFilter === "cancelled" ? pillActive : pill}>ملغى</button>
              </div>
              {filteredOrders.map(o => (
                <section key={o.id} style={card}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                    <div style={{ flex: 1, minWidth: 260 }}>
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <strong style={{ fontSize: 17 }}>#{o.order_number}</strong>
                        <span style={statusStyle(o.status)}>{statusLabel(o.status)}</span>
                      </div>
                      <p style={{ margin: "10px 0 4px" }}><strong>الزبون:</strong> {o.customer_name}</p>
                      <p style={{ margin: "4px 0" }}><strong>📞 التليفون:</strong> <span dir="ltr">{o.phone}</span></p>
                      <p style={{ margin: "4px 0" }}><strong>📍 العنوان:</strong> {o.city} — {o.address} ({o.country})</p>
                      <p style={{ margin: "4px 0" }}><strong>💳 الدفع:</strong> {o.payment_method === "cod" ? "الدفع عند الاستلام" : o.payment_method}</p>
                      <p style={{ margin: "4px 0", color: "#777", fontSize: 13 }}>{new Date(o.created_at).toLocaleString("ar-MA")}</p>
                      {o.items && <p style={{ margin: "8px 0", background: "#f8f9fa", padding: 10, borderRadius: 8 }}><strong>المنتجات:</strong> {typeof o.items === "string" ? o.items : JSON.stringify(o.items)}</p>}
                    </div>
                    <div style={{ minWidth: 200, textAlign: "left" }}>
                      <div style={{ fontSize: 22, fontWeight: 800 }}>{o.total} {o.currency}</div>
                      <label style={label}>تغيير الحالة</label>
                      <select value={o.status} onChange={e => updateOrderStatus(o.id, e.target.value)} style={select}>
                        <option value="pending">قيد الانتظار</option>
                        <option value="confirmed">مؤكد</option>
                        <option value="shipped">تم الشحن</option>
                        <option value="delivered">تم التوصيل</option>
                        <option value="cancelled">ملغى</option>
                      </select>
                      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                        <button onClick={() => callCustomer(o.phone)} style={btnSmall}>📞 اتصل</button>
                        <button onClick={() => whatsappCustomer(o.phone, o.order_number)} style={btnSmall}>💬 واتساب</button>
                        <button onClick={() => deleteOrder(o.id, o.order_number)} style={btnSmallRed}>🗑️ حذف الطلب</button>
                      </div>
                    </div>
                  </div>
                </section>
              ))}
              {filteredOrders.length === 0 && <p style={{ textAlign: "center", color: "#777", marginTop: 20 }}>ما كاين حتى طلب في هاد الفئة.</p>}
            </>
          )}
          {tab === "settings" && (
            <section style={card}>
              <h2 style={{ marginTop: 0 }}>⚙️ الإعدادات</h2>
              <div style={settingsTabs}>
                <button onClick={() => setSettingsTab("general")} style={settingsTab === "general" ? pillActive : pill}>عام</button>
                <button onClick={() => setSettingsTab("shipping")} style={settingsTab === "shipping" ? pillActive : pill}>التوصيل</button>
                <button onClick={() => setSettingsTab("banner")} style={settingsTab === "banner" ? pillActive : pill}>البانر</button>
                <button onClick={() => setSettingsTab("social")} style={settingsTab === "social" ? pillActive : pill}>التواصل</button>
                <button onClick={() => setSettingsTab("pixels")} style={settingsTab === "pixels" ? pillActive : pill}>التتبع</button>
                <button onClick={() => setSettingsTab("reviews")} style={settingsTab === "reviews" ? pillActive : pill}>التقييمات</button>
              </div>
              {settingsTab === "general" && (
                <div style={form}>
                  <label style={label}>اسم المتجر</label><input value={settings.store_name} onChange={e => setSettings({ ...settings, store_name: e.target.value })} style={input} />
                  <label style={label}>الشعار</label><input value={settings.slogan} onChange={e => setSettings({ ...settings, slogan: e.target.value })} style={input} />
                </div>
              )}
              {settingsTab === "shipping" && (
                <div>{shipping.map((s, i) => (
                  <div key={s.code} style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 10 }}>
                    <span style={{ width: 90, fontWeight: 600 }}>{s.country}</span>
                    <input type="number" value={s.price} onChange={e => { const n = [...shipping]; n[i].price = Number(e.target.value); setShipping(n) }} style={input} />
                    <input type="number" value={s.free_over} onChange={e => { const n = [...shipping]; n[i].free_over = Number(e.target.value); setShipping(n) }} style={input} />
                  </div>
                ))}</div>
              )}
              {settingsTab === "banner" && (
                <div style={form}>
                  <label style={label}>عنوان البانر</label><input value={settings.banner_title} onChange={e => setSettings({ ...settings, banner_title: e.target.value })} style={input} />
                  <label style={label}>وصف البانر</label><input value={settings.banner_subtitle} onChange={e => setSettings({ ...settings, banner_subtitle: e.target.value })} style={input} />
                  <label style={label}>صورة البانر</label><input value={settings.banner_image} onChange={e => setSettings({ ...settings, banner_image: e.target.value })} style={input} />
                </div>
              )}
              {settingsTab === "social" && (
                <div style={form}>
                  <label style={label}>Instagram</label><input value={settings.instagram} onChange={e => setSettings({ ...settings, instagram: e.target.value })} style={input} />
                  <label style={label}>TikTok</label><input value={settings.tiktok} onChange={e => setSettings({ ...settings, tiktok: e.target.value })} style={input} />
                  <label style={label}>X</label><input value={settings.x} onChange={e => setSettings({ ...settings, x: e.target.value })} style={input} />
                  <label style={label}>Snapchat</label><input value={settings.snapchat} onChange={e => setSettings({ ...settings, snapchat: e.target.value })} style={input} />
                  <label style={label}>WhatsApp - كتب النمرة هكا: 212600000000</label><input value={settings.whatsapp} onChange={e => setSettings({ ...settings, whatsapp: e.target.value })} placeholder="212600000000" style={input} />
                </div>
              )}
              {settingsTab === "pixels" && (
                <div style={form}>
                  <label style={label}>Meta Pixel ID</label><input value={settings.meta_pixel} onChange={e => setSettings({ ...settings, meta_pixel: e.target.value })} style={input} />
                  <label style={label}>TikTok Pixel ID</label><input value={settings.tiktok_pixel} onChange={e => setSettings({ ...settings, tiktok_pixel: e.target.value })} style={input} />
                  <label style={label}>Google Analytics ID</label><input value={settings.google_analytics} onChange={e => setSettings({ ...settings, google_analytics: e.target.value })} style={input} />
                </div>
              )}
              {settingsTab === "reviews" && <p style={muted}>لا توجد تقييمات حقيقية حتى الآن.</p>}
              <button onClick={saveSettings} style={btnBlack}>حفظ الإعدادات</button>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}

const page: React.CSSProperties = { minHeight: "100vh", background: "#f8f9fa", fontFamily: "Arial, sans-serif", color: "#111" }
const center: React.CSSProperties = { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }
const loginPage: React.CSSProperties = { minHeight: "100vh", background: "#111", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }
const loginBox: React.CSSProperties = { width: "100%", maxWidth: 420, background: "white", padding: 32, borderRadius: 16 }
const topbar: React.CSSProperties = { background: "white", padding: "14px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #eee", position: "sticky", top: 0, zIndex: 10 }
const logoutBtn: React.CSSProperties = { padding: "9px 16px", border: "1px solid #ddd", borderRadius: 8, background: "white", cursor: "pointer" }
const sidebar: React.CSSProperties = { width: 230, background: "white", minHeight: "calc(100vh - 68px)", padding: 16, display: "flex", flexDirection: "column", gap: 6, borderLeft: "1px solid #eee" }
const side: React.CSSProperties = { padding: "12px 14px", border: "none", borderRadius: 10, background: "transparent", cursor: "pointer", textAlign: "right", fontSize: 15 }
const sideActive: React.CSSProperties = { ...side, background: "#111", color: "white", fontWeight: 700 }
const content: React.CSSProperties = { flex: 1, padding: 24, maxWidth: 1100, margin: "0 auto", width: "100%" }
const stats: React.CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 14 }
const stat: React.CSSProperties = { background: "white", padding: 20, borderRadius: 14, border: "1px solid #eee", display: "flex", flexDirection: "column", gap: 8 }
const statLabel: React.CSSProperties = { color: "#777", fontSize: 14 }
const statValue: React.CSSProperties = { fontSize: 26 }
const card: React.CSSProperties = { background: "white", padding: 24, borderRadius: 14, border: "1px solid #eee", marginTop: 18 }
const row: React.CSSProperties = { padding: "14px 0", borderBottom: "1px solid #f1f1f1", display: "flex", justifyContent: "space-between" }
const form: React.CSSProperties = { display: "grid", gap: 6 }
const label: React.CSSProperties = { fontSize: 14, fontWeight: 600, marginTop: 10, display: "block" }
const input: React.CSSProperties = { width: "100%", padding: 13, border: "1px solid #e5e7eb", borderRadius: 10, boxSizing: "border-box", background: "#fafafa", fontSize: 15, outline: "none" }
const select: React.CSSProperties = { width: "100%", padding: 13, border: "1px solid #e5e7eb", borderRadius: 10, background: "#fafafa", boxSizing: "border-box" }
const btnBlack: React.CSSProperties = { width: "100%", padding: 14, marginTop: 16, border: "none", borderRadius: 10, background: "#111", color: "white", cursor: "pointer", fontSize: 15, fontWeight: 700 }
const btnBlackSmall: React.CSSProperties = { padding: "10px 18px", border: "none", borderRadius: 8, background: "#111", color: "white", cursor: "pointer", fontWeight: 700, whiteSpace: "nowrap" }
const btnGray: React.CSSProperties = { width: "100%", padding: 14, marginTop: 16, border: "1px solid #ddd", borderRadius: 10, background: "white", cursor: "pointer" }
const btnSmall: React.CSSProperties = { padding: "6px 10px", border: "1px solid #ddd", borderRadius: 7, background: "white", cursor: "pointer", fontSize: 13 }
const btnSmallRed: React.CSSProperties = { padding: "6px 10px", border: "none", borderRadius: 7, background: "#fee2e2", color: "#dc2626", cursor: "pointer", fontSize: 13 }
const settingsTabs: React.CSSProperties = { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18, paddingBottom: 14, borderBottom: "1px solid #eee" }
const pill: React.CSSProperties = { padding: "9px 16px", border: "none", borderRadius: 999, background: "#f1f1f1", cursor: "pointer" }
const pillActive: React.CSSProperties = { ...pill, background: "#111", color: "white", fontWeight: 700 }
const th: React.CSSProperties = { padding: 12, fontSize: 14, fontWeight: 700 }
const td: React.CSSProperties = { padding: 12, verticalAlign: "middle" }
const muted: React.CSSProperties = { color: "#777" }
const catCard: React.CSSProperties = { background: "white", border: "1px solid #eee", borderRadius: 14, padding: 12 }
const changeImgBtn: React.CSSProperties = { position: "absolute", bottom: 10, right: 10, padding: "6px 10px", border: "none", borderRadius: 8, background: "white", cursor: "pointer", fontSize: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.15)" }