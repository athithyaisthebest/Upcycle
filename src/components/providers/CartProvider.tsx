"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

export interface CartItem {
  productId: string;
  title: string;
  slug: string;
  imageUrl: string;
  askingPrice: number;
  buyerPrice: number;
  commissionRate: number;
  conditionLabel: string;
}

interface CartContextValue {
  cart: CartItem[];
  wishlistIds: string[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  isInCart: (productId: string) => boolean;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
}

const CartContext = createContext<CartContextValue>({
  cart: [],
  wishlistIds: [],
  addToCart: () => {},
  removeFromCart: () => {},
  clearCart: () => {},
  isInCart: () => false,
  toggleWishlist: () => {},
  isWishlisted: () => false,
});

const CART_KEY = "upscycle_cart_v1";
const WISH_KEY = "upscycle_wishlist_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      const savedWish = localStorage.getItem(WISH_KEY);
      if (savedCart) setCart(JSON.parse(savedCart));
      if (savedWish) setWishlistIds(JSON.parse(savedWish));
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {}
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISH_KEY, JSON.stringify(wishlistIds));
    } catch {}
  }, [wishlistIds, hydrated]);

  const addToCart = useCallback((item: CartItem) => {
    setCart((prev) => (prev.some((p) => p.productId === item.productId) ? prev : [...prev, item]));
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((p) => p.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const isInCart = useCallback((productId: string) => cart.some((p) => p.productId === productId), [cart]);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  }, []);

  const isWishlisted = useCallback((productId: string) => wishlistIds.includes(productId), [wishlistIds]);

  return (
    <CartContext.Provider
      value={{ cart, wishlistIds, addToCart, removeFromCart, clearCart, isInCart, toggleWishlist, isWishlisted }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
