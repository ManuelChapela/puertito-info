/* Open-Meteo Marine da la altura del mar hora a hora, no las preamares. Aquí
   se buscan los máximos y mínimos de esa serie.

   Con puntos cada hora, quedarse con la hora del máximo daría un error de hasta
   media hora, que en una tabla de mareas se nota. Como la curva es casi una
   sinusoide, se ajusta una parábola a los tres puntos alrededor del extremo y
   se toma su vértice: el error baja a un par de minutos. */

import { aHora, desdeIso } from './fechas';

export type TipoMarea = 'preamar' | 'bajamar';

export interface Extremo {
	tipo: TipoMarea;
	/** Hora de reloj de Arcade (ver fechas.ts). */
	reloj: number;
	hora: string;
	/** Altura sobre el nivel medio, en metros. */
	altura: number;
}

export interface Marea {
	/** "Preamar" cuando estamos encima de un extremo, si no "Subiendo"/"Bajando". */
	estado: string;
	subiendo: boolean;
	/** Altura interpolada ahora mismo, en metros. */
	alturaActual: number | null;
	proximos: Extremo[];
}

/** Vértice de la parábola que pasa por (-1, a), (0, b), (1, c). */
function vertice(a: number, b: number, c: number): { desplazamiento: number; valor: number } {
	const curvatura = a - 2 * b + c;
	// Tres puntos alineados no tienen vértice; no debería pasar en una marea,
	// pero si pasa nos quedamos con el punto central.
	if (curvatura === 0) return { desplazamiento: 0, valor: b };
	const desplazamiento = (a - c) / (2 * curvatura);
	return { desplazamiento, valor: b - ((a - c) * (a - c)) / (8 * curvatura) };
}

/** Interpola la altura del mar a una hora cualquiera de la serie. */
function alturaEn(horas: number[], alturas: number[], reloj: number): number | null {
	for (let i = 0; i < horas.length - 1; i += 1) {
		if (reloj >= horas[i] && reloj <= horas[i + 1]) {
			const t = (reloj - horas[i]) / (horas[i + 1] - horas[i]);
			return alturas[i] + t * (alturas[i + 1] - alturas[i]);
		}
	}
	return null;
}

export function calcularMarea(
	tiempos: string[],
	alturas: (number | null)[],
	ahora: number,
	cuantos = 4,
): Marea | null {
	// Un hueco en la serie rompe la interpolación; recortamos en el primero.
	const corte = alturas.findIndex((v) => v === null || v === undefined);
	const fin = corte === -1 ? alturas.length : corte;
	if (fin < 3) return null;

	const horas = tiempos.slice(0, fin).map(desdeIso);
	const nivel = alturas.slice(0, fin) as number[];
	const PASO = 3_600_000; // la serie es horaria

	const extremos: Extremo[] = [];
	for (let i = 1; i < fin - 1; i += 1) {
		const esMaximo = nivel[i] >= nivel[i - 1] && nivel[i] >= nivel[i + 1];
		const esMinimo = nivel[i] <= nivel[i - 1] && nivel[i] <= nivel[i + 1];
		if (!esMaximo && !esMinimo) continue;

		const { desplazamiento, valor } = vertice(nivel[i - 1], nivel[i], nivel[i + 1]);
		const reloj = Math.round((horas[i] + desplazamiento * PASO) / 60_000) * 60_000;
		extremos.push({
			tipo: esMaximo ? 'preamar' : 'bajamar',
			reloj,
			hora: aHora(reloj),
			altura: Math.round(valor * 100) / 100,
		});
	}

	const proximos = extremos.filter((e) => e.reloj >= ahora).slice(0, cuantos);
	if (proximos.length === 0) return null;

	const subiendo = proximos[0].tipo === 'preamar';
	// Media hora antes o después de la pleamar el agua está prácticamente
	// parada: ahí interesa más el nombre del extremo que "subiendo"/"bajando".
	const anterior = extremos.filter((e) => e.reloj < ahora).at(-1);
	const cercano = [anterior, proximos[0]].find(
		(e) => e && Math.abs(e.reloj - ahora) <= 30 * 60_000,
	);

	return {
		estado: cercano
			? cercano.tipo === 'preamar'
				? 'Preamar'
				: 'Bajamar'
			: subiendo
				? 'Subiendo'
				: 'Bajando',
		subiendo,
		alturaActual: alturaEn(horas, nivel, ahora),
		proximos,
	};
}
