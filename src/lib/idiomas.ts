// Idiomas de la página del público. Las frases elegidas salen en la pantalla
// en el idioma de quien las manda (ver FRASES_TEXTO en catalogo.ts).

export const IDIOMAS = [
  { codigo: "es", nombre: "Español" },
  { codigo: "en", nombre: "English" },
  { codigo: "pt", nombre: "Português" },
  { codigo: "fr", nombre: "Français" },
  { codigo: "tl", nombre: "Tagalog" },
  { codigo: "zh", nombre: "中文" },
  { codigo: "vi", nombre: "Tiếng Việt" },
  { codigo: "ko", nombre: "한국어" },
] as const;

export type Idioma = (typeof IDIOMAS)[number]["codigo"];

export const IDIOMA_BASE: Idioma = "es";

export function esIdioma(valor: unknown): valor is Idioma {
  return IDIOMAS.some((i) => i.codigo === valor);
}

interface Textos {
  lugar: string;
  subtitulo: string;
  frases: string;
  emojis: string;
  banderas: string;
  deslizar: string;
  secciones: string;
  banderasAmerica: string;
  banderasBahia: string;
  esperar: (segundos: number) => string;
  enviado: string;
  error: string;
  listo: string;
}

export const TEXTOS: Record<Idioma, Textos> = {
  es: {
    lugar: "Temple Hill · 5 de diciembre",
    subtitulo: "Toca para mandar tus reacciones a la pantalla 🎉",
    frases: "Frases",
    emojis: "Emojis",
    banderas: "Banderas",
    deslizar: "Desliza para cambiar de sección",
    secciones: "Secciones",
    banderasAmerica: "Banderas de América",
    banderasBahia: "Más países de la Bahía",
    esperar: (s) => `otra en ${s}s`,
    enviado: "¡Enviado a la pantalla! ✨",
    error: "No se pudo enviar, intenta otra vez",
    listo: "Tus reacciones salen en la pantalla",
  },
  en: {
    lugar: "Temple Hill · December 5",
    subtitulo: "Tap to send your reactions to the screen 🎉",
    frases: "Phrases",
    emojis: "Emojis",
    banderas: "Flags",
    deslizar: "Swipe to switch sections",
    secciones: "Sections",
    banderasAmerica: "Flags of the Americas",
    banderasBahia: "More Bay Area countries",
    esperar: (s) => `next in ${s}s`,
    enviado: "Sent to the screen! ✨",
    error: "Couldn't send, please try again",
    listo: "Your reactions appear on the screen",
  },
  pt: {
    lugar: "Temple Hill · 5 de dezembro",
    subtitulo: "Toque para enviar suas reações para a tela 🎉",
    frases: "Frases",
    emojis: "Emojis",
    banderas: "Bandeiras",
    deslizar: "Deslize para mudar de seção",
    secciones: "Seções",
    banderasAmerica: "Bandeiras das Américas",
    banderasBahia: "Mais países da Baía",
    esperar: (s) => `outra em ${s}s`,
    enviado: "Enviado para a tela! ✨",
    error: "Não foi possível enviar, tente de novo",
    listo: "Suas reações aparecem na tela",
  },
  fr: {
    lugar: "Temple Hill · 5 décembre",
    subtitulo: "Touchez pour envoyer vos réactions à l'écran 🎉",
    frases: "Phrases",
    emojis: "Émojis",
    banderas: "Drapeaux",
    deslizar: "Glissez pour changer de section",
    secciones: "Sections",
    banderasAmerica: "Drapeaux des Amériques",
    banderasBahia: "Autres pays de la Baie",
    esperar: (s) => `encore ${s} s`,
    enviado: "Envoyé à l'écran ! ✨",
    error: "Échec de l'envoi, réessayez",
    listo: "Vos réactions s'affichent à l'écran",
  },
  tl: {
    lugar: "Temple Hill · Disyembre 5",
    subtitulo: "I-tap para ipadala ang reaksyon mo sa screen 🎉",
    frases: "Mga Parirala",
    emojis: "Emoji",
    banderas: "Mga Watawat",
    deslizar: "Mag-swipe para lumipat ng seksyon",
    secciones: "Mga seksyon",
    banderasAmerica: "Mga Watawat ng Amerika",
    banderasBahia: "Iba pang bansa sa Bay Area",
    esperar: (s) => `muli sa ${s}s`,
    enviado: "Naipadala na sa screen! ✨",
    error: "Hindi naipadala, subukan muli",
    listo: "Lalabas sa screen ang mga reaksyon mo",
  },
  zh: {
    lugar: "Temple Hill · 12月5日",
    subtitulo: "点击把你的反应发送到大屏幕 🎉",
    frases: "短语",
    emojis: "表情",
    banderas: "国旗",
    deslizar: "左右滑动切换",
    secciones: "栏目",
    banderasAmerica: "美洲国旗",
    banderasBahia: "湾区其他国家",
    esperar: (s) => `${s}秒后可再发`,
    enviado: "已发送到屏幕！✨",
    error: "发送失败，请再试一次",
    listo: "你的反应会显示在屏幕上",
  },
  vi: {
    lugar: "Temple Hill · 5 tháng 12",
    subtitulo: "Chạm để gửi cảm xúc của bạn lên màn hình 🎉",
    frases: "Câu nói",
    emojis: "Biểu tượng cảm xúc",
    banderas: "Cờ",
    deslizar: "Vuốt để chuyển mục",
    secciones: "Mục",
    banderasAmerica: "Cờ các nước châu Mỹ",
    banderasBahia: "Các nước khác ở vùng Vịnh",
    esperar: (s) => `gửi lại sau ${s} giây`,
    enviado: "Đã gửi lên màn hình! ✨",
    error: "Không gửi được, vui lòng thử lại",
    listo: "Cảm xúc của bạn sẽ hiện trên màn hình",
  },
  ko: {
    lugar: "Temple Hill · 12월 5일",
    subtitulo: "탭해서 화면에 반응을 보내세요 🎉",
    frases: "문구",
    emojis: "이모지",
    banderas: "국기",
    deslizar: "옆으로 밀어 이동하세요",
    secciones: "섹션",
    banderasAmerica: "아메리카 국기",
    banderasBahia: "베이 지역의 다른 나라",
    esperar: (s) => `${s}초 후 다시`,
    enviado: "화면으로 보냈어요! ✨",
    error: "보내지 못했어요. 다시 시도해 주세요",
    listo: "반응이 화면에 나타나요",
  },
};
