
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/Auth";
import styles from "@/styles/detalle.module.css";

type HistorialReciente = {
    estado: string;
    prioridad: string;
    categoria: string;
    tecnico: string;
    diagnostico: string | null;
    solucion: string | null;
    fecha_registro: string;
    motivo_registro: string | null;
};

type IncidenciaDetalle = {
    id_incidencia: number;
    codigo: string;
    titulo: string;
    descripcion: string;
    fecha_creacion: string;
    fecha_cierre: string | null;
    contacto: {
        id_contacto: number;
        nombres: string;
        apellidos: string;
        telefono: string | null;
        correo: string | null;
    };
    ultimoHistorial: HistorialReciente | null;
};

function fechaCompleta(valor: string | null) {
    if (!valor) return "No registrado";

    return new Date(valor).toLocaleString("es-PE", {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function claseEstado(estado: string) {
    switch (estado) {
        case "Asignada":
            return styles.statusAssigned;
        case "En proceso":
            return styles.statusProgress;
        case "Resuelta":
            return styles.statusResolved;
        case "Cerrada":
            return styles.statusClosed;
        default:
            return styles.statusDefault;
    }
}

function DetalleIncidenciaContent() {

    const params = useSearchParams();
    const id = params.get("id");
    const { usuario, cargando } = useAuth();

    const [incidencia, setIncidencia] = useState<IncidenciaDetalle | null>(null);
    const [error, setError] = useState("");
    const [cargandoDatos, setCargandoDatos] = useState(true);

    useEffect(() => {
        if (cargando) return;

        if (!id || !usuario?.id_personal) {
            setError("Falta el identificador de la incidencia o la sesión.");
            setCargandoDatos(false);
            return;
        }

        const controlador = new AbortController();

        async function cargarDetalle() {
            setCargandoDatos(true);
            setError("");

            try {
                const response = await fetch(
                    `/api/tecnico/consulta-incidencias/${encodeURIComponent(id!)}?id_personal=${usuario!.id_personal}`,
                    { signal: controlador.signal }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error ?? "No se pudo cargar la incidencia.");
                }

                setIncidencia(data.incidencia);
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") return;

                setError(
                    error instanceof Error
                        ? error.message
                        : "No se pudo cargar la incidencia."
                );
            } finally {
                if (!controlador.signal.aborted) setCargandoDatos(false);
            }
        }

        cargarDetalle();

        return () => controlador.abort();
    }, [id, usuario, cargando]);

    if (cargando || cargandoDatos) {
        return (
            <div className={styles.loading}>
                <span className={styles.spinner} />
                <p>Cargando detalle de incidencia...</p>
            </div>
        );
    }

    if (error || !incidencia) {
        return (
            <main className={styles.page}>
                <div className={styles.errorPage}>
                    <div className={styles.errorIcon}>!</div>
                    <h1>No se pudo abrir la incidencia</h1>
                    <p>{error || "La incidencia solicitada no existe."}</p>
                    <Link
                        href="/tecnico/incidencias/consultar"
                        className={styles.primaryButton}
                    >
                        Volver a consultar incidencias
                    </Link>
                </div>
            </main>
        );
    }

    const h = incidencia.ultimoHistorial;

    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <div className={styles.brand}>
                    <div className={styles.brandIcon}>K</div>
                    <div>
                        <strong>Kernix</strong>
                        <small>Soporte TI</small>
                    </div>
                </div>

                <div className={styles.headerActions}>
                    <span className={styles.readOnly}>Solo lectura</span>
                    <Link
                        href="/tecnico/incidencias/consultar"
                        className={styles.backButton}
                    >
                        ← Consultar incidencias
                    </Link>
                </div>
            </header>

            <main className={styles.main}>
                <div className={styles.breadcrumb}>
                    <Link href="/tecnico">Inicio</Link>
                    <span>/</span>
                    <Link href="/tecnico/incidencias/consultar">Incidencias</Link>
                    <span>/</span>
                    <span>Detalle</span>
                </div>

                <section className={styles.welcome}>
                    <div>
                        <p className={styles.eyebrow}>DETALLE DE INCIDENCIA</p>
                        <div className={styles.titleRow}>
                            <h1>{incidencia.titulo}</h1>
                            {h && (
                                <span className={`${styles.status} ${claseEstado(h.estado)}`}>
                                    {h.estado}
                                </span>
                            )}
                        </div>
                        <p>
                            Código de incidencia: <strong>{incidencia.codigo}</strong>
                        </p>
                    </div>
                </section>

                <section className={styles.summary}>
                    <article className={styles.summaryCard}>
                        <span className={styles.summaryLabel}>Código</span>
                        <strong>{incidencia.codigo}</strong>
                    </article>

                    <article className={styles.summaryCard}>
                        <span className={styles.summaryLabel}>Prioridad</span>
                        <strong>{h?.prioridad ?? "Sin registro"}</strong>
                    </article>

                    <article className={styles.summaryCard}>
                        <span className={styles.summaryLabel}>Categoría</span>
                        <strong>{h?.categoria ?? "Sin registro"}</strong>
                    </article>

                    <article className={styles.summaryCard}>
                        <span className={styles.summaryLabel}>Técnico responsable</span>
                        <strong>{h?.tecnico ?? "Sin asignar"}</strong>
                    </article>
                </section>

                <section className={styles.panel}>
                    <div className={styles.panelHeader}>
                        <div>
                            <h2>Información de la incidencia</h2>
                            <p>Datos generales y fechas de registro.</p>
                        </div>
                    </div>

                    <div className={styles.detailGrid}>
                        <div className={styles.detailItem}>
                            <span>ID de incidencia</span>
                            <strong>{incidencia.id_incidencia}</strong>
                        </div>

                        <div className={styles.detailItem}>
                            <span>Fecha de creación</span>
                            <strong>{fechaCompleta(incidencia.fecha_creacion)}</strong>
                        </div>

                        <div className={styles.detailItem}>
                            <span>Fecha de cierre</span>
                            <strong>{fechaCompleta(incidencia.fecha_cierre)}</strong>
                        </div>

                        <div className={`${styles.detailItem} ${styles.fullWidth}`}>
                            <span>Título</span>
                            <strong>{incidencia.titulo}</strong>
                        </div>

                        <div className={`${styles.detailItem} ${styles.fullWidth}`}>
                            <span>Descripción</span>
                            <p>{incidencia.descripcion}</p>
                        </div>
                    </div>
                </section>

                <section className={styles.panel}>
                    <div className={styles.panelHeader}>
                        <div>
                            <h2>Datos del solicitante</h2>
                            <p>Información de contacto asociada a la incidencia.</p>
                        </div>
                    </div>

                    <div className={styles.detailGrid}>
                        <div className={styles.detailItem}>
                            <span>ID de contacto</span>
                            <strong>{incidencia.contacto.id_contacto}</strong>
                        </div>

                        <div className={styles.detailItem}>
                            <span>Nombre completo</span>
                            <strong>
                                {incidencia.contacto.nombres} {incidencia.contacto.apellidos}
                            </strong>
                        </div>

                        <div className={styles.detailItem}>
                            <span>Teléfono</span>
                            <strong>{incidencia.contacto.telefono || "No registrado"}</strong>
                        </div>

                        <div className={styles.detailItem}>
                            <span>Correo electrónico</span>
                            <strong>{incidencia.contacto.correo || "No registrado"}</strong>
                        </div>
                    </div>
                </section>

                <section className={styles.panel}>
                    <div className={styles.panelHeader}>
                        <div>
                            <h2>Último registro de seguimiento</h2>
                            <p>Estado, clasificación y datos técnicos más recientes.</p>
                        </div>
                    </div>

                    {h ? (
                        <div className={styles.detailGrid}>
                            <div className={styles.detailItem}>
                                <span>Fecha del registro</span>
                                <strong>{fechaCompleta(h.fecha_registro)}</strong>
                            </div>

                            <div className={styles.detailItem}>
                                <span>Estado</span>
                                <strong>{h.estado}</strong>
                            </div>

                            <div className={styles.detailItem}>
                                <span>Prioridad</span>
                                <strong>{h.prioridad}</strong>
                            </div>

                            <div className={styles.detailItem}>
                                <span>Categoría</span>
                                <strong>{h.categoria}</strong>
                            </div>

                            <div className={styles.detailItem}>
                                <span>Técnico responsable</span>
                                <strong>{h.tecnico}</strong>
                            </div>

                            <div className={`${styles.detailItem} ${styles.fullWidth}`}>
                                <span>Diagnóstico</span>
                                <p>{h.diagnostico || "Sin diagnóstico registrado."}</p>
                            </div>

                            <div className={`${styles.detailItem} ${styles.fullWidth}`}>
                                <span>Solución</span>
                                <p>{h.solucion || "Sin solución registrada."}</p>
                            </div>

                            <div className={`${styles.detailItem} ${styles.fullWidth}`}>
                                <span>Motivo del registro</span>
                                <p>{h.motivo_registro || "Sin motivo registrado."}</p>
                            </div>
                        </div>
                    ) : (
                        <div className={styles.emptyState}>
                            Esta incidencia todavía no tiene registros de seguimiento.
                        </div>
                    )}
                </section>

                <div className={styles.bottomActions}>
                    <Link
                        href={`/tecnico/incidencias/historial?id_incidencia=${incidencia.id_incidencia}&desde=consultar`}
                        className={styles.primaryButton}
                    >
                        Ver historial completo
                    </Link>
                    <Link
                        href="/tecnico/incidencias/consultar"
                        className={styles.secondaryButton}
                    >
                        Volver al listado
                    </Link>
                </div>

                <footer className={styles.footer}>
                    Sistema web de gestión de incidencias de TI · Kernix S.A.C.
                </footer>
            </main>
        </div>
    );
}

export default function DetalleIncidenciaPage() {
    return (
        <Suspense
            fallback={
                <div className={styles.loading}>
                    <span className={styles.spinner} />
                    <p>Cargando detalle de incidencia...</p>
                </div>
            }
        >
            <DetalleIncidenciaContent />
        </Suspense>
    );
}
