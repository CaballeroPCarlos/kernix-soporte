
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/Auth";
import styles from "@/styles/consultar.module.css";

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
        telefono: string | null;
        correo: string | null;
    };
    categoria: string;
    prioridad: string;
    estado: string;
    tecnico: string;
};

type Resumen = {
    total: number;
    asignadas: number;
    enProceso: number;
    resueltas: number;
    cerradas: number;
};

const estados = ["Asignada", "En proceso", "Resuelta", "Cerrada"];
const prioridades = ["Alta", "Media", "Baja"];
const categorias = ["Software", "Hardware", "Red", "Otros"];

function formatearFecha(valor: string) {
    return new Date(valor).toLocaleDateString("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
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

export default function ConsultarIncidenciasPage() {
    const { usuario, cargando } = useAuth();

    const [incidencias, setIncidencias] = useState<Incidencia[]>([]);
    const [resumen, setResumen] = useState<Resumen>({
        total: 0,
        asignadas: 0,
        enProceso: 0,
        resueltas: 0,
        cerradas: 0,
    });

    const [busqueda, setBusqueda] = useState("");
    const [estado, setEstado] = useState("");
    const [prioridad, setPrioridad] = useState("");
    const [categoria, setCategoria] = useState("");
    const [cargandoDatos, setCargandoDatos] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (cargando) return;

        if (!usuario?.id_personal) {
            setError("No se encontró una sesión de usuario.");
            setCargandoDatos(false);
            return;
        }

        const controlador = new AbortController();

        async function cargarIncidencias() {
            setCargandoDatos(true);
            setError("");

            try {
                const params = new URLSearchParams({
                    id_personal: String(usuario!.id_personal),
                    q: busqueda,
                    estado,
                    prioridad,
                    categoria,
                });

                const response = await fetch(
                    `/api/tecnico/consulta-incidencias?${params.toString()}`,
                    { signal: controlador.signal }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.error ?? "No se pudieron consultar las incidencias."
                    );
                }

                setIncidencias(data.incidencias);
                setResumen(data.resumen);
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") return;

                setError(
                    error instanceof Error
                        ? error.message
                        : "Ocurrió un error al cargar las incidencias."
                );
            } finally {
                if (!controlador.signal.aborted) setCargandoDatos(false);
            }
        }

        cargarIncidencias();

        return () => controlador.abort();
    }, [usuario, cargando, busqueda, estado, prioridad, categoria]);

    function limpiarFiltros() {
        setBusqueda("");
        setEstado("");
        setPrioridad("");
        setCategoria("");
    }

    if (cargando) {
        return (
            <div className={styles.loading}>
                <span className={styles.spinner} />
                <p>Cargando sesión...</p>
            </div>
        );
    }

    if (!usuario?.id_personal) {
        return (
            <main className={styles.page}>
                <div className={styles.errorPage}>
                    <p>No se encontró una sesión de usuario.</p>
                    <Link href="/tecnico">Volver al inicio</Link>
                </div>
            </main>
        );
    }

    const tarjetas = [
        { titulo: "Total de incidencias", valor: resumen.total, icono: "▤", color: styles.blue },
        { titulo: "Asignadas", valor: resumen.asignadas, icono: "◷", color: styles.orange },
        { titulo: "En proceso", valor: resumen.enProceso, icono: "↻", color: styles.purple },
        { titulo: "Resueltas", valor: resumen.resueltas, icono: "✓", color: styles.green },
        { titulo: "Cerradas", valor: resumen.cerradas, icono: "■", color: styles.gray },
    ];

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
                    <Link href="/tecnico" className={styles.backButton}>
                        ← Volver al inicio
                    </Link>
                </div>
            </header>

            <main className={styles.main}>
                <section className={styles.welcome}>
                    <div>
                        <p className={styles.eyebrow}>GESTIÓN DE INCIDENCIAS</p>
                        <h1>Consultar incidencias</h1>
                        <p>
                            Busca y revisa las incidencias registradas en el sistema.
                        </p>
                    </div>
                </section>

                <section className={styles.stats}>
                    {tarjetas.map((tarjeta) => (
                        <article className={styles.statCard} key={tarjeta.titulo}>
                            <div className={styles.statHeading}>
                                <span>{tarjeta.titulo}</span>
                                <span className={`${styles.statIcon} ${tarjeta.color}`}>
                                    {tarjeta.icono}
                                </span>
                            </div>
                            <strong className={styles.statValue}>{tarjeta.valor}</strong>
                        </article>
                    ))}
                </section>

                <section className={styles.panel}>
                    <div className={styles.panelHeader}>
                        <div>
                            <h2>Filtros de búsqueda</h2>
                            <p>Combina los filtros para encontrar una incidencia.</p>
                        </div>
                    </div>

                    <div className={styles.filters}>
                        <label className={styles.searchField}>
                            <span>Buscar incidencia</span>
                            <input
                                type="search"
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                placeholder="Código, título, solicitante o técnico..."
                            />
                        </label>

                        <label>
                            <span>Estado</span>
                            <select
                                value={estado}
                                onChange={(e) => setEstado(e.target.value)}
                            >
                                <option value="">Todos los estados</option>
                                {estados.map((item) => (
                                    <option key={item} value={item}>{item}</option>
                                ))}
                            </select>
                        </label>

                        <label>
                            <span>Prioridad</span>
                            <select
                                value={prioridad}
                                onChange={(e) => setPrioridad(e.target.value)}
                            >
                                <option value="">Todas las prioridades</option>
                                {prioridades.map((item) => (
                                    <option key={item} value={item}>{item}</option>
                                ))}
                            </select>
                        </label>

                        <label>
                            <span>Categoría</span>
                            <select
                                value={categoria}
                                onChange={(e) => setCategoria(e.target.value)}
                            >
                                <option value="">Todas las categorías</option>
                                {categorias.map((item) => (
                                    <option key={item} value={item}>{item}</option>
                                ))}
                            </select>
                        </label>

                        <button
                            type="button"
                            className={styles.clearButton}
                            onClick={limpiarFiltros}
                        >
                            Limpiar filtros
                        </button>
                    </div>
                </section>

                {error && (
                    <div className={styles.errorMessage} role="alert">
                        {error}
                    </div>
                )}

                <section className={styles.panel}>
                    <div className={styles.panelHeader}>
                        <div>
                            <h2>Incidencias registradas</h2>
                            <p>
                                {cargandoDatos
                                    ? "Actualizando resultados..."
                                    : `${incidencias.length} resultados encontrados`}
                            </p>
                        </div>
                    </div>

                    {cargandoDatos ? (
                        <div className={styles.emptyState}>
                            <span className={styles.spinner} />
                            <p>Cargando incidencias...</p>
                        </div>
                    ) : incidencias.length === 0 ? (
                        <div className={styles.emptyState}>
                            <span className={styles.emptyIcon}>⌕</span>
                            <strong>No se encontraron incidencias</strong>
                            <p>Prueba con otros términos o limpia los filtros aplicados.</p>
                            <button onClick={limpiarFiltros} className={styles.textButton}>
                                Limpiar filtros
                            </button>
                        </div>
                    ) : (
                        <div className={styles.tableWrapper}>
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Código / Fecha</th>
                                        <th>Incidencia</th>
                                        <th>Solicitante</th>
                                        <th>Prioridad</th>
                                        <th>Estado</th>
                                        <th>Técnico responsable</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {incidencias.map((incidencia) => (
                                        <tr key={incidencia.id_incidencia}>
                                            <td>
                                                <strong className={styles.code}>
                                                    {incidencia.codigo}
                                                </strong>
                                                <small className={styles.secondaryText}>
                                                    {formatearFecha(incidencia.fecha_creacion)}
                                                </small>
                                            </td>

                                            <td>
                                                <strong className={styles.incidentTitle}>
                                                    {incidencia.titulo}
                                                </strong>
                                                <small className={styles.secondaryText}>
                                                    {incidencia.categoria}
                                                </small>
                                            </td>

                                            <td>
                                                <span>
                                                    {incidencia.contacto.nombres}{" "}
                                                    {incidencia.contacto.apellidos}
                                                </span>
                                                <small className={styles.secondaryText}>
                                                    {incidencia.contacto.telefono || "Sin teléfono"}
                                                </small>
                                            </td>

                                            <td>
                                                <span className={
                                                    incidencia.prioridad === "Alta"
                                                        ? styles.priorityHigh
                                                        : incidencia.prioridad === "Media"
                                                            ? styles.priorityMedium
                                                            : styles.priorityLow
                                                }>
                                                    {incidencia.prioridad}
                                                </span>
                                            </td>

                                            <td>
                                                <span className={`${styles.status} ${claseEstado(incidencia.estado)}`}>
                                                    {incidencia.estado}
                                                </span>
                                            </td>

                                            <td>{incidencia.tecnico}</td>

                                            <td>
                                                <div className={styles.rowActions}>
                                                    <Link
                                                        href={`/tecnico/incidencias/detalle?id=${incidencia.id_incidencia}`}
                                                        className={styles.textLink}
                                                    >
                                                        Ver detalles
                                                    </Link>
                                                    <Link
                                                        href={`/tecnico/incidencias/historial?id_incidencia=${incidencia.id_incidencia}&desde=consultar`}
                                                        className={styles.textLink}
                                                    >
                                                        Ver historial
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <footer className={styles.footer}>
                    Sistema web de gestión de incidencias de TI · Kernix S.A.C.
                </footer>
            </main>
        </div>
    );
}
