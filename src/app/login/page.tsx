import { AuthForm } from "@/components/auth/auth-form";

export default function LoginPage() {
  const developmentBypass = process.env.DEV_AUTH_BYPASS === "true" && process.env.NODE_ENV !== "production";
  return <AuthForm mode="login" developmentBypass={developmentBypass} />;
}