// type: c = consoante, v = vogal. som: aproximação para ouvido brasileiro.
const C = (char, rr, som) => ({ char, type: 'c', rr, som });
const V = (char, rr, som, parts) => ({ char, type: 'v', rr, som, parts });

export const JAMO = [
  C('ㄱ', 'g/k', '"g" suave no começo; "k" no final'),
  C('ㄴ', 'n', '"n" de "nada"'),
  C('ㄷ', 'd/t', '"d" suave no começo; "t" no final'),
  C('ㄹ', 'r/l', '"r" de "caro" entre vogais; "l" no final'),
  C('ㅁ', 'm', '"m" de "mala"'),
  C('ㅂ', 'b/p', '"b" suave no começo; "p" no final'),
  C('ㅅ', 's', '"s" de "sapo"; antes de ㅣ e dos sons com "i" (ㅑ ㅕ ㅛ ㅠ) soa parecido com "ch"'),
  C('ㅇ', 'mudo/ng', 'mudo no começo; "ng" no final'),
  C('ㅈ', 'j', 'entre "dj" e "tch", suave'),
  C('ㅊ', 'ch', '"tch" com sopro de ar'),
  C('ㅋ', 'k', '"k" com sopro de ar'),
  C('ㅌ', 't', '"t" com sopro de ar'),
  C('ㅍ', 'p', '"p" com sopro de ar'),
  C('ㅎ', 'h', '"rr" leve, como "h" em inglês'),
  C('ㄲ', 'kk', '"k" tenso, sem sopro'),
  C('ㄸ', 'tt', '"t" tenso, sem sopro'),
  C('ㅃ', 'pp', '"p" tenso, sem sopro'),
  C('ㅆ', 'ss', '"s" tenso e forte'),
  C('ㅉ', 'jj', '"tch" tenso, sem sopro'),

  V('ㅏ', 'a', '"a" de "pá"'),
  V('ㅑ', 'ya', '"iá"'),
  V('ㅓ', 'eo', '"ó" aberto, lábios sem arredondar'),
  V('ㅕ', 'yeo', '"ió" aberto'),
  V('ㅗ', 'o', '"ô" com lábios arredondados'),
  V('ㅛ', 'yo', '"iô"'),
  V('ㅜ', 'u', '"u" de "uva"'),
  V('ㅠ', 'yu', '"iu"'),
  V('ㅡ', 'eu', '"u" com os lábios esticados'),
  V('ㅣ', 'i', '"i" de "vi"'),

  V('ㅐ', 'ae', '"é" (hoje quase igual a ㅔ)', ['ㅏ', 'ㅣ']),
  V('ㅒ', 'yae', '"ié" (hoje quase igual a ㅖ)', ['ㅑ', 'ㅣ']),
  V('ㅔ', 'e', '"ê" (hoje quase igual a ㅐ)', ['ㅓ', 'ㅣ']),
  V('ㅖ', 'ye', '"iê"', ['ㅕ', 'ㅣ']),
  V('ㅘ', 'wa', '"uá"', ['ㅗ', 'ㅏ']),
  V('ㅙ', 'wae', '"ué"', ['ㅗ', 'ㅐ']),
  V('ㅚ', 'oe', '"uê" (soa como ㅞ)', ['ㅗ', 'ㅣ']),
  V('ㅝ', 'wo', '"uó"', ['ㅜ', 'ㅓ']),
  V('ㅞ', 'we', '"uê"', ['ㅜ', 'ㅔ']),
  V('ㅟ', 'wi', '"uí"', ['ㅜ', 'ㅣ']),
  V('ㅢ', 'ui', '"u" de lábios esticados + "i"', ['ㅡ', 'ㅣ']),
];

export const SAME_SOUND = [['ㅐ', 'ㅔ'], ['ㅒ', 'ㅖ'], ['ㅙ', 'ㅚ', 'ㅞ']];

