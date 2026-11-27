"use client"

import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react"

export type RolUsuario = "Soporte Técnico" | "Técnico Responsable"

export type Usuario = {
    id_personal: number
    nombres: string
    apellidos: string
    correo: string
    rol: RolUsuario
}

type AuthContextType = {
    usuario: Usuario | null
    cargando: boolean
    iniciarSesion: (correo: string, password: string) => Promise<void>
    cerrarSesion: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const STORAGE_KEY = "kernix-session"

export function AuthProvider({ children }: {
    children: ReactNode
}) {
    const [usuario, setUsuario] = useState<Usuario | null>(null)
    const [cargando, setCargando] = useState(true)

    useEffect(() => {
        try {
            const guardando = localStorage.getItem(STORAGE_KEY)

            if (guardando) {
                setUsuario(JSON.parse(guardando) as Usuario)
            }
        } catch {
            localStorage.removeItem(STORAGE_KEY)
        } finally {
            setCargando(false)
        }
    }, [])

    async function iniciarSesion(correo: string, password: string) {
        const respuesta = await fetch("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ correo, password }),
        })

        const datos = await respuesta.json()

        if (!respuesta.ok) {
            throw new Error(datos.error ?? "No se pudo iniciar sesión.")
        }

        const usuarioAutenticado = datos.usuario as Usuario

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(usuarioAutenticado),
        )

        setUsuario(usuarioAutenticado)
    }

    function cerrarSesion() {
        localStorage.removeItem(STORAGE_KEY)
        setUsuario(null)
    }

    return (
        <AuthContext.Provider
            value={{
                usuario,
                cargando,
                iniciarSesion,
                cerrarSesion
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const contexto = useContext(AuthContext)

    if (!contexto) {
        throw new Error("useAuth debe utilizarse dentro de AuthProvider.")
    }
    return contexto
}
