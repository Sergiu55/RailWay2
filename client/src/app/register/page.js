import AuthForm from "@/components/AuthForm";
import Navbar from "@/components/Navbar";

export const metadata = { title: "Register - RailWay" };

export default function RegisterPage() {
  return (
    <>
      <Navbar />
      <AuthForm mode="register" />
    </>
  );
}