// Parecidos na forma ou no som: viram alternativas erradas com prioridade.
export const CONFUSABLE = [
  ['ㄱ', 'ㅋ', 'ㄲ'], ['ㄷ', 'ㅌ', 'ㄸ', 'ㄴ'], ['ㅂ', 'ㅍ', 'ㅃ', 'ㅁ'], ['ㅅ', 'ㅆ'], ['ㅈ', 'ㅊ', 'ㅉ'], ['ㅇ', 'ㅎ'],
  ['ㅏ', 'ㅓ', 'ㅑ'], ['ㅓ', 'ㅗ', 'ㅕ'], ['ㅗ', 'ㅜ', 'ㅛ'], ['ㅜ', 'ㅡ', 'ㅠ'],
  ['ㅐ', 'ㅔ', 'ㅒ', 'ㅖ'], ['ㅘ', 'ㅝ', 'ㅙ', 'ㅞ'], ['ㅚ', 'ㅟ', 'ㅢ', 'ㅙ', 'ㅞ'],
];

// ko|romanização revisada (pela pronúncia)|português
export const WORDS = `
아이|ai|criança
우유|uyu|leite
오이|oi|pepino
여우|yeou|raposa
이유|iyu|motivo
나비|nabi|borboleta
나무|namu|árvore
머리|meori|cabeça
다리|dari|perna; ponte
바다|bada|mar
모자|moja|chapéu
가수|gasu|cantor
고기|gogi|carne
구두|gudu|sapato social
누나|nuna|irmã mais velha (de um homem)
어머니|eomeoni|mãe
아버지|abeoji|pai
라디오|radio|rádio
지도|jido|mapa
하마|hama|hipopótamo
기차|gicha|trem
치마|chima|saia
커피|keopi|café
코|ko|nariz
포도|podo|uva
토마토|tomato|tomate
투수|tusu|arremessador
피아노|piano|piano
허리|heori|cintura
휴지|hyuji|papel higiênico
오빠|oppa|irmão mais velho (de uma mulher)
아빠|appa|papai
토끼|tokki|coelho
꼬리|kkori|rabo
머리띠|meoritti|tiara
뿌리|ppuri|raiz
쓰레기|sseuregi|lixo
찌개|jjigae|ensopado
가짜|gajja|falso
짜다|jjada|salgado
개|gae|cachorro
게|ge|caranguejo
새|sae|pássaro
세계|segye|mundo
배|bae|barco; pera; barriga
베개|begae|travesseiro
노래|norae|canção
카메라|kamera|câmera
가게|gage|loja
지우개|jiugae|borracha
얘기|yaegi|conversa
시계|sigye|relógio
예|ye|sim
예의|yeui|educação, boas maneiras
차례|charye|vez, ordem
계단|gyedan|escada
사과|sagwa|maçã
과자|gwaja|biscoito
화가|hwaga|pintor
교과서|gyogwaseo|livro didático
왜|wae|por quê
돼지|dwaeji|porco
괜찮아|gwaenchana|tudo bem
회사|hoesa|empresa
외국|oeguk|país estrangeiro
교회|gyohoe|igreja
열쇠|yeolsoe|chave
샤워|syawo|banho de chuveiro
원|won|won (moeda)
병원|byeongwon|hospital
뭐|mwo|o quê
더워|deowo|está quente
추워|chuwo|está frio
웨이터|weiteo|garçom
궤도|gwedo|órbita
스웨터|seuweteo|suéter
웹|wep|web
귀|gwi|orelha
위|wi|em cima; estômago
가위|gawi|tesoura
바위|bawi|rocha
취미|chwimi|hobby
뒤|dwi|atrás
의자|uija|cadeira
의사|uisa|médico
회의|hoeui|reunião
희다|huida|ser branco
한국|hanguk|Coreia
사람|saram|pessoa
사랑|sarang|amor
물|mul|água
불|bul|fogo
밥|bap|arroz; refeição
집|jip|casa
문|mun|porta
산|san|montanha
강|gang|rio
달|dal|lua
별|byeol|estrela
꽃|kkot|flor
옷|ot|roupa
낮|nat|dia (claro)
밤|bam|noite
책|chaek|livro
학교|hakgyo|escola
선생님|seonsaengnim|professor
친구|chingu|amigo
가방|gabang|bolsa, mochila
수박|subak|melancia
김치|gimchi|kimchi
라면|ramyeon|lámen
시장|sijang|mercado
공원|gongwon|parque
영화|yeonghwa|filme
전화|jeonhwa|telefone
오늘|oneul|hoje
내일|naeil|amanhã
어제|eoje|ontem
시간|sigan|tempo, hora
감사|gamsa|gratidão
안녕|annyeong|oi; tchau
`.trim().split('\n').map((line) => {
  const [ko, rr, pt] = line.split('|');
  return { ko, rr, pt };
});
