import { useEffect, useMemo, useState } from "react"
import { supabase } from "./lib/supabase"
import "./App.css"
import Admin from "./Admin"

type Product = {
  id: string
  name: string
  price: number
  image_url: string
  description: string
  category: string
  stock: number
}

type CartItem = Product & {
  quantity: number
}

type Country = {
  code: string
  name: string
  flag: string
  currency: string
  symbol: string
  rate: number
  delivery: number
}

type Category = {
  id: string
  name: string
  image_url: string
  sort_order: number
  is_visible: boolean
}

const COUNTRIES: Country[] = [
  { code: "MA", name: "المغرب", flag: "🇲🇦", currency: "MAD", symbol: "د.م", rate: 1, delivery: 25 },
  { code: "SA", name: "السعودية", flag: "🇸🇦", currency: "SAR", symbol: "ر.س", rate: 0.38, delivery: 25 },
  { code: "AE", name: "الإمارات", flag: "🇦🇪", currency: "AED", symbol: "د.إ", rate: 0.37, delivery: 30 },
  { code: "QA", name: "قطر", flag: "🇶🇦", currency: "QAR", symbol: "ر.ق", rate: 0.38, delivery: 30 },
  { code: "KW", name: "الكويت", flag: "🇰🇼", currency: "KWD", symbol: "د.ك", rate: 0.031, delivery: 35 },
  { code: "BH", name: "البحرين", flag: "🇧🇭", currency: "BHD", symbol: "د.ب", rate: 0.039, delivery: 30 },
  { code: "OM", name: "عُمان", flag: "🇴🇲", currency: "OMR", symbol: "ر.ع", rate: 0.039, delivery: 30 },
]

const FALLBACK_HERO = [
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80",
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80",
  "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600&q=80",
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80",
]

