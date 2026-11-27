"use client";

import {
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
} from "recharts";

import type { Indicador } from "./types";

type Props = {
    titulo: string;
    descripcion: string;
    datos: Indicador[];
};

const COLORES = [
    "#0d6efd",
    "#fd7e14",
    "#198754",
    "#6c757d",
    "#6610f2",
    "#20c997",
    "#dc3545",
];

export default function GraficoDistribucion({
    titulo,
    descripcion,
    datos,
}: Props) {
    const datosValidos = datos.filter((item) => item.cantidad > 0);

    return (
        <article className="chartPanel">
            <div className="chartHeader">
                <div>
                    <h2>{titulo}</h2>
                    <p>{descripcion}</p>
                </div>
            </div>

            {datosValidos.length === 0 ? (
                <div className="chartEmpty">
                    No hay datos disponibles.
                </div>
            ) : (
                <div className="chartCanvas">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={datosValidos}
                                dataKey="cantidad"
                                nameKey="nombre"
                                cx="50%"
                                cy="48%"
                                innerRadius={65}
                                outerRadius={105}
                                paddingAngle={3}
                                label={({ percent }) =>
                                    `${((percent ?? 0) * 100).toFixed(1)}%`
                                }
                            >
                                {datosValidos.map((item, index) => (
                                    <Cell
                                        key={item.nombre}
                                        fill={COLORES[index % COLORES.length]}
                                    />
                                ))}
                            </Pie>

                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            )}
        </article>
    );
}