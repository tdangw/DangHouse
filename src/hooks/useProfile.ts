import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./useAuth";

export interface UserProfile {
  houseName: string;
  roomName: string;
  fullName?: string;
  email?: string;
}

export const useProfile = () => {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", userId],
    queryFn: async () => {
      if (!userId) return null;
      const docRef = doc(db, "profiles", userId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return docSnap.data() as UserProfile;
      }
      return { houseName: "Tên nhà", roomName: "Số phòng" };
    },
    enabled: !!userId,
  });

  const updateProfile = useMutation({
    mutationFn: async (newProfile: UserProfile) => {
      if (!userId) throw new Error("Must be logged in");
      await setDoc(doc(db, "profiles", userId), newProfile, { merge: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", userId] });
    },
  });

  return {
    profile,
    isLoading,
    updateProfile: updateProfile.mutateAsync,
  };
};
