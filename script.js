/* ========== CONFIG ========== */
const WHATS_NUMBER = "8112345678";      // 10 dígitos
const FREE_SHIP    = 700;               // umbral de Envío Gratis MXN
const CART_KEY     = "neoStoreCart.v2"; // nueva versión

/* ========== STATE/PERSISTENCIA ========== */
let cart = loadCart();
function loadCart(){ try{ const raw=localStorage.getItem(CART_KEY); return raw?JSON.parse(raw):{items:[]}; }catch{ return {items:[]}; } }
function saveCart(){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }

/* ========== HELPERS ========== */
const $  = (s,ctx=document)=>ctx.querySelector(s);
const $$ = (s,ctx=document)=>Array.from(ctx.querySelectorAll(s));
const money = n => n.toLocaleString("es-MX",{style:"currency",currency:"MXN",maximumFractionDigits:0});

/* ========== RENDER ==========
  Estructura de item:
  { sku, name, price, img, qty, meta?: 'Color Negro • 20,000 mAh' }
*/
function renderCart(){
  const cont = $("#cartItems");
  const empty = cart.items.length === 0;

  // contador global
  const count = cart.items.reduce((s,i)=>s+i.qty,0);
  $("#cartCount")?.replaceChildren(document.createTextNode(count));

  if(empty){
    cont.innerHTML = `<div class="muted" style="padding:18px">Tu carrito está vacío.</div>`;
  } else {
    cont.innerHTML = cart.items.map(i => cartItemTpl(i)).join("");
  }

  // bind de ítems
  $$(".cr-del", cont).forEach(b=>b.addEventListener("click", onRemove));
  $$(".cr-qty > button.sel", cont).forEach(b=>b.addEventListener("click", toggleQty));
  $$(".cr-qty .dd button", cont).forEach(b=>b.addEventListener("click", chooseQty));

  // totales
  const subtotal = cart.items.reduce((s,i)=>s + i.price*i.qty, 0);
  $("#sumSubtotal").textContent = money(subtotal);
  $("#sumTotal").textContent    = money(subtotal);

  // envío gratis: progreso
  const left = Math.max(0, FREE_SHIP - subtotal);
  const pct  = Math.min(100, Math.round((subtotal / FREE_SHIP)*100));
  $("#shipFill").style.width = `${pct}%`;
  $("#shipMsg").textContent = left>0 ? `Te faltan ${money(left)} para Envío Gratis` : "¡Felicidades, lograste Envío Gratis!";

  // acciones
  $("#btnCheckout").onclick = () => {
    if(cart.items.length===0) return;
    const lines = [
      "Hola, quiero finalizar mi compra:",
      ...cart.items.map(i => `• ${i.name} x${i.qty} — ${money(i.price*i.qty)}`),
      left<=0 ? "Envío Gratis aplicado" : "",
      `Total: ${money(subtotal)}`
    ].filter(Boolean);
    openWhats(lines.join("\n"));
  };

  $("#btnViewCart").onclick = () => {
    // Si luego tienes una página /cart, apunta el href y quita esto
    closeCart();
    alert("Vista de carrito pendiente. Puedes enlazar a /cart.");
  };
}

function cartItemTpl(i){
  const meta = i.meta ? `<div class="cr-opts">${i.meta}</div>` : "";
  // cantidades 1..10
  const qtyOpts = Array.from({length:10},(_,k)=>k+1).map(n=>`
    <button data-sku="${i.sku}" data-qty="${n}">${n}</button>
  `).join("");
  return `
    <div class="cr-item" data-sku="${i.sku}">
      <div class="cr-thumb">${i.img?`<img src="${i.img}" alt="">`:``}</div>
      <div class="cr-main">
        <div class="cr-name">${i.name}</div>
        ${meta}
        <div class="cr-ctrls">
          <div class="cr-qty">
            <button class="sel">Cant: ${i.qty} ▾</button>
            <div class="dd">
              ${qtyOpts}
            </div>
          </div>
        </div>
      </div>
      <div class="cr-right">
        <div class="cr-price">${money(i.price*i.qty)}</div>
        <button class="cr-del" title="Eliminar">🗑</button>
      </div>
    </div>
  `;
}

/* ========== MUTACIONES ========== */
function addToCart(item){
  // item: {sku,name,price,img,qty,meta?}
  const f = cart.items.find(x=>x.sku===item.sku);
  if(f) f.qty += item.qty; else cart.items.push(item);
  saveCart(); renderCart(); openCart(); pulseCount();
}
function setQty(sku, qty){
  const it = cart.items.find(x=>x.sku===sku); if(!it) return;
  it.qty = Math.max(1, Math.min(99, qty));
  saveCart(); renderCart();
}
function removeItem(sku){
  cart.items = cart.items.filter(x=>x.sku!==sku);
  saveCart(); renderCart();
}

