import type { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

export const runtime = 'nodejs';

// Live Razorpay key id/secret are read from env. Only the key id is
// public; the secret stays server-side. Razorpay is wired for India.
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const PRO_PRICE_INR = 19900; // ₹199.00

function verifySignature(orderId: string, paymentId: string, signature: string) {
  const expected = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(expected),
    Buffer.from(signature)
  );
}

async function authedClient(req: NextRequest) {
  const token = (req.headers.get('authorization') ?? '').replace('Bearer ', '');
  if (!token) return null;
  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  );
  const {
    data: { user },
  } = await client.auth.getUser();
  return user ? client : null;
}

export async function POST(req: NextRequest) {
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    return Response.json(
      {
        error:
          'Payments are not configured yet. Add your Razorpay key id and secret to the environment variables.',
      },
      { status: 503 }
    );
  }
  const supabase = await authedClient(req);
  if (!supabase) {
    return Response.json({ error: 'Sign in first.' }, { status: 401 });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: 'Sign in first.' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    orderId?: string;
    paymentId?: string;
    signature?: string;
  };

  if (body.action === 'verify') {
    const { orderId, paymentId, signature } = body;
    if (!orderId || !paymentId || !signature) {
      return Response.json(
        { error: 'Payment details are incomplete.' },
        { status: 400 }
      );
    }
    let ok = false;
    try {
      ok = verifySignature(orderId, paymentId, signature);
    } catch {
      ok = false;
    }
    if (!ok) {
      return Response.json(
        { error: 'We could not verify that payment. No charge was made to your plan; contact support if money left your account.' },
        { status: 400 }
      );
    }
    const admin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    const { error: rpcError } = await admin.rpc('rpc_activate_pro', {
      p_user_id: user.id,
      p_order_id: orderId,
    });
    if (rpcError) {
      return Response.json(
        { error: 'Payment verified but your plan could not be updated. Contact support with your order id.' },
        { status: 500 }
      );
    }
    return Response.json({ ok: true });
  }

  // Default action: create an order via Razorpay Orders API.
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(
        `${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`
      ).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: PRO_PRICE_INR,
      currency: 'INR',
      receipt: `marginalia-${user.id.slice(0, 8)}-${Date.now()}`,
      notes: { user_id: user.id, product: 'marginalia_pro_monthly' },
    }),
  });
  if (!res.ok) {
    return Response.json(
      { error: 'Could not start the payment. Try again in a moment.' },
      { status: 502 }
    );
  }
  const order = (await res.json()) as { id: string; amount: number; currency: string };
  return Response.json({
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: RAZORPAY_KEY_ID,
  });
}
