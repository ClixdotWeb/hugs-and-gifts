import { NextResponse } from "next/server";
import { getStoreConfig } from "@/lib/store-config";

/** the dashboard's public shop settings: coupons, delivery charges, payment options, banners */
export async function GET() {
  return NextResponse.json(await getStoreConfig());
}
