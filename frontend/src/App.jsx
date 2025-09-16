import React, {useEffect, useState} from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import axios from 'axios';

const API = import.meta.env.VITE_API_BASE || 'http://localhost:4242';

export default function App(){
  const [products,setProducts]=useState([]);
  const [cart,setCart]=useState([]);
  const [user,setUser]=useState(null);

  useEffect(()=>{ fetchProducts(); const unsub = onAuthStateChanged(auth,u=>setUser(u)); return ()=>unsub(); },[]);

  async function fetchProducts(){ try{ const res = await axios.get(`${API}/api/products`); setProducts(res.data); }catch(err){ console.error(err); } }

  const add = (p,v)=>{ const key = p.id+'::'+v.id; setCart(c=>{ const ex = c.find(i=>i.key===key); if(ex) return c.map(i=>i.key===key?{...i,qty:i.qty+1}:i); return [...c,{ key, productId:p.id, productName:p.name, variantId:v.id, variantName:v.name, price:v.price, qty:1 }]; }); };

  const checkout = async ()=>{ if(!cart.length) return alert('Cart empty'); try{ const token = user? await user.getIdToken():null; const res = await axios.post(`${API}/api/create-checkout-session`, { items: cart }, { headers: token? { Authorization:`Bearer ${token}` } : {} }); if(res.data.url) window.location.href = res.data.url; }catch(err){ console.error(err); alert('Checkout failed'); } };

  return (
    <div className="container">
      <header style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <h1>MORKEH DATA CONNECT</h1>
        <div>
          <button onClick={checkout} disabled={!cart.length}>Checkout ({cart.length})</button>
        </div>
      </header>

      <main style={{display:'grid', gridTemplateColumns:'2fr 1fr', gap:20, marginTop:20}}>
        <section>
          <h2>Products</h2>
          <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))', gap:12}}>
            {products.map(p=>(
              <div key={p.id} style={{border:'1px solid #e5e7eb', padding:12, borderRadius:8}}>
                <h3>{p.name} <small>({p.provider})</small></h3>
                <p style={{fontSize:13,color:'#6b7280'}}>{p.description}</p>
                <div style={{marginTop:8}}>
                  {p.variants.map(v=>(
                    <div key={v.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center', marginTop:6}}>
                      <div>
                        <div style={{fontWeight:600}}>{v.name}</div>
                        <div style={{fontSize:12,color:'#9ca3af'}}>{v.info||''}</div>
                      </div>
                      <div style={{textAlign:'right'}}>
                        <div style={{fontWeight:700}}>₵{v.price.toFixed(2)}</div>
                        <button onClick={()=>add(p,v)} style={{marginTop:6,background:'#059669',color:'#fff',border:'none',padding:'6px 10px',borderRadius:6}}>Add</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <aside style={{background:'#fff', padding:12, borderRadius:8}}>
          <h3>Cart</h3>
          {cart.length===0? <div style={{color:'#6b7280'}}>Empty</div> : cart.map(it=>(
            <div key={it.key} style={{display:'flex',justifyContent:'space-between',borderBottom:'1px solid #e5e7eb', padding:'8px 0'}}>
              <div>
                <div style={{fontWeight:700}}>{it.productName}</div>
                <div style={{fontSize:12,color:'#6b7280'}}>{it.variantName}</div>
              </div>
              <div style={{textAlign:'right'}}>
                <div>₵{(it.price*it.qty).toFixed(2)}</div>
              </div>
            </div>
          ))}
        </aside>
      </main>
    </div>
  )
}
