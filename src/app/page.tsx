"use client"

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/Auth";
import styles from "@/styles/page.module.css";

export default function Home() {
  const { usuario, cargando, iniciarSesion } = useAuth()

  const router = useRouter();

  useEffect(() => {
    if (!cargando && usuario) {
      if (usuario.rol === "Soporte Técnico") {
        router.replace("/soporte");
      } else {
        router.replace("/tecnico");
      }
    }
  }, [cargando, usuario, router]);

  const [correo, setCorreo] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [enviando, setEnviando] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setEnviando(true)

    try {
      await iniciarSesion(correo, password)
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo iniciar sesión"
      )
    } finally {
      setEnviando(false)
    }
  }

  if (cargando || usuario) {
    return <main>Cargando...</main>
  }

  return (
    <main className={styles.loginPage}>
      <section className={styles.loginCard}>
        <header className={styles.loginHeader}>
          <h1>Kernix</h1>
          <p>Soporte TI</p>
        </header>

        <h2>Iniciar sesión</h2>
        <p className={styles.subtitle}>
          Ingresa tus credenciales para continuar.
        </p>

        <form onSubmit={handleSubmit} className={styles.loginForm}>
          <label htmlFor="correo">Correo electrónico</label>
          <input
            id="correo"
            type="email"
            autoComplete="username"
            value={correo}
            onChange={(event) => setCorreo(event.target.value)}
            placeholder="usuario@kernix.test"
            required
          />

          <label htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Ingresa tu contraseña"
            required
          />

          {error && (
            <p className={styles.loginError} role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={enviando}>
            {enviando ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>
      </section>
    </main>
  )
}
