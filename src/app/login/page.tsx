import { Suspense } from "react";
import AuthForm from "@/components/auth/AuthForm";

export const metadata = { title: "Најави се | APS-M" };

export default function LoginPage() {
  return (
    <main className="section">
      <div className="container-app">
        <Suspense>
          <AuthForm mode="login" />
        </Suspense>
      </div>
    </main>
  );
}
