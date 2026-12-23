import LoginPage from "@/components/features/auth/LoginPage";
import { isGoogleOAuthConfigured } from "@/lib/auth-config";

export default function LoginRoutePage() {
  return <LoginPage googleAuthEnabled={isGoogleOAuthConfigured()} />;
}
