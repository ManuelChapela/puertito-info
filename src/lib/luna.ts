/* Fases de la luna calculadas aquí en vez de pedirlas a una API: son
   astronomía pura, no dependen del sitio ni del tiempo, y una llamada de red
   menos es una cosa menos que se puede caer con la tele encendida.

   El algoritmo es el capítulo 49 de "Astronomical Algorithms" (Meeus): da el
   instante de cada luna nueva y llena con error de minutos. Se omiten las
   correcciones planetarias finales del capítulo, que valen menos de un minuto
   y no cambian nada de lo que se ve en pantalla. */

const SINODICO = 29.530588861; // días de lunación media
const JD_EPOCH = 2440587.5; // día juliano de 1970-01-01T00:00Z

const sin = (grados: number) => Math.sin((grados * Math.PI) / 180);

/* Cada término es [coeficiente, potencia de E, múltiplos de (M', M, F, Omega)].
   Las dos listas de Meeus solo se diferencian en los tres primeros
   coeficientes, así que compartimos la tabla y cambiamos esos. */
type Termino = [number, number, number, number, number, number];

const TERMINOS: Termino[] = [
	[-0.4072, 0, 1, 0, 0, 0], // el coeficiente real se sustituye según la fase
	[0.17241, 1, 0, 1, 0, 0],
	[0.01608, 0, 2, 0, 0, 0],
	[0.01039, 0, 0, 0, 2, 0],
	[0.00739, 1, 1, -1, 0, 0],
	[-0.00514, 1, 1, 1, 0, 0],
	[0.00208, 2, 0, 2, 0, 0],
	[-0.00111, 0, 1, 0, -2, 0],
	[-0.00057, 0, 1, 0, 2, 0],
	[0.00056, 1, 2, 1, 0, 0],
	[-0.00042, 0, 3, 0, 0, 0],
	[0.00042, 1, 0, 1, 2, 0],
	[0.00038, 1, 0, 1, -2, 0],
	[-0.00024, 1, 2, -1, 0, 0],
	[-0.00017, 0, 0, 0, 0, 1],
	[-0.00007, 0, 1, 2, 0, 0],
	[0.00004, 0, 2, 0, -2, 0],
	[0.00004, 0, 0, 3, 0, 0],
	[0.00003, 0, 1, 1, -2, 0],
	[0.00003, 0, 2, 0, 2, 0],
	[-0.00003, 0, 1, 1, 2, 0],
	[0.00003, 0, 1, -1, 2, 0],
	[-0.00002, 0, 1, -1, -2, 0],
	[-0.00002, 0, 3, 1, 0, 0],
	[0.00002, 0, 4, 0, 0, 0],
];

// Los tres primeros coeficientes, distintos para nueva y llena.
const CABECERA_NUEVA = [-0.4072, 0.17241, 0.01608];
const CABECERA_LLENA = [-0.40614, 0.17302, 0.01614];

/**
 * Instante de la lunación número `k`. Los enteros son lunas nuevas y los
 * enteros + 0.5 son llenas, contando desde la nueva del 6 de enero de 2000.
 */
function instanteDeLunacion(k: number): Date {
	const T = k / 1236.85;
	const T2 = T * T;
	const T3 = T2 * T;
	const T4 = T3 * T;

	let jde =
		2451550.09766 + SINODICO * k + 0.00015437 * T2 - 0.00000015 * T3 + 0.00000000073 * T4;

	const E = 1 - 0.002516 * T - 0.0000074 * T2;
	const M = 2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3;
	const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4;
	const F = 160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4;
	const Omega = 124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3;

	const esLlena = Math.abs(k % 1) === 0.5;
	const cabecera = esLlena ? CABECERA_LLENA : CABECERA_NUEVA;

	TERMINOS.forEach(([coef, potenciaE, nMp, nM, nF, nOmega], i) => {
		const c = i < cabecera.length ? cabecera[i] : coef;
		const angulo = nMp * Mp + nM * M + nF * F + nOmega * Omega;
		jde += c * Math.pow(E, potenciaE) * sin(angulo);
	});

	return new Date((jde - JD_EPOCH) * 86_400_000);
}

/** Lunación aproximada de una fecha, para arrancar la búsqueda cerca. */
function lunacionAproximada(fecha: Date): number {
	const anho = fecha.getUTCFullYear();
	const inicioAnho = Date.UTC(anho, 0, 1);
	const finAnho = Date.UTC(anho + 1, 0, 1);
	const fraccion = (fecha.getTime() - inicioAnho) / (finAnho - inicioAnho);
	return (anho + fraccion - 2000) * 12.3685;
}

/** Primera luna nueva (o llena) posterior a `desde`. */
function proximaFase(desde: Date, esLlena: boolean): Date {
	// Empezamos un par de lunaciones antes y avanzamos: así da igual que la
	// aproximación se quede corta o larga.
	let k = Math.floor(lunacionAproximada(desde)) - 2 + (esLlena ? 0.5 : 0);
	for (let intento = 0; intento < 8; intento += 1, k += 1) {
		const instante = instanteDeLunacion(k);
		if (instante > desde) return instante;
	}
	return instanteDeLunacion(k);
}

const NOMBRES = [
	'Luna nueva',
	'Luna creciente',
	'Cuarto creciente',
	'Creciente gibosa',
	'Luna llena',
	'Menguante gibosa',
	'Cuarto menguante',
	'Luna menguante',
];

export interface Luna {
	/** 0 = nueva, 0.25 = cuarto creciente, 0.5 = llena, 0.75 = cuarto menguante. */
	fase: number;
	/** Porcentaje de disco iluminado, 0–100. */
	iluminacion: number;
	nombre: string;
	proximaLlena: Date;
	proximaNueva: Date;
}

/* Una llena que fue esta mañana sigue siendo la noticia: la luna se ve llena
   toda la noche. Sin este margen la pantalla diría "Luna llena, 99% iluminada"
   y justo al lado "próxima llena en 29 días", que leído de golpe se contradice.
   Doce horas es lo que tarda en notarse que ya está menguando. */
const MARGEN_RECIENTE = 12 * 3600 * 1000;

export function calcularLuna(ahora: Date): Luna {
	const desde = new Date(ahora.getTime() - MARGEN_RECIENTE);
	const proximaNueva = proximaFase(desde, false);
	const proximaLlena = proximaFase(desde, true);

	// La edad se mide desde la nueva anterior, que es la próxima menos una
	// lunación (la duración real varía poco y aquí basta para la fase).
	const ultimaNueva = new Date(proximaNueva.getTime() - SINODICO * 86_400_000);
	const edadDias = (ahora.getTime() - ultimaNueva.getTime()) / 86_400_000;
	const fase = ((edadDias / SINODICO) % 1 + 1) % 1;

	return {
		fase,
		iluminacion: Math.round(((1 - Math.cos(2 * Math.PI * fase)) / 2) * 100),
		// Ocho sectores de 45°: el nombre cambia en el punto medio de cada uno.
		nombre: NOMBRES[Math.round(fase * 8) % 8],
		proximaLlena,
		proximaNueva,
	};
}
