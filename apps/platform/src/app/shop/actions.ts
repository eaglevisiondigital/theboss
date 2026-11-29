"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { addToCart, cartCookieName, maxQuantity, readCart } from "@/lib/commerce/cart";

export async function addMerch(formData: FormData) {
  const slug = formData.get("product");
  const sku = formData.get("variant");
  if (typeof slug !== "string" || typeof sku !== "string") redirect("/shop");

  const cookieStore = await cookies();
  const cart = readCart(cookieStore.get(cartCookieName)?.value);
  const next = addToCart(cart, slug, sku);
  if (next === cart) redirect("/shop");
  cookieStore.set(cartCookieName, JSON.stringify(next), cookieOptions);
  redirect("/shop/cart");
}

export async function updateMerchQuantity(formData: FormData) {
  const sku = formData.get("variant");
  const quantity = formData.get("quantity");
  if (typeof sku !== "string" || typeof quantity !== "string" || !/^(?:[0-9]|10)$/.test(quantity)) {
    redirect("/shop/cart");
  }

  const cookieStore = await cookies();
  const cart = readCart(cookieStore.get(cartCookieName)?.value);
  const next = Number(quantity) === 0
    ? cart.filter((item) => item.sku !== sku)
    : cart.map((item) => item.sku === sku
      ? { ...item, quantity: Math.min(maxQuantity, Number(quantity)) }
      : item);
  cookieStore.set(cartCookieName, JSON.stringify(next), cookieOptions);
  redirect("/shop/cart");
}

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/shop",
  maxAge: 60 * 60 * 24 * 14,
};
