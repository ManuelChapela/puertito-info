/* Una sola función que trae todo lo que muestra la pantalla. Se usa Open-Meteo
   porque no pide clave de API: la tele arranca y funciona, sin secretos que
   configurar en Vercel ni que caduquen.

   Dos endpoints distintos: el de previsión (cielo, temperatura, viento, sol) y
   el marino (altura del mar, de donde salimos con las preamares). Van en
   paralelo y por separado, así que si el marino falla se sigue viendo el
   tiempo. La luna no se pide a nadie, se calcula (ver luna.ts). */

import { aDiaCorto, aFechaLarga, aHora, desdeIso } from './fechas';
import { calcularLuna, type Luna } from './luna';
import { calcularMarea, type Marea } from './marea';
import { estadoDelCielo, fuerzaDelViento, rumbo, type Estado } from './meteo';

/* Los tipos que nacen en otros módulos se reexportan para que los componentes
   tengan una sola puerta de entrada: todo lo que pinta la pantalla se importa
   de aquí. */
export type { Luna } from './luna';
export type { Extremo, Marea, TipoMarea } from './marea';
export type { Estado } from './meteo';

/** Puerto de Arcade, en la ría de Vigo. */
const LATITUD = 42.3415;
const LONGITUD = -8.5945;
const ZONA = 'Europe/Madrid';

/** Si una API tarda más que esto, mejor una pantalla incompleta que en blanco. */
const ESPERA_MAXIMA = 8000;

export interface Ahora {
	hora: string;
	fecha: string;
	temperatura: number | null;
	sensacion: number | null;
	humedad: number | null;
	estado: Estado;
}

export interface Dia {
	dia: string;
	maxima: number | null;
	minima: number | null;
	lluvia: number | null;
	estado: Estado;
}

export interface Viento {
	velocidad: number | null;
	racha: number | null;
	direccion: number | null;
	rumbo: string;
	fuerza: string;
}

export interface Evento {
	etiqueta: string;
	hora: string;
	icono: string;
}

export interface Sol {
	/** El primer amanecer o atardecer que queda por llegar. */
	proximo: Evento;
	/** Los siguientes, para no repetir en la lista lo que ya está arriba. */
	otros: Evento[];
}

export interface Datos {
	ahora: Ahora | null;
	dias: Dia[];
	viento: Viento | null;
	marea: Marea | null;
	luna: Luna;
	sol: Sol | null;
	/** Qué se ha podido traer y qué no, para avisar en pantalla. */
	fallos: string[];
}

async function pedirJson(url: string): Promise<any> {
	const respuesta = await fetch(url, { signal: AbortSignal.timeout(ESPERA_MAXIMA) });
	if (!respuesta.ok) throw new Error(`${respuesta.status} ${respuesta.statusText}`);
	return respuesta.json();
}

function urlPrevision(): string {
	const parametros = new URLSearchParams({
		latitude: String(LATITUD),
		longitude: String(LONGITUD),
		current: [
			'temperature_2m',
			'apparent_temperature',
			'relative_humidity_2m',
			'weather_code',
			'is_day',
			'wind_speed_10m',
			'wind_gusts_10m',
			'wind_direction_10m',
		].join(','),
		daily: [
			'weather_code',
			'temperature_2m_max',
			'temperature_2m_min',
			'precipitation_probability_max',
			'sunrise',
			'sunset',
		].join(','),
		timezone: ZONA,
		// Hoy más los cuatro días siguientes, más el amanecer de mañana.
		forecast_days: '5',
	});
	return `https://api.open-meteo.com/v1/forecast?${parametros}`;
}

function urlMarina(): string {
	const parametros = new URLSearchParams({
		latitude: String(LATITUD),
		longitude: String(LONGITUD),
		hourly: 'sea_level_height_msl',
		timezone: ZONA,
		// Tres días, no dos: la serie empieza a las 00:00 de hoy, así que a las
		// once de la noche quedan menos de 24 h por delante y con dos días se
		// caía la cuarta marea.
		forecast_days: '3',
	});
	return `https://marine-api.open-meteo.com/v1/marine?${parametros}`;
}

