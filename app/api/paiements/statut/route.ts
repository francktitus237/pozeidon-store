import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { paymentStatus } from "@/lib/fapshi";

// GET /api/paiements/statut?numero=PZE-XXXX
// Interrogée par la page de confirmation : va chercher le statut Fapshi
// (SUCCESSFUL/PENDING/FAILED/EXPIRED) et le synchronise sur la commande.
export async function GET(request: Request) {
  const numero = new URL(request.url).searchParams.get("numero");
  if (!numero) {
    return NextResponse.json({ error: "numero requis" }, { status: 400 });
  }

  const [order] = await db
    .select({
      id: orders.id,
      paymentTransId: orders.paymentTransId,
      paymentStatus: orders.paymentStatus,
    })
    .from(orders)
    .where(eq(orders.number, numero));

  if (!order) {
    return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
  }
  if (!order.paymentTransId) {
    return NextResponse.json({ status: "none" });
  }

  const res = await paymentStatus(order.paymentTransId);
  const raw = res?.status;
  const status =
    raw === "SUCCESSFUL"
      ? "paid"
      : raw === "FAILED"
        ? "failed"
        : raw === "EXPIRED"
          ? "expired"
          : "pending";

  if (status !== order.paymentStatus) {
    await db
      .update(orders)
      .set({ paymentStatus: status })
      .where(eq(orders.id, order.id));
  }
  return NextResponse.json({ status });
}