export default function App() {
  if (window.location.pathname === "/admin" || window.location.search.includes("admin")) {
    return <Admin />
  }

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("الكل")
  const [showCart, setShowCart] = useState(false)
  const [loading, setLoading] = useState(true)
  const [country, setCountry] = useState<Country>(COUNTRIES[0])
  const [whatsapp, setWhatsapp] = useState("212600000000")
  const [heroIndex, setHeroIndex] = useState(0)
  const [heroImages, setHeroImages] = useState<string[]>(FALLBACK_HERO)

  const [customer, setCustomer] = useState({ name: "", phone: "", city: "", address: "" })
  const [orderSent, setOrderSent] = useState(false)
  const [orderNumber, setOrderNumber] = useState("")

  useEffect(() => {
    loadProducts()
    loadCategories()
    loadHeroImages()
    loadWhatsapp()
    const savedCountry = localStorage.getItem("mazaya_country")
    if (savedCountry) {
      const found = COUNTRIES.find((c) => c.code === savedCountry)
      if (found) setCountry(found)
    }
    const savedCart = localStorage.getItem("mazaya_cart")
    if (savedCart) {
      try { setCart(JSON.parse(savedCart)) } catch { localStorage.removeItem("mazaya_cart") }
    }
  }, [])

  useEffect(() => {
    if (heroImages.length === 0) return
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroImages.length)
    }, 3000)
    return () => clearInterval(timer)
  }, [heroImages.length])

  useEffect(() => { localStorage.setItem("mazaya_cart", JSON.stringify(cart)) }, [cart])
  useEffect(() => { localStorage.setItem("mazaya_country", country.code) }, [country])

  async function loadProducts() {
    setLoading(true)
    const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false })
    if (!error && data) setProducts(data)
    setLoading(false)
  }

  async function loadCategories() {
    const { data, error } = await supabase.from("categories").select("*").eq("is_visible", true).order("sort_order", { ascending: true })
    if (!error && data) setCategories(data)
    if (error) console.log("categories error", error)
  }

  async function loadHeroImages() {
    const { data, error } = await supabase.from("hero_images").select("*").eq("is_visible", true).order("sort_order", { ascending: true })
    if (!error && data && data.length > 0) {
      setHeroImages(data.map((h: any) => h.image_url))
      setHeroIndex(0)
    }
  }

  async function loadWhatsapp() {
    const { data } = await supabase.from("settings").select("whatsapp").eq("id", 1).single()
    if (data?.whatsapp) setWhatsapp(String(data.whatsapp).replace(/[^0-9]/g, ""))
  }

  function changeCountry(code: string) {
    const selected = COUNTRIES.find((c) => c.code === code)
    if (selected) setCountry(selected)
  }

  function getPrice(priceMAD: number) { return priceMAD * country.rate }
  function formatPrice(priceMAD: number) {
    const price = getPrice(priceMAD)
    return `${price.toFixed(2)} ${country.symbol}`
  }

  function addToCart(product: Product) {
    if (product.stock <= 0) return
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id)
      if (existing) {
        return current.map((item) => item.id === product.id ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) } : item)
      }
      return [...current, { ...product, quantity: 1 }]
    })
  }

  function increaseQuantity(id: string) {
    setCart((current) => current.map((item) => item.id !== id ? item : { ...item, quantity: Math.min(item.quantity + 1, item.stock) }))
  }
  function decreaseQuantity(id: string) {
    setCart((current) => current.map((item) => item.id === id ? { ...item, quantity: item.quantity - 1 } : item).filter((item) => item.quantity > 0))
  }
  function removeFromCart(id: string) { setCart((current) => current.filter((item) => item.id !== id)) }

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch = product.name.toLowerCase().includes(search.toLowerCase()) || product.description?.toLowerCase().includes(search.toLowerCase())
      const matchesCategory = category === "الكل" || product.category === category
      return matchesSearch && matchesCategory
    })
  }, [products, search, category])

  const displayCategories = [
    { name: "الكل", image_url: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=300&q=80" },
    ...categories.map(c => ({ name: c.name, image_url: c.image_url || "https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=300&q=80" }))
  ]

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)
  const subtotal = cart.reduce((total, item) => total + getPrice(item.price) * item.quantity, 0)
  const delivery = cart.length > 0 ? country.delivery : 0
  const total = subtotal + delivery

  async function submitOrder() {
    if (!customer.name || !customer.phone || !customer.city || !customer.address) { alert("عمر جميع معلومات الطلب"); return }
    if (cart.length === 0) { alert("السلة فارغة"); return }
    const newOrderNumber = "MZ-" + Date.now().toString().slice(-8)
    const orderItems = cart.map((item) => ({ product_id: item.id, name: item.name, price: getPrice(item.price), quantity: item.quantity }))
    const { error } = await supabase.from("orders").insert({
      order_number: newOrderNumber, customer_name: customer.name, phone: customer.phone, city: customer.city, address: customer.address,
      country: country.name, currency: country.currency, items: orderItems, subtotal, delivery_fee: delivery, total, payment_method: "COD", status: "pending",
    })
    if (error) { console.error(error); alert("وقع مشكل فإرسال الطلب"); return }
    setOrderNumber(newOrderNumber); setOrderSent(true); setCart([]); setShowCart(false)
    setCustomer({ name: "", phone: "", city: "", address: "" })
  }

  if (orderSent) {
    return (
      <div className="order-success">
        <div className="success-card">
          <div className="success-icon">✓</div>
          <h1>تم تأكيد طلبك 🎉</h1>
          <p>شكراً لك على ثقتك في <strong>MAZAYA</strong></p>
          <div className="order-number">رقم الطلب<strong>{orderNumber}</strong></div>
          <p className="success-small">غادي نتواصلو معاك لتأكيد الطلب والتوصيل.</p>
          <button className="primary-button" onClick={() => setOrderSent(false)}>العودة للمتجر</button>
        </div>
      </div>
    )
  }

  return (
    <div className="app" dir="rtl">
      <header className="header">
        <div className="header-inner">
          <div className="logo" onClick={() => window.scrollTo(0, 0)}><span>MAZAYA</span><small>مزايا</small></div>
          <div className="search-box">
            <input type="text" placeholder="شنو كتقلب عليه؟" value={search} onChange={(e) => setSearch(e.target.value)} /><span>⌕</span>
          </div>
          <div className="header-actions">
            <select value={country.code} onChange={(e) => changeCountry(e.target.value)} className="country-select">
              {COUNTRIES.map((item) => (<option key={item.code} value={item.code}>{item.flag} {item.name}</option>))}
            </select>
            <button className="cart-button" onClick={() => setShowCart(true)}>🛒<span>السلة</span>{cartCount > 0 && (<b>{cartCount}</b>)}</button>
          </div>
        </div>
      </header>

      <section className="hero">
        <style>{`
          .hero-visual {
            display: block !important;
            visibility: visible !important;
          }
          @media (max-width: 768px) {
            .hero {
              flex-direction: column !important;
              text-align: center !important;
              padding: 20px 16px !important;
              gap: 16px !important;
              display: flex !important;
            }
            .hero-content {
              width: 100% !important;
              text-align: center !important;
            }
            .hero-content h1 {
              font-size: 28px !important;
              line-height: 1.3 !important;
            }
            .hero-visual {
              max-width: 340px !important;
              width: 100% !important;
              height: 320px !important;
              min-height: 320px !important;
              margin: 0 auto !important;
              display: block !important;
              visibility: visible !important;
              overflow: hidden !important;
            }
            .hero-button {
              width: 100% !important;
            }
          }
        `}</style>
        <div className="hero-content">
          <span className="hero-badge">🚚 توصيل إلى باب منزلك</span>
          <h1>كل ما تحتاجه<br /><strong>في مكان واحد</strong></h1>
          <p>اكتشف منتجات مختارة بعناية وبأفضل الأسعار مع توصيل موثوق.</p>
          <button className="hero-button" onClick={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" })}>تسوق الآن</button>
        </div>
        <div className="hero-visual" style={{ position: "relative", width: "100%", maxWidth: "340px", height: "340px", minHeight: "340px", margin: "0 auto", flexShrink: 0, overflow: "hidden", borderRadius: "24px", boxShadow: "0 20px 40px rgba(0,0,0,0.20)", background: "#f1f1f1", display: "block", visibility: "visible" }}>
          {heroImages.map((img, i) => (
            <img
              key={img + i}
              src={img}
              alt="منتج"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%", height: "100%", objectFit: "cover",
                opacity: heroIndex === i ? 1 : 0,
                transition: "opacity 1s ease-in-out",
                pointerEvents: "none",
                display: "block"
              }}
            />
          ))}
          <div style={{
            position: "absolute", bottom: "24px", left: "8px", zIndex: 3,
            background: "white", color: "#111", padding: "8px 12px", borderRadius: "14px",
            fontWeight: 700, fontSize: "12px", boxShadow: "0 8px 20px rgba(0,0,0,0.15)"
          }}>🚚 توصيل سريع</div>
          <div style={{ position: "absolute", bottom: "8px", left: "50%", transform: "translateX(-50%)", display: "flex", gap: "6px", zIndex: 3 }}>
            {heroImages.map((_, i) => (
              <span
                key={i}
                onClick={() => setHeroIndex(i)}
                style={{
                  width: heroIndex === i ? "22px" : "8px", height: "8px", borderRadius: "999px",
                  background: heroIndex === i ? "white" : "rgba(255,255,255,0.6)", cursor: "pointer", transition: "all 0.5s"
                }}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="features">
        <div className="feature"><div className="feature-icon">🚚</div><div><strong>توصيل سريع</strong><p>حتى باب منزلك</p></div></div>
        <div className="feature"><div className="feature-icon">💵</div><div><strong>الدفع عند الاستلام</strong><p>بكل سهولة وأمان</p></div></div>
        <div className="feature"><div className="feature-icon">🔒</div><div><strong>طلب آمن</strong><p>بياناتك محمية</p></div></div>
        <div className="feature"><div className="feature-icon">↩️</div><div><strong>خدمة موثوقة</strong><p>نخدموك بكل اهتمام</p></div></div>
      </section>

      <section className="categories">
        <div className="section-title"><span>اكتشف</span><h2>التصنيفات</h2></div>
        <div className="category-list" style={{ display: "flex", gap: "16px", overflowX: "auto", paddingBottom: "8px", justifyContent: "flex-start" }}>
          {displayCategories.map((item) => {
            const isActive = category === item.name
            return (
              <button
                key={item.name}
                onClick={() => setCategory(item.name)}
                style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", flexShrink: 0, padding: "4px" }}
              >
                <span style={{
                  width: "84px", height: "84px", borderRadius: "50%", overflow: "hidden", display: "block",
                  border: isActive ? "3px solid #111" : "3px solid #e5e5e5",
                  boxShadow: isActive ? "0 6px 16px rgba(0,0,0,0.18)" : "0 2px 8px rgba(0,0,0,0.06)",
                  transform: isActive ? "scale(1.05)" : "scale(1)",
                  transition: "all 0.2s"
                }}>
                  <img src={item.image_url} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </span>
                <span style={{ fontSize: "14px", fontWeight: isActive ? 800 : 500, color: isActive ? "#111" : "#666" }}>{item.name}</span>
              </button>
            )
          })}
        </div>
      </section>

      <main id="products" className="products-section">
        <div className="products-heading">
          <div><span>MAZAYA STORE</span><h2>منتجات مختارة لك</h2></div>
          <div className="country-price">الأسعار بـ {country.currency}</div>
        </div>
        {loading ? (<div className="loading">جاري تحميل المنتجات...</div>) : filteredProducts.length === 0 ? (
          <div className="empty-products"><div>🔎</div><h3>ما لقيناش منتجات</h3><p>جرب كلمة بحث أخرى أو تصنيف آخر.</p></div>
        ) : (
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-image">
                  {product.stock <= 0 && (<div className="out-stock">نفذت الكمية</div>)}
                  {product.image_url ? (<img src={product.image_url} alt={product.name} />) : (<div className="no-image">صورة المنتج</div>)}
                </div>
                <div className="product-info">
                  <span className="product-category">{product.category}</span>
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  <div className="product-bottom">
                    <div className="price">{formatPrice(product.price)}</div>
                    {product.stock > 0 && product.stock <= 5 && (<small className="stock-warning">باقي {product.stock}</small>)}
                  </div>
                  <button className="add-button" disabled={product.stock <= 0} onClick={() => addToCart(product)}>{product.stock <= 0 ? "غير متوفر" : "أضف إلى السلة"}</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <footer className="footer">
        <div><div className="footer-logo">MAZAYA</div><p>متجرك الإلكتروني للتسوق بسهولة في المغرب ودول الخليج.</p></div>
        <div><h3>الدول المدعومة</h3>{COUNTRIES.map((item) => (<span key={item.code}>{item.flag} {item.name}</span>))}</div>
        <div><h3>الدفع</h3><p>💵 الدفع عند الاستلام</p><p>🔒 طلب آمن</p></div>
      </footer>

      <a
        href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("سلام، بغيت نسول على المنتجات ديال مزايا")}`}
        target="_blank"
        rel="noreferrer"
        aria-label="تواصل معنا على واتساب"
        style={{
          position: "fixed",
          bottom: 20,
          left: 20,
          width: 60,
          height: 60,
          background: "#25D366",
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
          zIndex: 9999,
          textDecoration: "none",
        }}
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
      </a>

      {showCart && (
        <div className="cart-overlay" onClick={() => setShowCart(false)}>
          <aside className="cart-panel" onClick={(e) => e.stopPropagation()}>
            <div className="cart-header"><h2>السلة 🛒</h2><button onClick={() => setShowCart(false)}>×</button></div>
            {cart.length === 0 ? (
              <div className="empty-cart"><div>🛒</div><h3>السلة فارغة</h3><p>زيد شي منتج باش تكمل الطلب.</p></div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={item.id}>
                      <img src={item.image_url} alt={item.name} />
                      <div className="cart-item-info">
                        <h3>{item.name}</h3><strong>{formatPrice(item.price)}</strong>
                        <div className="quantity">
                          <button onClick={() => decreaseQuantity(item.id)}>−</button><span>{item.quantity}</span><button onClick={() => increaseQuantity(item.id)}>+</button>
                        </div>
                        <button className="remove" onClick={() => removeFromCart(item.id)}>حذف</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="cart-summary">
                  <div><span>المجموع</span><strong>{subtotal.toFixed(2)} {country.symbol}</strong></div>
                  <div><span>التوصيل</span><strong>{delivery.toFixed(2)} {country.symbol}</strong></div>
                  <div className="total"><span>الإجمالي</span><strong>{total.toFixed(2)} {country.symbol}</strong></div>
                </div>
                <div className="checkout">
                  <h3>معلومات التوصيل</h3>
                  <input placeholder="الاسم الكامل" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />
                  <input placeholder="رقم الهاتف" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
                  <input placeholder="المدينة" value={customer.city} onChange={(e) => setCustomer({ ...customer, city: e.target.value })} />
                  <textarea placeholder="العنوان بالتفصيل" value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} />
                  <div className="payment-method">💵 الدفع عند الاستلام</div>
                  <button className="order-button" onClick={submitOrder}>تأكيد الطلب — {total.toFixed(2)} {country.symbol}</button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}