import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  collection, 
  setDoc,
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where,
  getDocs, 
  serverTimestamp,
  Timestamp
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./useAuth";

export interface CustomExpense {
  id: string;
  name: string;
  amount: number;
  note: string;
}

export interface Expense {
  id: string; // YYYY-MM
  user_id: string;
  month: number;
  year: number;
  rent: number;
  elecOld: number;
  elecNew: number;
  elecPrice: number;
  waterOld: number;
  waterNew: number;
  waterPrice: number;
  internet: number;
  trash: number;
  other: number;
  note: string;
  total: number;
  date: Timestamp;
  created_at: Timestamp;
  updated_at?: Timestamp;
  customExpenses?: CustomExpense[];
}

export const useExpenses = () => {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  // Fetch expenses
  const { data: expenses, isLoading, isError, error } = useQuery({
    queryKey: ["expenses"],
    queryFn: async () => {
      const expensesCol = collection(db, "expenses");
      if (!userId) return [];
      const snapshot = await getDocs(query(expensesCol, where("user_id", "==", userId)));
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Expense[];
      return data.sort((a, b) => b.date.toMillis() - a.date.toMillis());
    },
  });

  // Set (Save/Update) consolidated monthly expense
  const setExpenseMutation = useMutation({
    mutationFn: async (expense: Omit<Expense, "user_id" | "created_at" | "updated_at">) => {
      if (!userId) throw new Error("Must be logged in to save expenses");
      const expenseRef = doc(db, "expenses", expense.id);
      
      return await setDoc(expenseRef, {
        ...expense,
        user_id: userId,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      }, { merge: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
    },
  });

  // Update specific fields
  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Expense> & { id: string }) => {
      if (!userId) throw new Error("Must be logged in to update expenses");
      const expenseRef = doc(db, "expenses", id);
      return await updateDoc(expenseRef, {
        ...data,
        updated_at: serverTimestamp()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
    },
  });

  // Delete expense
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!userId) throw new Error("Must be logged in to delete expenses");
      return await deleteDoc(doc(db, "expenses", id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
    },
  });

  return {
    expenses,
    isLoading,
    isError,
    error,
    setExpense: setExpenseMutation.mutateAsync,
    updateExpense: updateMutation.mutateAsync,
    deleteExpense: deleteMutation.mutateAsync,
    isSetting: setExpenseMutation.isPending,
  };
};
