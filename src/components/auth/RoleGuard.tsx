"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth, type RolUsuario } from "@/context/Auth";

type RoleGuardProps = {
    rol: RolUsuario;
    children: ReactNode;
};

export default function RoleGuard({
    rol,
    children,
}: RoleGuardProps) {
    const { usuario, cargando } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (cargando) return;

        if (!usuario) {
            router.replace("/");
            return;
        }

        if (usuario.rol !== rol) {
            if (usuario.rol === "Soporte Técnico") {
                router.replace("/soporte");
            } else {
                router.replace("/tecnico");
            }
        }
    }, [cargando, usuario, rol, router]);

    if (cargando || !usuario || usuario.rol !== rol) {
        return (
            <main
                style={{
                    minHeight: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#6c757d",
                }}
            >
                Verificando sesión...
            </main>
        );
    }

    return <>{children}</>;
}