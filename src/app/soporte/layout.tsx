import type { ReactNode } from "react";
import RoleGuard from "@/components/auth/RoleGuard";

export default function SoporteLayout({
    children,
}: {
    children: ReactNode;
}) {
    return (
        <RoleGuard rol="Soporte Técnico">
            {children}
        </RoleGuard>
    );
}