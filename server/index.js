require('dotenv').config();
const express = require('express');
const Stripe = require('stripe');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const axios = require('axios');

const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
const app = express();

const PRODUCTS_FILE = __dirname + '/products.json';
let PRODUCTS = [];
try{ PRODUCTS = JSON.parse(fs.readFileSync(PRODUCTS_FILE)); }catch(e){ PRODUCTS = []; }

app.use((req,res,next)=>{ if(req.originalUrl === '/webhook') next(); else express.json()(req,res,next); });
app.use(cors());

app.get('/api/products', (req,res)=>{ res.json(PRODUCTS); });

app.post('/api/create-checkout-session', async (req,res)=>{
  try{
    const { items, customerPhone } = req.body;
    if(!items || !items.length) return res.status(400).json({ error: 'Empty cart' });
    const line_items = items.map(i=>({
      price_data: {
        currency: process.env.CURRENCY || 'ghs',
        product_data: { name: `${i.productName} - ${i.variantName}` },
        unit_amount: Math.round(i.price * 100),
      },
      quantity: i.qty,
    }));
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items,
      metadata: { items: JSON.stringify(items), customerPhone: customerPhone || '' },
      success_url: (process.env.FRONTEND_URL || 'http://localhost:3000') + '/success?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: (process.env.FRONTEND_URL || 'http://localhost:3000') + '/cancel',
    });
    res.json({ url: session.url });
  }catch(err){ console.error(err); res.status(500).json({ error: 'server_error' }); }
});

// webhook - on successful payment, call Hubtel airtime API to send bundles
app.post('/webhook', bodyParser.raw({ type: 'application/json' }), async (req,res)=>{
  const sig = req.headers['stripe-signature'];
  try{
    const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    if(event.type === 'checkout.session.completed'){
      const session = event.data.object;
      const items = JSON.parse(session.metadata.items || '[]');
      const recipient = session.metadata.customerPhone || session.customer_details?.phone || null;
      console.log('Payment succeeded. Fulfilling items for recipient:', recipient);

      if(!recipient){
        console.log('No recipient phone available in metadata; manual fulfillment needed.');
      } else if(process.env.HUBTEL_API_KEY && process.env.HUBTEL_API_SECRET && process.env.HUBTEL_API_URL){
        // Hubtel expects Basic auth (APIKey:APISecret) and JSON body structure per their API.
        // Adjust payload according to the exact Hubtel docs you have.
        const authHeader = 'Basic ' + Buffer.from(`${process.env.HUBTEL_API_KEY}:${process.env.HUBTEL_API_SECRET}`).toString('base64');
        for(const it of items){
          try{
            const payload = {
              MobileNumber: recipient,
              Amount: it.price,
              ProductCode: it.variantId || it.variantName || it.productName,
              ClientReference: `morkeh-${Date.now()}-${Math.floor(Math.random()*9999)}`
            };
            const resp = await axios.post(process.env.HUBTEL_API_URL, payload, { headers: { Authorization: authHeader, 'Content-Type':'application/json' } });
            console.log('Hubtel response', resp.data);
          }catch(e){
            console.error('Hubtel error', e.response? e.response.data : e.message);
          }
        }
      } else {
        console.log('Hubtel not configured. Mark order for manual fulfillment.');
      }
    }
    res.json({ received: true });
  }catch(err){
    console.error('Webhook error', err.message);
    res.status(400).send(`Webhook error: ${err.message}`);
  }
});

const PORT = process.env.PORT || 4242;
app.listen(PORT, ()=> console.log('Server listening on', PORT));
