
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/Auth";
import styles from "@/styles/historial.module.css";

type Incidencia = {
    id_incidencia: number;
    codigo: string;
    titulo: string;
    descripcion: string;
    fecha_creacion: string;
    fecha_cierre: string | null;
    contacto: {
        nombres: string;
        apellidos: string;
    };
};

type RegistroHistorial = {
    id_historial: number;
    fecha_registro: string;
    estado: string;
    prioridad: string;
    categoria: string;
    diagnostico: string | null;
    solucion: string | null;
    motivo_registro: string | null;
    tecnico: string;
    registradoPor: string;
};

type RespuestaHistorial = {
    incidencia: Incidencia;
    historial: RegistroHistorial[];
};

function formatoFecha(fecha: string | null) {
    if (!fecha) return "Sin registro";

    return new Date(fecha).toLocaleString("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function HistorialTecnicoPage() {
    const { usuario } = useAuth();

    const [idIncidencia, setIdIncidencia] = useState<string | null>(null);
    const [datos, setDatos] = useState<RespuestaHistorial | null>(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    const [origen, setOrigen] = useState("/tecnico");

    useEffect(() => {
        const parametros = new URLSearchParams(window.location.search);

        const id = parametros.get("id_incidencia");
        const desde = parametros.get("desde");

        setIdIncidencia(id);

        setOrigen(
            desde === "consultar"
                ? "/tecnico/incidencias/consultar"
                : "/tecnico"
        );

        if (!id) {
            setError("No se indicó una incidencia válida.");
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        if (idIncidencia === null) {
            return;
        }

        if (!/^\d+$/.test(idIncidencia) || Number(idIncidencia) <= 0) {
            setError("No se indicó una incidencia válida.");
            setCargando(false);
            return;
        }

        let cancelado = false;

        async function cargarHistorial() {
            try {
                setCargando(true);
                setError("");

                const respuesta = await fetch(
                    `/api/soporte/incidencias/historial?id_incidencia=${encodeURIComponent(idIncidencia!)}`
                );

                const resultado: RespuestaHistorial | { error?: string } =
                    await respuesta.json();

                if (!respuesta.ok) {
                    throw new Error(
                        "error" in resultado
                            ? resultado.error || "No se pudo cargar el historial."
                            : "No se pudo cargar el historial."
                    );
                }

                if (!cancelado) {
                    setDatos(resultado as RespuestaHistorial);
                }
            } catch (error) {
                if (!cancelado) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Ocurrió un error al cargar el historial."
                    );
                }
            } finally {
                if (!cancelado) {
                    setCargando(false);
                }
            }
        }

        cargarHistorial();

        return () => {
            cancelado = true;
        };
    }, [idIncidencia]);

    if (cargando) {
        return (
            <div className={styles.page}>
                <main className={styles.main}>
                    <p className={styles.loading}>Cargando historial...</p>
                </main>
            </div>
        );
    }

    if (error || !datos) {
        return (
            <div className={styles.page}>
                <header className={styles.header}>
                    <div className={styles.headerInfo}>
                        <div className={styles.brandIcon}>K</div>
                        <div className={styles.brand}>
                            <strong>Kernix</strong>
                            <small>Soporte TI</small>
                        </div>
                    </div>

                    <Link href={origen} className={styles.backButton}>
                        {origen === "/tecnico"
                            ? "Volver a mis incidencias"
                            : "Volver a consultar incidencias"}
                    </Link>
                </header>

                <main className={styles.main}>
                    <nav className={styles.breadcrumb}>
                        <Link href={origen}>
                            {origen === "/tecnico"
                                ? "Mis incidencias"
                                : "Consultar incidencias"}
                        </Link>
                        <span>/</span>
                        <span>Historial de atención</span>
                    </nav>

                    <div className={styles.pageHeading}>
                        <div>
                            <p className={styles.eyebrow}>SEGUIMIENTO</p>
                            <h1>Historial de atención</h1>
                            <p className={styles.subtitle}>
                                Consulta los movimientos registrados durante la
                                atención de una incidencia.
                            </p>
                        </div>
                    </div>

                    <p className={styles.error}>
                        {error || "No hay datos disponibles."}
                    </p>
                </main>

                <footer className={styles.footer}>
                    Kernix S.A.C. | Sistema de gestión de incidencias de TI
                </footer>
            </div>
        );
    }

    const { incidencia, historial } = datos;

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <div className={styles.headerInfo}>
                    <div className={styles.brandIcon}>K</div>
                    <div className={styles.brand}>
                        <strong>Kernix</strong>
                        <small>Soporte TI</small>
                    </div>
                </div>

                <Link href="/tecnico" className={styles.backButton}>
                    Volver a mis incidencias
                </Link>
            </header>

            <main className={styles.main}>
                <nav className={styles.breadcrumb}>
                    <Link href="/tecnico">Mis incidencias</Link>
                    <span>/</span>
                    <span>{incidencia.codigo}</span>
                    <span>/</span>
                    <span>Historial</span>
                </nav>

                <div className={styles.pageHeading}>
                    <div>
                        <p className={styles.eyebrow}>
                            SEGUIMIENTO DE INCIDENCIA
                        </p>
                        <h1>{incidencia.codigo}</h1>
                        <p className={styles.incidentTitle}>
                            {incidencia.titulo}
                        </p>
                        <p className={styles.subtitle}>
                            Consulta los cambios de estado y las acciones
                            registradas durante la atención.
                        </p>
                    </div>
                </div>

                <section className={styles.summary}>
                    <div className={styles.panelHeading}>
                        <h2>Información de la incidencia</h2>
                        <p>Datos generales de la solicitud.</p>
                    </div>

                    <div className={styles.summaryGrid}>
                        <div className={styles.summaryItem}>
                            <span>Solicitante</span>
                            <p>
                                {incidencia.contacto.nombres}{" "}
                                {incidencia.contacto.apellidos}
                            </p>
                        </div>

                        <div className={styles.summaryItem}>
                            <span>Fecha de creación</span>
                            <p>{formatoFecha(incidencia.fecha_creacion)}</p>
                        </div>

                        <div className={styles.summaryItem}>
                            <span>Fecha de cierre</span>
                            <p>{formatoFecha(incidencia.fecha_cierre)}</p>
                        </div>

                        <div
                            className={`${styles.summaryItem} ${styles.description}`}
                        >
                            <span>Descripción</span>
                            <p>{incidencia.descripcion}</p>
                        </div>
                    </div>
                </section>

                <section className={styles.historySection}>
                    <div className={styles.sectionHeader}>
                        <div>
                            <h2>Registros de atención</h2>
                            <p className={styles.subtitle}>
                                {historial.length}{" "}
                                {historial.length === 1
                                    ? "registro encontrado"
                                    : "registros encontrados"}
                            </p>
                        </div>
                    </div>

                    {historial.length === 0 ? (
                        <p className={styles.message}>
                            Esta incidencia todavía no tiene registros en su
                            historial.
                        </p>
                    ) : (
                        <div className={styles.timeline}>
                            {historial.map((registro) => (
                                <article
                                    key={registro.id_historial}
                                    className={styles.record}
                                >
                                    <div className={styles.recordMarker} />

                                    <div className={styles.recordHeader}>
                                        <div>
                                            <span className={styles.state}>
                                                {registro.estado}
                                            </span>
                                            <p className={styles.date}>
                                                {formatoFecha(
                                                    registro.fecha_registro
                                                )}
                                            </p>
                                        </div>

                                        <span className={styles.recordId}>
                                            Registro #{registro.id_historial}
                                        </span>
                                    </div>

                                    <div className={styles.detailsGrid}>
                                        <div>
                                            <span>Categoría</span>
                                            <p>{registro.categoria}</p>
                                        </div>

                                        <div>
                                            <span>Prioridad</span>
                                            <p>{registro.prioridad}</p>
                                        </div>

                                        <div>
                                            <span>Técnico responsable</span>
                                            <p>{registro.tecnico}</p>
                                        </div>

                                        <div>
                                            <span>Registrado por</span>
                                            <p>{registro.registradoPor}</p>
                                        </div>
                                    </div>

                                    {registro.motivo_registro && (
                                        <div className={styles.textBlock}>
                                            <span>
                                                Motivo o actividad registrada
                                            </span>
                                            <p>{registro.motivo_registro}</p>
                                        </div>
                                    )}

                                    {registro.diagnostico && (
                                        <div className={styles.textBlock}>
                                            <span>Diagnóstico</span>
                                            <p>{registro.diagnostico}</p>
                                        </div>
                                    )}

                                    {registro.solucion && (
                                        <div className={styles.textBlock}>
                                            <span>Solución</span>
                                            <p>{registro.solucion}</p>
                                        </div>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </main>

            <footer className={styles.footer}>
                Kernix S.A.C. | Sistema de gestión de incidencias de TI
            </footer>
        </div>
    );
}
