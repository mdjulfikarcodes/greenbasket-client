import RegisterPage from "@/components/features/auth/RegisterPage";
import { isGoogleOAuthConfigured } from "@/lib/auth-config";

export default function RegisterRoutePage() {
  return <RegisterPage googleAuthEnabled={isGoogleOAuthConfigured()} />;
}
