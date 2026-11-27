
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/Auth";
import styles from "@/styles/soporte.module.css";

type Indicador = {
    nombre: string;
    cantidad: number;
};

type IncidenciaReciente = {
    id_incidencia: number;
    codigo: string;
    titulo: string;
    fecha_creacion: string;
    contacto: string;
    estado: string;
    prioridad: string;
    categoria: string;
    tecnico: string;
};

type DatosIndicadores = {
    estadisticas: {
        total: number;
        asignadas: number;
        enProceso: number;
        resueltas: number;
        cerradas: number;
    };
    porEstado: Indicador[];
    porCategoria: Indicador[];
    porPrioridad: Indicador[];
    porTecnico: Indicador[];
    recientes: IncidenciaReciente[];
};

function formatoFecha(fecha: string) {
    return new Date(fecha).toLocaleDateString("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

function claseEstado(estado: string) {
    switch (estado.toLowerCase()) {
        case "asignada":
            return styles.statusAssigned;
        case "en proceso":
            return styles.statusProgress;
        case "resuelta":
            return styles.statusResolved;
        case "cerrada":
            return styles.statusClosed;
        default:
            return styles.statusDefault;
    }
}

export default function SoportePage() {
    const { usuario, cerrarSesion } = useAuth();
    const router = useRouter();

    const [datos, setDatos] = useState<DatosIndicadores | null>(null);
    const [errorIndicadores, setErrorIndicadores] = useState("");
    const [cargandoIndicadores, setCargandoIndicadores] = useState(true);

    useEffect(() => {
        if (!usuario) return;

        let cancelado = false;

        async function cargarIndicadores() {
            setCargandoIndicadores(true);
            setErrorIndicadores("");

            try {
                const respuesta = await fetch("/api/soporte/indicadores");
                const resultado = await respuesta.json();

                if (!respuesta.ok) {
                    throw new Error(
                        resultado.error ||
                        "No se pudieron cargar los indicadores."
                    );
                }

                if (!cancelado) {
                    setDatos(resultado as DatosIndicadores);
                }
            } catch (error) {
                if (!cancelado) {
                    setErrorIndicadores(
                        error instanceof Error
                            ? error.message
                            : "Ocurrió un error al cargar los indicadores."
                    );
                }
            } finally {
                if (!cancelado) {
                    setCargandoIndicadores(false);
                }
            }
        }

        cargarIndicadores();

        return () => {
            cancelado = true;
        };
    }, [usuario]);

    if (!usuario) {
        return null;
    }

    const estadisticas = datos?.estadisticas;

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <Link href="/soporte" className={styles.brand}>
                    <span className={styles.brandIcon}>K</span>
                    <span>
                        <strong>Kernix</strong>
                        <small>Soporte TI</small>
                    </span>
                </Link>

                <div className={styles.userArea}>
                    <div className={styles.userInfo}>
                        <strong>
                            {usuario.nombres} {usuario.apellidos}
                        </strong>
                        <span>{usuario.rol}</span>
                    </div>

                    <button
                        className={styles.logoutButton}
                        onClick={() => {
                            cerrarSesion();
                            router.replace("/");
                        }}
                    >
                        Cerrar sesión
                    </button>
                </div>
            </header>

            <main className={styles.main}>
                <section className={styles.welcome}>
                    <div>
                        <p className={styles.eyebrow}>PANEL DE CONTROL</p>
                        <h1>Gestión de incidencias</h1>
                        <p>
                            Administra los reportes y realiza el seguimiento
                            de las incidencias de soporte técnico.
                        </p>
                    </div>

                    <Link
                        href="/soporte/incidencias/nueva"
                        className={styles.primaryButton}
                    >
                        <span aria-hidden="true">+</span>
                        Nueva incidencia
                    </Link>
                </section>

                {errorIndicadores && (
                    <div className={styles.errorMessage} role="alert">
                        {errorIndicadores}
                    </div>
                )}

                <section className={styles.stats}>
                    <article className={styles.statCard}>
                        <div className={styles.statHeading}>
                            <span>Total de incidencias</span>
                            <span className={styles.statIcon}>≡</span>
                        </div>
                        <strong className={styles.statValue}>
                            {cargandoIndicadores
                                ? "—"
                                : (estadisticas?.total ?? 0)}
                        </strong>
                        <span className={styles.statDescription}>
                            Registros del sistema
                        </span>
                    </article>

                    <article className={styles.statCard}>
                        <div className={styles.statHeading}>
                            <span>Asignadas</span>
                            <span className={`${styles.statIcon} ${styles.blue}`}>
                                ○
                            </span>
                        </div>
                        <strong className={styles.statValue}>
                            {cargandoIndicadores
                                ? "—"
                                : (estadisticas?.asignadas ?? 0)}
                        </strong>
                        <span className={styles.statDescription}>
                            Pendientes de atención
                        </span>
                    </article>

                    <article className={styles.statCard}>
                        <div className={styles.statHeading}>
                            <span>En proceso</span>
                            <span
                                className={`${styles.statIcon} ${styles.orange}`}
                            >
                                ◷
                            </span>
                        </div>
                        <strong className={styles.statValue}>
                            {cargandoIndicadores
                                ? "—"
                                : (estadisticas?.enProceso ?? 0)}
                        </strong>
                        <span className={styles.statDescription}>
                            Actualmente en atención
                        </span>
                    </article>

                    <article className={styles.statCard}>
                        <div className={styles.statHeading}>
                            <span>Resueltas</span>
                            <span
                                className={`${styles.statIcon} ${styles.green}`}
                            >
                                ✓
                            </span>
                        </div>
                        <strong className={styles.statValue}>
                            {cargandoIndicadores
                                ? "—"
                                : (estadisticas?.resueltas ?? 0)}
                        </strong>
                        <span className={styles.statDescription}>
                            Incidencias solucionadas
                        </span>
                    </article>

                    <article className={styles.statCard}>
                        <div className={styles.statHeading}>
                            <span>Cerradas</span>
                            <span
                                className={`${styles.statIcon} ${styles.gray}`}
                            >
                                ■
                            </span>
                        </div>
                        <strong className={styles.statValue}>
                            {cargandoIndicadores
                                ? "—"
                                : (estadisticas?.cerradas ?? 0)}
                        </strong>
                        <span className={styles.statDescription}>
                            Fuera del alcance de atención
                        </span>
                    </article>
                </section>

                <section className={styles.contentGrid}>
                    <article className={styles.panel}>
                        <div className={styles.panelHeader}>
                            <div>
                                <h2>Accesos principales</h2>
                                <p>Funciones de soporte técnico</p>
                            </div>
                        </div>

                        <div className={styles.actions}>
                            <Link
                                href="/soporte/incidencias/nueva"
                                className={styles.actionCard}
                            >
                                <span className={styles.actionIcon}>+</span>
                                <span>
                                    <strong>Registrar incidencia</strong>
                                    <small>
                                        Crear un reporte y asignar un técnico.
                                    </small>
                                </span>
                                <span className={styles.arrow}>›</span>
                            </Link>

                            <Link
                                href="/soporte/incidencias"
                                className={styles.actionCard}
                            >
                                <span className={styles.actionIcon}>≡</span>
                                <span>
                                    <strong>Consultar incidencias</strong>
                                    <small>
                                        Buscar y revisar los reportes registrados.
                                    </small>
                                </span>
                                <span className={styles.arrow}>›</span>
                            </Link>

                            <Link
                                href="/soporte/indicadores"
                                className={styles.actionCard}
                            >
                                <span className={styles.actionIcon}>
                                    <span className={styles.actionIcon}>▥</span>
                                </span>

                                <span>
                                    <strong>Indicadores y estadísticas</strong>
                                    <small>
                                        Analizar la evolución y distribución de las incidencias.
                                    </small>
                                </span>

                                <span className={styles.arrow}>›</span>
                            </Link>
                        </div>
                    </article>

                    <article className={styles.panel}>
                        <div className={styles.panelHeader}>
                            <div>
                                <h2>Incidencias recientes</h2>
                                <p>Últimos reportes registrados</p>
                            </div>

                            <Link
                                href="/soporte/incidencias"
                                className={styles.textLink}
                            >
                                Ver todas
                            </Link>
                        </div>

                        {cargandoIndicadores ? (
                            <div className={styles.emptyState}>
                                <p>Cargando incidencias recientes...</p>
                            </div>
                        ) : !datos?.recientes.length ? (
                            <div className={styles.emptyState}>
                                <span className={styles.emptyIcon}>≡</span>
                                <strong>Sin incidencias registradas</strong>
                                <p>
                                    Todavía no hay incidencias para mostrar.
                                </p>
                                <Link href="/soporte/incidencias/nueva">
                                    Registrar primera incidencia
                                </Link>
                            </div>
                        ) : (
                            <div className={styles.recentList}>
                                {datos.recientes.map((incidencia) => (
                                    <article
                                        key={incidencia.id_incidencia}
                                        className={styles.recentItem}
                                    >
                                        <div className={styles.recentTop}>
                                            <Link
                                                href={`/soporte/incidencias`}
                                                className={styles.incidentCode}
                                            >
                                                {incidencia.codigo}
                                            </Link>

                                            <span
                                                className={`${styles.status} ${claseEstado(
                                                    incidencia.estado
                                                )}`}
                                            >
                                                {incidencia.estado}
                                            </span>
                                        </div>

                                        <strong className={styles.recentTitle}>
                                            {incidencia.titulo}
                                        </strong>

                                        <div className={styles.recentMeta}>
                                            <span>
                                                {incidencia.contacto}
                                            </span>
                                            <span>
                                                {formatoFecha(
                                                    incidencia.fecha_creacion
                                                )}
                                            </span>
                                        </div>

                                        <div className={styles.recentDetails}>
                                            <span>
                                                {incidencia.categoria}
                                            </span>
                                            <span>
                                                Prioridad: {incidencia.prioridad}
                                            </span>
                                            <span>
                                                Técnico: {incidencia.tecnico}
                                            </span>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </article>
                </section>

                <footer className={styles.footer}>
                    Kernix S.A.C. · Sistema de gestión de incidencias de TI
                </footer>
            </main>
        </div>
    );
}
