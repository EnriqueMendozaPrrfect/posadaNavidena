import { IDIOMAS, type Idioma } from "./idiomas";

// Todo lo que el público puede enviar. El servidor solo acepta estos ids,
// así nadie puede mandar texto libre a la pantalla.

export type Tipo = "frase" | "reaccion" | "bandera";

export interface Item {
  id: string;
  tipo: Tipo;
  /** Lo que se dibuja en pantalla (texto de la frase o emoji). */
  contenido: string;
  /** Nombre visible en el celular (solo banderas). */
  nombre?: string;
}

// Las 8 frases en cada idioma, en el mismo orden. El id es `f<n>-<idioma>`,
// así en la pantalla sale exactamente el texto que la persona eligió.
const FRASES_TEXTO: Record<Idioma, string[]> = {
  es: [
    "¡Estuvo muy bien!",
    "¡Qué bonito, me encanta!",
    "¡Estuvo asombroso!",
    "¡Bravo!",
    "¡Qué talento!",
    "¡Otra, otra!",
    "¡Feliz Navidad!",
    "¡Gracias por compartir!",
  ],
  en: [
    "Very well done!",
    "So beautiful, I love it!",
    "That was amazing!",
    "Bravo!",
    "What talent!",
    "Encore!",
    "Merry Christmas!",
    "Thanks for sharing!",
  ],
  pt: [
    "Muito bom!",
    "Que lindo, eu amei!",
    "Foi incrível!",
    "Bravo!",
    "Que talento!",
    "Bis, bis!",
    "Feliz Natal!",
    "Obrigado por compartilhar!",
  ],
  fr: [
    "Très bien\u00a0!",
    "Magnifique, j'adore\u00a0!",
    "C'était incroyable\u00a0!",
    "Bravo\u00a0!",
    "Quel talent\u00a0!",
    "Bis\u00a0!",
    "Joyeux Noël\u00a0!",
    "Merci pour ce partage\u00a0!",
  ],
  tl: [
    "Ang galing!",
    "Ang ganda, gustong-gusto ko!",
    "Napakahusay!",
    "Bravo!",
    "Napakatalentado!",
    "Isa pa!",
    "Maligayang Pasko!",
    "Salamat sa pagbabahagi!",
  ],
  zh: [
    "太棒了！",
    "好美，我好喜欢！",
    "太精彩了！",
    "好！",
    "真有才华！",
    "再来一个！",
    "圣诞快乐！",
    "谢谢分享！",
  ],
  vi: [
    "Hay quá!",
    "Đẹp quá, mình rất thích!",
    "Thật tuyệt vời!",
    "Hoan hô!",
    "Tài năng quá!",
    "Thêm bài nữa!",
    "Giáng sinh vui vẻ!",
    "Cảm ơn đã chia sẻ!",
  ],
  ko: [
    "정말 잘했어요!",
    "너무 예뻐요, 정말 좋아요!",
    "정말 놀라웠어요!",
    "브라보!",
    "대단한 재능이에요!",
    "앙코르!",
    "메리 크리스마스!",
    "함께해 주셔서 감사해요!",
  ],
};

export const FRASES: Record<Idioma, Item[]> = Object.fromEntries(
  IDIOMAS.map(({ codigo }) => [
    codigo,
    FRASES_TEXTO[codigo].map(
      (contenido, i): Item => ({
        id: `f${i + 1}-${codigo}`,
        tipo: "frase",
        contenido,
      }),
    ),
  ]),
) as Record<Idioma, Item[]>;

export const REACCIONES: Item[] = [
  ["aplauso", "👏"],
  ["like", "👍"],
  ["corazon", "❤️"],
  ["encanta", "😍"],
  ["fiesta", "🎉"],
  ["estrella", "⭐"],
  ["manos", "🙌"],
  ["arbol", "🎄"],
  ["brillos", "✨"],
  ["musica", "🎶"],
  ["baile", "💃"],
  ["fuego", "🔥"],
].map(([id, contenido]) => ({ id: `r-${id}`, tipo: "reaccion", contenido }));

/** Convierte "MX" en 🇲🇽 (dos letras indicadoras regionales). */
function bandera(codigo: string): string {
  return String.fromCodePoint(
    ...[...codigo.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
  );
}

const PAISES_AMERICA: [string, string][] = [
  ["MX", "México"],
  ["GT", "Guatemala"],
  ["SV", "El Salvador"],
  ["HN", "Honduras"],
  ["NI", "Nicaragua"],
  ["CR", "Costa Rica"],
  ["PA", "Panamá"],
  ["BZ", "Belice"],
  ["US", "Estados Unidos"],
  ["CA", "Canadá"],
  ["PE", "Perú"],
  ["BO", "Bolivia"],
  ["CO", "Colombia"],
  ["VE", "Venezuela"],
  ["EC", "Ecuador"],
  ["CL", "Chile"],
  ["AR", "Argentina"],
  ["UY", "Uruguay"],
  ["PY", "Paraguay"],
  ["BR", "Brasil"],
  ["CU", "Cuba"],
  ["PR", "Puerto Rico"],
  ["DO", "Rep. Dominicana"],
  ["HT", "Haití"],
  ["JM", "Jamaica"],
  ["BS", "Bahamas"],
  ["BB", "Barbados"],
  ["TT", "Trinidad y Tobago"],
  ["GY", "Guyana"],
  ["SR", "Surinam"],
  ["AG", "Antigua y Barbuda"],
  ["DM", "Dominica"],
  ["GD", "Granada"],
  ["KN", "San Cristóbal y Nieves"],
  ["LC", "Santa Lucía"],
  ["VC", "San Vicente"],
];

// Comunidades que conviven en el Área de la Bahía.
const PAISES_BAHIA: [string, string][] = [
  ["ES", "España"],
  ["PH", "Filipinas"],
  ["TO", "Tonga"],
  ["WS", "Samoa"],
  ["FJ", "Fiyi"],
  ["CN", "China"],
  ["VN", "Vietnam"],
  ["KR", "Corea del Sur"],
  ["IN", "India"],
];

const aBandera = ([codigo, nombre]: [string, string]): Item => ({
  id: `b-${codigo}`,
  tipo: "bandera",
  contenido: bandera(codigo),
  nombre,
});

export const BANDERAS_AMERICA: Item[] = PAISES_AMERICA.map(aBandera);
export const BANDERAS_BAHIA: Item[] = PAISES_BAHIA.map(aBandera);

export const CATALOGO: ReadonlyMap<string, Item> = new Map(
  [
    ...Object.values(FRASES).flat(),
    ...REACCIONES,
    ...BANDERAS_AMERICA,
    ...BANDERAS_BAHIA,
  ].map(
    (item) => [item.id, item],
  ),
);

/** Máximo de veces que se puede repetir un mismo emoji en un solo envío. */
export const MAX_POR_ITEM = 10;
/** Máximo de elementos distintos en un solo envío. */
export const MAX_ITEMS_POR_ENVIO = 8;
