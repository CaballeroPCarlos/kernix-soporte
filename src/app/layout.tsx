import type { Metadata } from "next";

import "@/styles/globals.css";
import { AuthProvider } from "@/context/Auth";

export const metadata: Metadata = {
  title: "Kernix | Soporte TI",
  description: "Sistema web de gestión de incidencias de TI",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}