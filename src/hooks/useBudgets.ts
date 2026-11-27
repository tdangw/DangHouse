import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  collection, 
  setDoc, 
  doc, 
  query, 
  where, 
  getDocs, 
  serverTimestamp,
  Timestamp
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./useAuth";

export interface Budget {
  id: string;
  month: string; // YYYY-MM
  limit: number;
  user_id: string;
  created_at: Timestamp;
}

export const useBudgets = (month: string) => {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  const { data: budget, isLoading, isError, error } = useQuery({
    queryKey: ["budget", month],
    queryFn: async () => {
      if (!userId) return null;
      const budgetsCol = collection(db, "budgets");
      const q = query(budgetsCol, where("month", "==", month), where("user_id", "==", userId));
      const snapshot = await getDocs(q);
      if (snapshot.empty) return null;
      return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Budget;
    },
  });

  const updateBudget = useMutation({
    mutationFn: async (limit: number) => {
      if (!userId) throw new Error("Must be logged in to set budget");
      const budgetId = `${userId}_${month}`;
      return await setDoc(doc(db, "budgets", budgetId), {
        limit,
        month,
        user_id: userId,
        updated_at: serverTimestamp(),
        created_at: budget?.created_at || serverTimestamp()
      }, { merge: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budget", month] });
    },
  });

  return {
    budget,
    isLoading,
    isError,
    error,
    setBudget: updateBudget.mutateAsync,
  };
};
