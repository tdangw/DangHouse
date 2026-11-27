import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  collection, 
  setDoc, 
  doc, 
  getDocs, 
  deleteDoc,
  query,
  orderBy
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./useAuth";
import { where } from "firebase/firestore";

export interface Category {
  id: string;
  name: string;
}

const DEFAULT_CATEGORIES = ["Tiền phòng", "Điện nước", "Ăn uống", "Di chuyển", "Mua sắm", "Giải trí", "Sức khỏe", "Khác"];

export const useCategories = () => {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  const { data: categories, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const col = collection(db, "categories");
      if (!userId) return DEFAULT_CATEGORIES.map(c => ({ id: c, name: c }));
      const snapshot = await getDocs(query(col, where("user_id", "==", userId), orderBy("name")));
      if (snapshot.empty) return DEFAULT_CATEGORIES.map(c => ({ id: c, name: c }));
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Category[];
    },
  });

  const addCategory = useMutation({
    mutationFn: async (name: string) => {
      if (!userId) throw new Error("Must be logged in");
      const id = `${userId}_${name.toLowerCase().trim().replace(/\s+/g, "-")}`;
      return await setDoc(doc(db, "categories", id), { name, user_id: userId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });

  const removeCategory = useMutation({
    mutationFn: async (id: string) => {
      if (!userId) throw new Error("Must be logged in");
      return await deleteDoc(doc(db, "categories", id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });

  return {
    categories: categories || [],
    isLoading,
    addCategory: addCategory.mutateAsync,
    removeCategory: removeCategory.mutateAsync,
  };
};
