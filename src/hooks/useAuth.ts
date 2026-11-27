import { useAuthStore } from "@/store/authStore";

export const useAuth = () => {
  const { user, loading, logout } = useAuthStore();
  
  return {
    user,
    loading,
    isAuthenticated: !!user,
    logout,
    userId: user?.uid || null,
  };
};
