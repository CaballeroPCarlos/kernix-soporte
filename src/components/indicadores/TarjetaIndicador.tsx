"use client";

type Props = {
    titulo: string;
    valor: number;
    descripcion: string;
    simbolo: string;
    color: string;
};

export default function TarjetaIndicador({
    titulo,
    valor,
    descripcion,
    simbolo,
    color,
}: Props) {
    return (
        <article className="indicatorCard">
            <div className="indicatorHeading">
                <span>{titulo}</span>
                <span
                    className="indicatorIcon"
                    style={{ color }}
                    aria-hidden="true"
                >
                    {simbolo}
                </span>
            </div>

            <strong className="indicatorValue">
                {valor.toLocaleString("es-PE")}
            </strong>

            <span className="indicatorDescription">
                {descripcion}
            </span>
        </article>
    );
}