export async function traerDatos(): Promise<Datos> {
	const [prevision, marina] = await Promise.allSettled([
		pedirJson(urlPrevision()),
		pedirJson(urlMarina()),
	]);

	const fallos: string[] = [];
	if (prevision.status === 'rejected') fallos.push('previsión');
	if (marina.status === 'rejected') fallos.push('marea');

	const p = prevision.status === 'fulfilled' ? prevision.value : null;
	const actual = p?.current;
	const diario = p?.daily;

	// La hora de referencia sale de la API, no del reloj del servidor: viene ya
	// en horario de Arcade y así el cálculo de mareas y la pantalla coinciden.
	const relojAhora = actual?.time ? desdeIso(actual.time) : null;

	const ahora: Ahora | null = actual
		? {
				hora: aHora(relojAhora!),
				fecha: aFechaLarga(relojAhora!),
				temperatura: redondear(actual.temperature_2m),
				sensacion: redondear(actual.apparent_temperature),
				humedad: redondear(actual.relative_humidity_2m),
				estado: estadoDelCielo(actual.weather_code, actual.is_day === 1),
			}
		: null;

	const dias: Dia[] = diario?.time
		? diario.time.slice(0, 5).map((fecha: string, i: number) => ({
				dia: i === 0 ? 'Hoy' : aDiaCorto(desdeIso(fecha)),
				maxima: redondear(diario.temperature_2m_max?.[i]),
				minima: redondear(diario.temperature_2m_min?.[i]),
				lluvia: redondear(diario.precipitation_probability_max?.[i]),
				estado: estadoDelCielo(diario.weather_code?.[i]),
			}))
		: [];

	const viento: Viento | null = actual
		? {
				velocidad: redondear(actual.wind_speed_10m),
				racha: redondear(actual.wind_gusts_10m),
				direccion: actual.wind_direction_10m ?? null,
				rumbo: rumbo(actual.wind_direction_10m),
				fuerza: fuerzaDelViento(actual.wind_speed_10m),
			}
		: null;

	const sol: Sol | null =
		diario?.sunrise?.[0] && diario?.sunset?.[0] && relojAhora !== null
			? construirSol(relojAhora, diario.sunrise, diario.sunset)
			: null;

	const h = marina.status === 'fulfilled' ? marina.value?.hourly : null;
	const marea =
		h?.time && h?.sea_level_height_msl && relojAhora !== null
			? calcularMarea(h.time, h.sea_level_height_msl, relojAhora)
			: null;
	// Solo se avisa si falló el mar. Cuando lo que se ha caído es la previsión no
	// hay hora de referencia y la marea no se puede calcular, pero la culpa no es
	// suya y no tiene sentido señalarla dos veces.
	if (h && relojAhora !== null && !marea) fallos.push('marea');

	return {
		ahora,
		dias,
		viento,
		marea,
		// La luna sí depende del instante real, no de la hora de reloj.
		luna: calcularLuna(new Date()),
		sol,
		fallos,
	};
}

function redondear(valor: unknown): number | null {
	return typeof valor === 'number' ? Math.round(valor) : null;
}

/* De día apetece saber a qué hora anochece y de noche a qué hora amanece. En vez
   de enseñar siempre el amanecer y el atardecer de hoy —que a las once de la
   noche ya no sirven de nada— se ordenan los cuatro sucesos de hoy y mañana y se
   cogen los dos que quedan por llegar. */
function construirSol(reloj: number, amaneceres: string[], atardeceres: string[]): Sol {
	const sucesos: { reloj: number; tipo: 'amanecer' | 'atardecer'; dia: number }[] = [];
	for (let dia = 0; dia < 2; dia += 1) {
		if (amaneceres[dia]) sucesos.push({ reloj: desdeIso(amaneceres[dia]), tipo: 'amanecer', dia });
		if (atardeceres[dia]) sucesos.push({ reloj: desdeIso(atardeceres[dia]), tipo: 'atardecer', dia });
	}
	sucesos.sort((a, b) => a.reloj - b.reloj);

	const proximos: Evento[] = sucesos
		.filter((s) => s.reloj > reloj)
		.slice(0, 2)
		.map((s) => ({
			etiqueta: `${s.tipo === 'amanecer' ? 'Amanece' : 'Anochece'}${s.dia > 0 ? ' mañana' : ''}`,
			hora: aHora(s.reloj),
			icono: s.tipo,
		}));

	// Solo pasaría si la API devolviera un único día ya consumido.
	if (proximos.length === 0) {
		return {
			proximo: { etiqueta: 'Amanece', hora: aHora(desdeIso(amaneceres[0])), icono: 'amanecer' },
			otros: [],
		};
	}

	return { proximo: proximos[0], otros: proximos.slice(1) };
}
