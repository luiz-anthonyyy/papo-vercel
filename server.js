require("dotenv").config();
'use strict';
const express = require('express');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const port = Number(process.env.PORT || 3000);
const publicDir = path.join(__dirname, 'public');
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const db = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false }
}) : null;

app.disable('x-powered-by');
app.use(express.json({ limit: '12kb' }));

// Optional access protection for public student demonstrations.
// Credentials must be configured as Vercel environment variables.
if (process.env.PAPO_SITE_PASSWORD) {
  const username = process.env.PAPO_SITE_USER || 'papo';
  const password = process.env.PAPO_SITE_PASSWORD;
  app.use((req, res, next) => {
    const header = req.get('authorization') || '';
    let provided = '';
    if (header.startsWith('Basic ')) {
      try { provided = Buffer.from(header.slice(6), 'base64').toString('utf8'); }
      catch { provided = ''; }
    }
    if (provided === `${username}:${password}`) return next();
    res.set('WWW-Authenticate', 'Basic realm="PaPo Demo", charset="UTF-8"');
    return res.status(401).send('PaPo! access required.');
  });
}

app.use(express.static(publicDir));

const fields = 'id,tracking_number,price,status,created_at,received_at,notification';
function toWeb(row) {
  return {
    id: row.id, trackingNumber: row.tracking_number, price: Number(row.price),
    status: row.status, createdAt: row.created_at,
    receivedAt: row.received_at, notification: row.notification
  };
}
function requireDB(res) {
  if (db) return true;
  res.status(503).json({error:'Storage not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'});
  return false;
}
function csvField(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

app.get('/api/health', (req, res) => {
  res.json({ website: 'online', storageConfigured: !!db, arduinoConnected: false });
});
app.get('/api/parcels', async (req, res) => {
  if (!requireDB(res)) return;
  const {data, error} = await db.from('parcels').select(fields).order('created_at',{ascending:false}).limit(500);
  if (error) return res.status(500).json({error:'Could not load parcels.'});
  res.json(data.map(toWeb));
});
app.post('/api/parcels', async (req, res) => {
  if (!requireDB(res)) return;
  const trackingNumber = String(req.body?.trackingNumber ?? '').trim().toUpperCase();
  const price = Number(req.body?.price);
  if (!/^[A-Z0-9_-]{1,80}$/.test(trackingNumber)) return res.status(400).json({error:'Tracking number must contain only letters, numbers, - or _.'});
  if (!Number.isFinite(price) || price < 0 || price > 9999999.99) return res.status(400).json({error:'Enter a valid non-negative parcel price.'});
  const {data, error} = await db.from('parcels').insert({tracking_number:trackingNumber,price,status:'Registered'}).select(fields).single();
  if (error) {
    if (error.code === '23505') return res.status(409).json({error:'That tracking number is already registered.'});
    return res.status(500).json({error:'Could not save parcel to database.'});
  }
  res.status(201).json(toWeb(data));
});
// Preserves the manual microSD export workflow. The Arduino expects
// tracking,amount,status and the uppercase .CSV filename.
app.get(['/api/parcels/export','/api/export-csv','/export-csv'], async (req, res) => {
  if (!requireDB(res)) return;
  const {data, error} = await db.from('parcels').select('tracking_number,price,status').eq('status','Registered').order('created_at',{ascending:true}).limit(500);
  if (error) return res.status(500).json({error:'Could not export parcels.'});
  const lines = ['tracking,amount,status', ...data.map(row => `${csvField(row.tracking_number)},${Number(row.price).toFixed(2)},${csvField(row.status)}`)];
  const csv = lines.join('\r\n') + '\r\n';
  res.set({'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="PARCELS.CSV"','Cache-Control':'no-store'});
  res.send(csv);
});
app.get('*', (req, res) => res.sendFile(path.join(publicDir, 'index.html')));

// Vercel auto-detects the exported Express instance.
module.exports = app;
if (require.main === module) {
  app.listen(port, '0.0.0.0', () => console.log(`[PaPo!] Local website: http://localhost:${port}`));
}
