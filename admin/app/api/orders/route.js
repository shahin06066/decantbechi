import { NextResponse } from 'next/server';
import { createOrder, listOrders, computeStats } from '../../../lib/db';
import { corsHeaders } from '../../../lib/cors';
import { isAuthed } from '../../../lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request.headers.get('origin')) });
}

/* GET — the dashboard's own order list; requires a session */
export async function GET(request) {
  if (!isAuthed(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const [orders, stats] = await Promise.all([listOrders(), computeStats()]);
  return NextResponse.json({ orders, stats });
}

/* POST — called from the storefront checkout; no auth, origin-restricted */
export async function POST(request) {
  const headers = corsHeaders(request.headers.get('origin'));
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400, headers });
  }

  const { customer, items, subtotal, shipping, total, payment } = body || {};
  const errors = [];
  if (!customer || !customer.name || !customer.phone || !customer.address) errors.push('customer name, phone and address are required');
  if (!Array.isArray(items) || !items.length) errors.push('at least one item is required');
  if (typeof total !== 'number' || total <= 0) errors.push('a valid total is required');
  if (errors.length) return NextResponse.json({ error: errors.join('; ') }, { status: 400, headers });

  const order = await createOrder({
    customer: {
      name: String(customer.name).slice(0, 120),
      phone: String(customer.phone).slice(0, 32),
      address: String(customer.address).slice(0, 500),
      region: customer.region === 'outside' ? 'outside' : 'dhaka',
      city: customer.city ? String(customer.city).slice(0, 60) : '',
    },
    items: items.slice(0, 50).map((it) => ({
      id: String(it.id || '').slice(0, 80),
      name: String(it.name || '').slice(0, 120),
      brand: String(it.brand || '').slice(0, 80),
      size: Number(it.size) || 0,
      qty: Math.max(1, Number(it.qty) || 1),
      price: Number(it.price) || 0,
    })),
    subtotal: Number(subtotal) || 0,
    shipping: Number(shipping) || 0,
    total: Number(total),
    payment: ['cod', 'bkash', 'nagad'].includes(payment) ? payment : 'cod',
    source: 'web',
  });

  return NextResponse.json({ order }, { status: 201, headers });
}
