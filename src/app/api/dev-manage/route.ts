import { NextResponse } from "next/server";
import {
  createCategory,
  createWallet,
  deleteManagedEntity,
  getCategoryList,
  requestDeleteBudget,
  requestDeleteCategory,
  requestDeleteWallet,
  setBudget,
  updateCategory,
  updateWallet,
} from "@/lib/telegram/manage";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const user = url.searchParams.get("user") ?? "";
  const op = url.searchParams.get("op") ?? "";
  const a = url.searchParams.get("a") ?? "";
  const b = url.searchParams.get("b") ?? "";
  const c = url.searchParams.get("c") ?? "";

  const result = await (async () => {
    switch (op) {
      case "categories":
        return getCategoryList(user);
      case "create-wallet":
        return createWallet(user, { name: a, balance: Number(b) || 0 });
      case "update-wallet":
        return updateWallet(user, { name: a, addBalance: Number(b) || 0 });
      case "delete-wallet":
        return requestDeleteWallet(user, a);
      case "set-budget":
        return setBudget(user, { category: a, amount: Number(b) || 0 });
      case "delete-budget":
        return requestDeleteBudget(user, { category: a });
      case "create-category":
        return createCategory(user, { name: a, type: "expense" });
      case "update-category":
        return updateCategory(user, { name: a, newName: b, type: "expense" });
      case "delete-category":
        return requestDeleteCategory(user, { name: a, type: "expense" });
      case "execute-delete":
        return deleteManagedEntity(
          user,
          a as "wallet" | "category" | "budget",
          b,
        );
      default:
        return { ok: false, message: `unknown op ${op} ${c}` };
    }
  })();

  return NextResponse.json(result);
}
