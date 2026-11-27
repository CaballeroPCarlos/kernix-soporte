"use client";

import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import type { Indicador } from "./types";

type Props = {
    titulo: string;
    descripcion: string;
    datos: Indicador[];
    horizontal?: boolean;
};

export default function GraficoBarras({
    titulo,
    descripcion,
    datos,
    horizontal = false,
}: Props) {
    return (
        <article className="chartPanel">
            <div className="chartHeader">
                <div>
                    <h2>{titulo}</h2>
                    <p>{descripcion}</p>
                </div>
            </div>

            {datos.length === 0 ? (
                <div className="chartEmpty">
                    No hay datos disponibles.
                </div>
            ) : (
                <div className="chartCanvas">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={datos}
                            layout={horizontal ? "vertical" : "horizontal"}
                            margin={{
                                top: 10,
                                right: 15,
                                left: horizontal ? 20 : 0,
                                bottom: 5,
                            }}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={!horizontal}
                                horizontal={horizontal}
                            />

                            {horizontal ? (
                                <>
                                    <XAxis
                                        type="number"
                                        allowDecimals={false}
                                    />
                                    <YAxis
                                        type="category"
                                        dataKey="nombre"
                                        width={110}
                                        tick={{ fontSize: 11 }}
                                    />
                                </>
                            ) : (
                                <>
                                    <XAxis
                                        dataKey="nombre"
                                        interval={0}
                                        tick={{ fontSize: 11 }}
                                    />
                                    <YAxis allowDecimals={false} />
                                </>
                            )}

                            <Tooltip />

                            <Bar
                                dataKey="cantidad"
                                name="Incidencias"
                                radius={[5, 5, 0, 0]}
                            >
                                {datos.map((item, index) => (
                                    <Cell
                                        key={item.nombre}
                                        fill={
                                            index === 0
                                                ? "#0d6efd"
                                                : "#6c9ce8"
                                        }
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}
        </article>
    );
}