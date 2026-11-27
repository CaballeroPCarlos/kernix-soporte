"use client";

import type { OpcionesIndicadores } from "./types";

type Filtros = {
    desde: string;
    hasta: string;
    tipo: "creadas" | "estados";
    agrupacion: "diaria" | "semanal" | "mensual";
    estado: string;
    categoria: string;
    prioridad: string;
    tecnico: string;
};

type Props = {
    filtros: Filtros;
    opciones: OpcionesIndicadores;
    onChange: (campo: keyof Filtros, valor: string) => void;
    onLimpiar: () => void;
};

export default function FiltrosIndicadores({
    filtros,
    opciones,
    onChange,
    onLimpiar,
}: Props) {
    return (
        <section className="filterPanel">
            <div className="filterHeader">
                <div>
                    <h2>Filtros de consulta</h2>
                    <p>Personaliza los datos que se muestran en el tablero.</p>
                </div>

                <button type="button" onClick={onLimpiar}>
                    Restablecer
                </button>
            </div>

            <div className="filterGrid">
                <label>
                    Desde
                    <input
                        type="date"
                        value={filtros.desde}
                        max={filtros.hasta}
                        onChange={(e) =>
                            onChange("desde", e.target.value)
                        }
                    />
                </label>

                <label>
                    Hasta
                    <input
                        type="date"
                        value={filtros.hasta}
                        min={filtros.desde}
                        onChange={(e) =>
                            onChange("hasta", e.target.value)
                        }
                    />
                </label>

                <label>
                    Tipo de análisis
                    <select
                        value={filtros.tipo}
                        onChange={(e) =>
                            onChange("tipo", e.target.value)
                        }
                    >
                        <option value="creadas">
                            Incidencias registradas
                        </option>
                        <option value="estados">
                            Movimientos por estado
                        </option>
                    </select>
                </label>

                <label>
                    Agrupación
                    <select
                        value={filtros.agrupacion}
                        onChange={(e) =>
                            onChange("agrupacion", e.target.value)
                        }
                    >
                        <option value="diaria">Diaria</option>
                        <option value="semanal">Semanal</option>
                        <option value="mensual">Mensual</option>
                    </select>
                </label>

                <label>
                    Estado
                    <select
                        value={filtros.estado}
                        onChange={(e) =>
                            onChange("estado", e.target.value)
                        }
                    >
                        <option value="todos">Todos</option>
                        {opciones.estados.map((estado) => (
                            <option key={estado} value={estado}>
                                {estado}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    Categoría
                    <select
                        value={filtros.categoria}
                        onChange={(e) =>
                            onChange("categoria", e.target.value)
                        }
                    >
                        <option value="todas">Todas</option>
                        {opciones.categorias.map((categoria) => (
                            <option key={categoria} value={categoria}>
                                {categoria}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    Prioridad
                    <select
                        value={filtros.prioridad}
                        onChange={(e) =>
                            onChange("prioridad", e.target.value)
                        }
                    >
                        <option value="todas">Todas</option>
                        {opciones.prioridades.map((prioridad) => (
                            <option key={prioridad} value={prioridad}>
                                {prioridad}
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    Técnico responsable
                    <select
                        value={filtros.tecnico}
                        onChange={(e) =>
                            onChange("tecnico", e.target.value)
                        }
                    >
                        <option value="todos">Todos</option>
                        {opciones.tecnicos.map((tecnico) => (
                            <option
                                key={tecnico.id}
                                value={String(tecnico.id)}
                            >
                                {tecnico.nombre}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
        </section>
    );
}