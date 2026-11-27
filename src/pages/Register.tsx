import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { doc, setDoc } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, EyeOff } from "lucide-react";

export default function Register() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      // Cập nhật họ tên vào profile firebase auth
      await updateProfile(userCredential.user, {
        displayName: fullName
      });

      // Tạo document profile trong firestore
      await setDoc(doc(db, "profiles", userCredential.user.uid), {
        fullName: fullName,
        email: email,
        houseName: "Tên nhà",
        roomName: "Số phòng"
      });

      await auth.signOut();
      setMessage("Tài khoản đã được tạo. Quản trị viên cần cấp quyền truy cập trước khi bạn đăng nhập.");
    } catch (err: any) {
      if (err.code === "auth/email-already-in-use") {
        setError("Email đã được sử dụng bởi tài khoản khác.");
      } else {
        setError("Không thể tạo tài khoản. Vui lòng thử lại sau.");
      }
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-[#f2f7f6] dark:bg-slate-950">
      <Card className="w-full max-w-md border-none shadow-xl">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold font-outfit">Tạo tài khoản</CardTitle>
          <CardDescription>Nhập thông tin để tạo tài khoản quản trị mới.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-2 text-left">
              <Label htmlFor="fullName">Họ tên</Label>
              <Input
                id="fullName"
                type="text"
                placeholder="Nguyễn Văn A"
                className="h-11"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2 text-left">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@example.com"
                className="h-11"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2 text-left">
              <Label htmlFor="password">Mật khẩu</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="h-11 pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            {error && <p className="text-sm text-red-500 font-medium">{error}</p>}
          {message && <p className="text-sm text-emerald-600 font-medium">{message}</p>}
            <Button type="submit" className="w-full h-11 bg-primary-mint text-white font-bold rounded-xl">Tạo tài khoản</Button>
          </form>
          <div className="mt-6 text-center">
            <button
              onClick={() => navigate("/login")}
              className="text-sm font-bold text-primary-mint hover:underline"
            >
              Đã có tài khoản? Đăng nhập
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
