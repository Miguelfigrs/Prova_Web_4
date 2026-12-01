import type { Metadata } from "next";
import { LoginTela } from "@/presentation/telas/LoginTela";

export const metadata: Metadata = { title: "Entrar", description: "Acesso de pacientes e recepção." };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-center text-2xl font-semibold">Entrar na ClínicaVida</h1>
      <LoginTela />
    </>
  );
}
