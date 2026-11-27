import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  collection, 
  addDoc, 
  getDocs, 
  deleteDoc, 
  doc, 
  query, 
  where,
  updateDoc,
  Timestamp
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./useAuth";

export interface Note {
  id: string;
  title: string;
  content: string;
  type: 'general' | 'pinned' | 'utility' | 'urgent' | 'shopping' | 'summary';
  date: Timestamp;
  metadata?: any;
  user_id?: string;
  color?: string;
  fontColor?: string;
  fontSize?: number | string;
  isBold?: boolean;
  isItalic?: boolean;
  isUnderline?: boolean;
  isPinned?: boolean;
  isCalendarNote?: boolean;
  order?: number;
}

export const useNotes = () => {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  const { data: notes, isLoading } = useQuery({
    queryKey: ["notes"],
    queryFn: async () => {
      const col = collection(db, "notes");
      if (!userId) return [];
      const snapshot = await getDocs(query(col, where("user_id", "==", userId)));
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Note[];
      return data.sort((a, b) => b.date.toMillis() - a.date.toMillis());
    },
  });

  const addNote = useMutation({
    mutationFn: async (note: Omit<Note, "id">) => {
      if (!userId) throw new Error("Must be logged in");
      return await addDoc(collection(db, "notes"), { ...note, user_id: userId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });

  const updateNote = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Note> & { id: string }) => {
      if (!userId) throw new Error("Must be logged in");
      return await updateDoc(doc(db, "notes", id), data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });

  const deleteNote = useMutation({
    mutationFn: async (id: string) => {
      if (!userId) throw new Error("Must be logged in");
      return await deleteDoc(doc(db, "notes", id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });

  return {
    notes,
    isLoading,
    addNote: addNote.mutateAsync,
    updateNote: updateNote.mutateAsync,
    deleteNote: deleteNote.mutateAsync,
  };
};
