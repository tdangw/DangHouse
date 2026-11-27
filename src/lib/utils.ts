import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(val: number) {
  return val.toLocaleString('vi-VN');
}

export function parseCurrency(val: string) {
  const numericString = val.replace(/\D/g, "");
  return numericString === "" ? 0 : Number(numericString);
}
