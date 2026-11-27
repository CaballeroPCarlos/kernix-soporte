
"use client";

import {
    FormEvent,
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/Auth";
import styles from "@/styles/tecnico.module.css";
import Link from "next/link";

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
    diagnostico: string;
    solucion: string;
};

type Accion = "iniciar" | "actualizar" | "terminar";

export default function TecnicoPage() {
    const router = useRouter();
    const { usuario, cargando, cerrarSesion } = useAuth();

    const [incidencias, setIncidencias] = useState<Incidencia[]>([]);
    const [cargandoDatos, setCargandoDatos] = useState(true);
    const [error, setError] = useState("");
    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("Todos");
    const [guardando, setGuardando] = useState(false);

    const [incidenciaSeleccionada, setIncidenciaSeleccionada] =
        useState<Incidencia | null>(null);
    const [accion, setAccion] = useState<Accion>("actualizar");
    const [diagnostico, setDiagnostico] = useState("");
    const [motivoRegistro, setMotivoRegistro] = useState("");

    const [solucion, setSolucion] = useState("");
    const [estadoFinal, setEstadoFinal] = useState<"Resuelta" | "Cerrada">(
        "Resuelta",
    );

    const cargarIncidencias = useCallback(async () => {
        if (!usuario?.id_personal) return;

        setCargandoDatos(true);
        setError("");

        try {
            const respuesta = await fetch(
                `/api/tecnico/incidencias?id_personal=${usuario.id_personal}`,
                { cache: "no-store" },
            );

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.error || "No se pudieron cargar las incidencias.",
                );
            }

            setIncidencias(datos.incidencias);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Ocurrió un error al cargar las incidencias.",
            );
        } finally {
            setCargandoDatos(false);
        }
    }, [usuario?.id_personal]);

    useEffect(() => {
        if (cargando) return;

        if (!usuario) {
            router.replace("/");
            return;
        }

        if (usuario.rol !== "Técnico Responsable") {
            router.replace("/soporte");
            return;
        }

        void cargarIncidencias();
    }, [cargando, usuario, router, cargarIncidencias]);

    const incidenciasFiltradas = useMemo(() => {
        const termino = busqueda.trim().toLowerCase();

        return incidencias.filter((incidencia) => {
            const coincideBusqueda =
                !termino ||
                [
                    incidencia.codigo,
                    incidencia.titulo,
                    incidencia.descripcion,
                    incidencia.contacto.nombres,
                    incidencia.contacto.apellidos,
                    incidencia.categoria,
                ].some((valor) => valor.toLowerCase().includes(termino));

            const coincideEstado =
                filtroEstado === "Todos" || incidencia.estado === filtroEstado;

            return coincideBusqueda && coincideEstado;
        });
    }, [incidencias, busqueda, filtroEstado]);

    const estadisticas = useMemo(
        () => ({
            total: incidencias.length,
            asignadas: incidencias.filter((i) => i.estado === "Asignada").length,
            enProceso: incidencias.filter((i) => i.estado === "En proceso").length,
            resueltas: incidencias.filter((i) => i.estado === "Resuelta").length,
        }),
        [incidencias],
    );

    function abrirFormulario(
        incidencia: Incidencia,
        nuevaAccion: Accion,
    ) {
        setIncidenciaSeleccionada(incidencia);
        setAccion(nuevaAccion);
        setDiagnostico(incidencia.diagnostico ?? "");
        setSolucion(incidencia.solucion ?? "");
        setEstadoFinal("Resuelta");
        setMotivoRegistro("");
        setError("");
    }

    function cerrarFormulario() {
        if (guardando) return;

        setIncidenciaSeleccionada(null);
        setDiagnostico("");
        setSolucion("");
        setEstadoFinal("Resuelta");
        setMotivoRegistro("");
        setError("");
    }

    async function guardarActualizacion(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (!incidenciaSeleccionada || !usuario?.id_personal) return;

        const motivo = motivoRegistro.trim();

        if (!motivo) {
            setError("Debes indicar la razón de la actualización.");
            return;
        }

        if (accion === "actualizar" && !diagnostico.trim()) {
            setError(
                "Debes completar el diagnóstico para registrar una actualización.",
            );
            return;
        }

        if (accion === "terminar" && !solucion.trim()) {
            setError("Debes registrar la solución antes de terminar la incidencia.");
            return;
        }

        if (
            accion === "terminar" &&
            !window.confirm(
                `¿Confirmas que deseas finalizar la incidencia ${incidenciaSeleccionada.codigo} con el estado ${estadoFinal === "Resuelta" ? "Terminado" : "Cerrado"}?`,
            )
        ) {
            return;
        }

        setGuardando(true);
        setError("");

        try {
            const respuesta = await fetch("/api/tecnico/incidencias", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id_personal: usuario.id_personal,
                    id_incidencia: incidenciaSeleccionada.id_incidencia,
                    accion,
                    diagnostico: diagnostico.trim(),
                    solucion: solucion.trim(),
                    estado_final: estadoFinal,
                    motivo_registro: motivo,
                }),
            });

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(
                    datos.error || "No se pudo guardar la actualización.",
                );
            }

            setIncidenciaSeleccionada(null);
            setDiagnostico("");
            setSolucion("");
            setEstadoFinal("Resuelta");
            setMotivoRegistro("");
            setError("");

            await cargarIncidencias();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Ocurrió un error al guardar la actualización.",
            );
        } finally {
            setGuardando(false);
        }
    }

    function cerrarSesionActual() {
        cerrarSesion();
        router.replace("/");
    }

    if (cargando || !usuario || usuario.rol !== "Técnico Responsable") {
        return (
            <main className={styles.page}>
                <div className={styles.loading}>Cargando...</div>
            </main>
        );
    }

    const estadoFormulario =
        accion === "iniciar" || accion === "actualizar"
            ? "En proceso"
            : estadoFinal === "Resuelta"
                ? "Terminado"
                : "Cerrado";

    const tituloFormulario =
        accion === "iniciar"
            ? "Iniciar atención"
            : accion === "terminar"
                ? "Finalizar incidencia"
                : "Registrar actualización";

    return (
        <main className={styles.page}>
            <header className={styles.header}>
                <div>
                    <h1 className={styles.brand}>Kernix | Soporte TI</h1>
                    <p className={styles.subtitle}>Panel del técnico responsable</p>
                </div>

                <div className={styles.headerActions}>
                    <span className={styles.userName}>
                        {usuario.nombres} {usuario.apellidos}
                    </span>
                    <button
                        type="button"
                        className={styles.logoutButton}
                        onClick={cerrarSesionActual}
                    >
                        Cerrar sesión
                    </button>
                </div>
            </header>

            <section className={styles.main}>
                <div className={styles.pageHeading}>
                    <div>
                        <h2>Mis incidencias</h2>
                        <p>Consulta las incidencias asignadas y registra sus avances.</p>
                    </div>

                    <button
                        type="button"
                        className={styles.refreshButton}
                        onClick={() => void cargarIncidencias()}
                        disabled={cargandoDatos}
                    >
                        Actualizar lista
                    </button>

                    <Link
                        href="/tecnico/incidencias/consultar"
                        className={styles.actionCard}
                    >
                        <span className={styles.actionIcon}>⌕</span>
                        <span>
                            <strong>Consultar incidencias</strong>
                            <small>
                                Buscar incidencias registradas y revisar sus detalles e historial.
                            </small>
                        </span>
                        <span className={styles.arrow}>›</span>
                    </Link>

                </div>

                <section className={styles.stats}>
                    <article className={styles.statCard}>
                        <span>Total asignadas</span>
                        <strong>{estadisticas.total}</strong>
                    </article>
                    <article className={styles.statCard}>
                        <span>Asignadas</span>
                        <strong>{estadisticas.asignadas}</strong>
                    </article>
                    <article className={styles.statCard}>
                        <span>En proceso</span>
                        <strong>{estadisticas.enProceso}</strong>
                    </article>
                    <article className={styles.statCard}>
                        <span>Resueltas</span>
                        <strong>{estadisticas.resueltas}</strong>
                    </article>
                </section>

                <section className={styles.filters}>
                    <input
                        type="search"
                        value={busqueda}
                        onChange={(event) => setBusqueda(event.target.value)}
                        placeholder="Buscar por código, título, descripción o solicitante"
                        aria-label="Buscar incidencias"
                    />

                    <select
                        value={filtroEstado}
                        onChange={(event) => setFiltroEstado(event.target.value)}
                        aria-label="Filtrar por estado"
                    >
                        <option value="Todos">Todos los estados</option>
                        <option value="Asignada">Asignada</option>
                        <option value="En proceso">En proceso</option>
                        <option value="Resuelta">Resuelta</option>
                        <option value="Cerrada">Cerrada</option>
                    </select>
                </section>

                {error && !incidenciaSeleccionada && (
                    <p className={styles.errorMessage}>{error}</p>
                )}

                {cargandoDatos ? (
                    <p className={styles.emptyMessage}>Cargando incidencias...</p>
                ) : incidenciasFiltradas.length === 0 ? (
                    <p className={styles.emptyMessage}>
                        No se encontraron incidencias con esos criterios.
                    </p>
                ) : (
                    <section className={styles.incidentList}>
                        {incidenciasFiltradas.map((incidencia) => {
                            const nombreContacto =
                                `${incidencia.contacto.nombres} ${incidencia.contacto.apellidos}`.trim();

                            return (
                                <article
                                    className={styles.incidentCard}
                                    key={incidencia.id_incidencia}
                                >
                                    <div className={styles.cardHeading}>
                                        <div className={styles.titleGroup}>
                                            <span className={styles.incidentCode}>
                                                {incidencia.codigo}
                                            </span>
                                            <h3>{incidencia.titulo}</h3>
                                        </div>

                                        <span
                                            className={`${styles.status} ${styles[
                                                `status${incidencia.estado.replace(/\s/g, "")}` as
                                                | "statusAsignada"
                                                | "statusEnproceso"
                                                | "statusResuelta"
                                                | "statusCerrada"
                                            ] ?? ""
                                                }`}
                                        >
                                            {incidencia.estado}
                                        </span>
                                    </div>

                                    <p className={styles.description}>
                                        {incidencia.descripcion}
                                    </p>

                                    <div className={styles.metadata}>
                                        <span>
                                            <strong>Solicitante:</strong> {nombreContacto || "Sin nombre"}
                                        </span>
                                        <span>
                                            <strong>Contacto:</strong>{" "}
                                            {[
                                                incidencia.contacto.telefono,
                                                incidencia.contacto.correo,
                                            ]
                                                .filter(Boolean)
                                                .join(" · ") || "Sin datos de contacto"}
                                        </span>
                                        <span>
                                            <strong>Categoría:</strong> {incidencia.categoria}
                                        </span>
                                        <span>
                                            <strong>Prioridad:</strong> {incidencia.prioridad}
                                        </span>
                                        <span>
                                            <strong>Creada:</strong>{" "}
                                            {new Date(incidencia.fecha_creacion).toLocaleDateString(
                                                "es-PE",
                                            )}
                                        </span>
                                    </div>

                                    {incidencia.diagnostico && (
                                        <p className={styles.diagnosis}>
                                            <strong>Último diagnóstico:</strong>{" "}
                                            {incidencia.diagnostico}
                                        </p>
                                    )}

                                    {incidencia.solucion && (
                                        <p className={styles.diagnosis}>
                                            <strong>Solución registrada:</strong>{" "}
                                            {incidencia.solucion}
                                        </p>
                                    )}

                                    {incidencia.estado === "Asignada" && (
                                        <div className={styles.cardActions}>
                                            <button
                                                type="button"
                                                className={styles.primaryButton}
                                                onClick={() => abrirFormulario(incidencia, "iniciar")}
                                            >
                                                Iniciar atención
                                            </button>
                                        </div>
                                    )}

                                    {incidencia.estado === "En proceso" && (
                                        <div className={styles.cardActions}>
                                            <button
                                                type="button"
                                                className={styles.secondaryButton}
                                                onClick={() =>
                                                    abrirFormulario(incidencia, "actualizar")
                                                }
                                            >
                                                Registrar actualización
                                            </button>

                                            <button
                                                type="button"
                                                className={styles.resolveButton}
                                                onClick={() => abrirFormulario(incidencia, "terminar")}
                                            >
                                                Terminar incidencia
                                            </button>
                                        </div>
                                    )}

                                    <div className={styles.cardActions}>
                                        <Link
                                            href={`/tecnico/incidencias/historial?id_incidencia=${incidencia.id_incidencia}`}
                                            className={styles.resolveButton}
                                        >
                                            Ver historial
                                        </Link>
                                    </div>

                                </article>
                            );
                        })}
                    </section>
                )}
            </section>

            {incidenciaSeleccionada && (
                <div
                    className={styles.modalBackdrop}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) cerrarFormulario();
                    }}
                >
                    <section
                        className={styles.modal}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="modalTitle"
                    >
                        <div className={styles.modalHeader}>
                            <div>
                                <h2 id="modalTitle">{tituloFormulario}</h2>
                                <p>
                                    {incidenciaSeleccionada.codigo} ·{" "}
                                    {incidenciaSeleccionada.titulo}
                                </p>
                            </div>

                            <button
                                type="button"
                                className={styles.closeButton}
                                onClick={cerrarFormulario}
                                disabled={guardando}
                                aria-label="Cerrar formulario"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={guardarActualizacion} className={styles.form}>
                            <label>Estado de la incidencia</label>

                            {accion === "terminar" ? (
                                <>
                                    <select
                                        value={estadoFinal}
                                        onChange={(event) =>
                                            setEstadoFinal(event.target.value as "Resuelta" | "Cerrada")
                                        }
                                        disabled={guardando}
                                    >
                                        <option value="Resuelta">Terminado</option>
                                        <option value="Cerrada">Cerrado</option>
                                    </select>

                                    <p className={styles.fieldHint}>
                                        Selecciona el estado final de la incidencia.
                                    </p>
                                </>
                            ) : (
                                <>
                                    <div className={styles.fixedStatus}>{estadoFormulario}</div>
                                    <p className={styles.fieldHint}>
                                        El estado se determina según la acción seleccionada.
                                    </p>
                                </>
                            )}

                            {accion === "terminar" ? (
                                <>
                                    <label htmlFor="solucion">
                                        Solución {estadoFinal === "Resuelta" && (<span className={styles.required}>*</span>)}
                                    </label>

                                    <textarea
                                        id="solucion"
                                        rows={4}
                                        value={solucion}
                                        onChange={(event) => setSolucion(event.target.value)}
                                        placeholder="Describe la solución aplicada y las acciones realizadas..."
                                        required={estadoFinal === "Resuelta"}
                                        disabled={guardando}
                                    />

                                    <p className={styles.fieldHint}>
                                        La solución se guardará en el campo Solución del historial.
                                    </p>
                                </>
                            ) : (
                                <>
                                    <label htmlFor="diagnostico">
                                        Diagnóstico{" "}
                                        {accion === "actualizar" && (
                                            <span className={styles.required}>*</span>
                                        )}
                                    </label>

                                    <textarea
                                        id="diagnostico"
                                        rows={4}
                                        value={diagnostico}
                                        onChange={(event) => setDiagnostico(event.target.value)}
                                        placeholder="Describe el diagnóstico técnico..."
                                        required={accion === "actualizar"}
                                        disabled={guardando}
                                    />

                                    <p className={styles.fieldHint}>
                                        {accion === "actualizar"
                                            ? "Debes indicar el diagnóstico para registrar la actualización."
                                            : "Registra el diagnóstico inicial de la incidencia."}
                                    </p>
                                </>
                            )}

                            <label htmlFor="motivo">
                                Razón de actualización <span className={styles.required}>*</span>
                            </label>
                            <textarea
                                id="motivo"
                                rows={4}
                                value={motivoRegistro}
                                onChange={(event) => setMotivoRegistro(event.target.value)}
                                placeholder="¿Qué actividad, avance o situación motivó esta actualización?"
                                required
                            />
                            <p className={styles.fieldHint}>
                                La razón es obligatoria en cada registro.
                            </p>

                            {error && <p className={styles.errorMessage}>{error}</p>}

                            <div className={styles.formActions}>
                                <button
                                    type="button"
                                    className={styles.cancelButton}
                                    onClick={cerrarFormulario}
                                    disabled={guardando}
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    className={
                                        accion === "terminar"
                                            ? styles.resolveButton
                                            : styles.primaryButton
                                    }
                                    disabled={guardando}
                                >
                                    {guardando
                                        ? "Guardando..."
                                        : accion === "iniciar"
                                            ? "Confirmar inicio"
                                            : accion === "terminar"
                                                ? estadoFinal === "Resuelta"
                                                    ? "Terminar incidencia"
                                                    : "Cerrar incidencia"
                                                : "Registrar actualización"}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
        </main>
    );
}
