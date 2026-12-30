import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/session";
import { sendSms } from "@/lib/sms";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ detail: "Please sign in first." }, { status: 401 });

  const body = await request.json();
  const productId = Number(body.product_id);
  if (!Number.isInteger(productId) || productId < 1) {
    return NextResponse.json({ detail: "Choose a valid product." }, { status: 400 });
  }
  const productResult = await query<{ name: string; price: number; shop: string }>(
    "SELECT name, price, shop FROM products WHERE id = $1",
    [productId],
  );
  const product = productResult.rows[0];
  if (!product) return NextResponse.json({ detail: "Product no longer exists." }, { status: 404 });

  const result = await query(
    `INSERT INTO orders (mobile, item_name, price, shop, status)
     VALUES ($1, $2, $3, $4, 'Confirmed (SMS Pending)') RETURNING id`,
    [session.mobile, product.name, product.price, product.shop],
  );

  let smsSent = false;
  try {
    const sms = await sendSms(
      session.mobile,
      `Pixora order confirmed: ${product.name} from ${product.shop}. Total Rs. ${product.price}.`,
    );
    smsSent = sms.sent;
  } catch (error) {
    console.error("Order confirmation SMS failed:", error);
  }
  const status = smsSent
    ? "Confirmed (SMS Sent)"
    : process.env.FAST2SMS_API_KEY
      ? "Confirmed (SMS Failed)"
      : "Confirmed (Demo SMS)";
  await query("UPDATE orders SET status = $1 WHERE id = $2", [status, result.rows[0].id]);
  return NextResponse.json({
    message: smsSent ? "Order confirmed; SMS sent." : "Order confirmed; SMS was not sent.",
    sms_sent: smsSent,
  });
}
