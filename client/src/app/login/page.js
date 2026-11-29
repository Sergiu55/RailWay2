import AuthForm from "@/components/AuthForm";
import Navbar from "@/components/Navbar";

export const metadata = { title: "Log in - RailWay" };

export default function LoginPage() {
  return (
    <>
      <Navbar />
      <AuthForm mode="login" />
    </>
  );
}
