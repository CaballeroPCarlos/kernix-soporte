"use client";

import {
    CartesianGrid,
    Legend,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import type { PuntoTemporal } from "./types";

type Props = {
    datos: PuntoTemporal[];
    tipo: "creadas" | "estados";
};

export default function GraficoTemporal({
    datos,
    tipo,
}: Props) {
    const claves =
        tipo === "creadas"
            ? ["total"]
            : ["asignadas", "enProceso", "resueltas", "cerradas"];

    const colores: Record<string, string> = {
        total: "#0d6efd",
        asignadas: "#0d6efd",
        enProceso: "#fd7e14",
        resueltas: "#198754",
        cerradas: "#6c757d",
    };

    const nombres: Record<string, string> = {
        total: "Incidencias registradas",
        asignadas: "Asignadas",
        enProceso: "En proceso",
        resueltas: "Resueltas",
        cerradas: "Cerradas",
    };

    return (
        <article className="chartPanel">
            <div className="chartHeader">
                <div>
                    <h2>
                        {tipo === "creadas"
                            ? "Incidencias registradas en el tiempo"
                            : "Evolución de los estados"}
                    </h2>

                    <p>
                        {tipo === "creadas"
                            ? "Cantidad de incidencias según su fecha de creación."
                            : "Cantidad de cambios de estado registrados en el historial."}
                    </p>
                </div>
            </div>

            {datos.length === 0 ? (
                <div className="chartEmpty">
                    No hay datos para el periodo seleccionado.
                </div>
            ) : (
                <div className="chartCanvas">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                            data={datos}
                            margin={{
                                top: 10,
                                right: 15,
                                left: 0,
                                bottom: 5,
                            }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                            />

                            <XAxis
                                dataKey="etiqueta"
                                tick={{ fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                            />

                            <YAxis
                                allowDecimals={false}
                                tick={{ fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                            />

                            <Tooltip />

                            <Legend />

                            {claves.map((clave) => (
                                <Line
                                    key={clave}
                                    type="monotone"
                                    dataKey={clave}
                                    name={nombres[clave]}
                                    stroke={colores[clave]}
                                    strokeWidth={2.5}
                                    dot={{ r: 3 }}
                                    activeDot={{ r: 5 }}
                                />
                            ))}
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            )}
        </article>
    );
}