/* ========== UI HANDLERS ========== */
function onRemove(e){
  const row = e.currentTarget.closest(".cr-item");
  removeItem(row.dataset.sku);
}
function toggleQty(e){
  const box = e.currentTarget.closest(".cr-qty");
  const dd = $(".dd", box);
  dd.classList.toggle("show");
  // cerrar si clic fuera
  const close = (ev)=>{
    if(!box.contains(ev.target)){ dd.classList.remove("show"); document.removeEventListener("click", close); }
  };
  setTimeout(()=>document.addEventListener("click", close), 0);
}
function chooseQty(e){
  const btn = e.currentTarget;
  const sku = btn.dataset.sku;
  const q   = Number(btn.dataset.qty);
  setQty(sku, q);
}

/* ========== OPEN/CLOSE PANEL ========== */
function openCart(){
  $("#cartPanel").classList.add("show");
  $("#cartBackdrop").classList.add("show");
  $("#cartPanel").setAttribute("aria-hidden","false");
}
function closeCart(){
  $("#cartPanel").classList.remove("show");
  $("#cartBackdrop").classList.remove("show");
  $("#cartPanel").setAttribute("aria-hidden","true");
}
$("#cartBackdrop")?.addEventListener("click", closeCart);
$("#cartClose")?.addEventListener("click", closeCart);
document.addEventListener("keydown", (e)=>{ if(e.key==="Escape") closeCart(); });

/* ========== INTEGRACIÓN CON TUS CARDS ========== */
// Botones que agregan
document.addEventListener("click",(e)=>{
  const btn = e.target.closest(".add-to-cart");
  if(!btn) return;
  const card = btn.closest("[data-sku]");
  const item = {
    sku:   card.dataset.sku,
    name:  card.dataset.name,
    price: Number(card.dataset.price),
    img:   card.dataset.img || "",
    qty:   1
  };
  addToCart(item);
});

// Wishlist demo
const WISH_KEY = "neoStoreWish.v1";
let wish = new Set(JSON.parse(localStorage.getItem(WISH_KEY) || "[]"));
function saveWish(){ localStorage.setItem(WISH_KEY, JSON.stringify([...wish])); $("#wishCount")?.replaceChildren(document.createTextNode(wish.size)); }
document.addEventListener("click",(e)=>{
  const w = e.target.closest(".card-wish");
  if(!w) return;
  const card = w.closest("[data-sku]"); const sku = card.dataset.sku;
  if(wish.has(sku)) wish.delete(sku); else wish.add(sku);
  saveWish();
  w.classList.toggle("on", wish.has(sku));
});
saveWish();

/* ========== UTILIDADES ========== */
function openWhats(text){ window.open(`[wa.me](https://wa.me/52${WHATS_NUMBER}?text=${encodeURIComponent(text)})`,"_blank"); }
function pulseCount(){
  const el = $("#cartCount");
  if(!el) return;
  el.animate([{transform:"scale(1)"},{transform:"scale(1.2)"},{transform:"scale(1)"}],{duration:240,easing:"ease-out"});
}

/* ========== INICIO ========== */
renderCart();

/* Si tienes un botón/ícono con clase .cart-toggle, ya abre el panel */
$$(".cart-toggle").forEach(b=>b.addEventListener("click", openCart));
// Ejemplo desde una PDP
addToCart({
  sku: "PBK-AUKEY-100W-20K-NEGRO",
  name: "Powerbank Aukey 20000mAh 100W",
  price: 1799,
  img: "ruta.jpg",
  qty: 1,
  meta: "Negro • 20,000 mAh"
});
/* Slider Recomendados — auto-scroll infinito suave */
(function(){
  const rail = document.getElementById("recRail");
  if(!rail) return;

  // Duplicamos hijos para efecto infinito visual
  const clones = rail.innerHTML;
  rail.insertAdjacentHTML("beforeend", clones);

  let speed = 0.5;          // px por frame aprox (ajusta a gusto)
  let running = true;

  function tick(){
    if(!running) return requestAnimationFrame(tick);
    rail.scrollLeft += speed;
    // si llegó al final de la primera mitad, regresa al inicio
    if(rail.scrollLeft >= rail.scrollWidth/2){
      rail.scrollLeft = 0;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Pausa al hover
  rail.addEventListener("mouseenter", ()=> running = false);
  rail.addEventListener("mouseleave", ()=> running = true);

  // Flechas
  const prev = document.getElementById("recPrev");
  const next = document.getElementById("recNext");
  const step = 260; // ancho aproximado de card + gap
  prev?.addEventListener("click", ()=> rail.scrollBy({ left: -step, behavior: "smooth" }));
  next?.addEventListener("click", ()=> rail.scrollBy({ left:  step, behavior: "smooth" }));
})();
document.getElementById("nlForm")?.addEventListener("submit", ()=>{
  const email = document.getElementById("nlEmail").value.trim();
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const msg = document.getElementById("nlMsg");
  if(ok){
    msg.textContent = "¡Listo! Te llegarán promos y lanzamientos.";
    msg.style.color = "#9ac1ff";
  }else{
    msg.textContent = "Revisa tu correo e inténtalo de nuevo.";
    msg.style.color = "#ffd4d4";
  }
});
