import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  getDocs, 
  where,
  serverTimestamp,
  Timestamp
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./useAuth";

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  date: Timestamp;
  type: 'expense_due' | 'note' | 'event';
  user_id: string;
  created_at: Timestamp;
}

export const useEvents = () => {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  const { data: events, isLoading } = useQuery({
    queryKey: ["events", userId],
    queryFn: async () => {
      if (!userId) return [];
      const eventsCol = collection(db, "events");
      const q = query(
        eventsCol, 
        where("user_id", "==", userId),
        orderBy("date", "asc")
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as CalendarEvent[];
    },
  });

  const addEvent = useMutation({
    mutationFn: async (newEvent: Omit<CalendarEvent, "id" | "user_id" | "created_at">) => {
      if (!userId) throw new Error("Must be logged in to add events");
      return await addDoc(collection(db, "events"), {
        ...newEvent,
        user_id: userId,
        created_at: serverTimestamp(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });

  const updateEvent = useMutation({
    mutationFn: async ({ id, ...data }: Partial<CalendarEvent> & { id: string }) => {
      if (!userId) throw new Error("Must be logged in to update events");
      return await updateDoc(doc(db, "events", id), data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });

  const deleteEvent = useMutation({
    mutationFn: async (id: string) => {
      if (!userId) throw new Error("Must be logged in to delete events");
      return await deleteDoc(doc(db, "events", id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });

  return {
    events,
    isLoading,
    addEvent: addEvent.mutateAsync,
    updateEvent: updateEvent.mutateAsync,
    deleteEvent: deleteEvent.mutateAsync,
  };
};
