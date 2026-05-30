<script>
/* 한국어: 데이터 상수 — 이름 풀, 국가 ISO 매핑, 한국 공휴일, 자국 명절 */

/* ============================================================
 * 이름 풀 (각 국적별 자연스러운 영문명)
 * ============================================================ */

// 구미주 (영어권) — 미국·UK·호주 보편
const NAMES_WESTERN = {
  surnames: [
    'Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Rodriguez','Martinez',
    'Wilson','Anderson','Taylor','Thomas','Moore','Jackson','Martin','Lee','Thompson','White',
    'Harris','Sanchez','Clark','Ramirez','Lewis','Robinson','Walker','Young','Allen','King',
    'Wright','Scott','Torres','Nguyen','Hill','Flores','Green','Adams','Nelson','Baker',
    'Hall','Rivera','Campbell','Mitchell','Carter','Roberts','Gomez','Phillips','Evans','Turner',
    'Parker','Edwards','Collins','Stewart','Sanchez','Morris','Rogers','Reed','Cook','Morgan',
    'Bell','Murphy','Bailey','Cooper','Richardson','Cox','Ward','Howard','Brooks','Sullivan'
  ],
  male: [
    'James','John','Robert','Michael','William','David','Richard','Joseph','Thomas','Charles',
    'Christopher','Daniel','Matthew','Anthony','Mark','Donald','Steven','Paul','Andrew','Joshua',
    'Kenneth','Kevin','Brian','George','Edward','Ronald','Timothy','Jason','Jeffrey','Ryan',
    'Jacob','Gary','Nicholas','Eric','Jonathan','Stephen','Larry','Justin','Scott','Brandon',
    'Benjamin','Samuel','Frank','Gregory','Raymond','Alexander','Patrick','Jack','Dennis','Jerry'
  ],
  female: [
    'Mary','Patricia','Jennifer','Linda','Elizabeth','Barbara','Susan','Jessica','Sarah','Karen',
    'Lisa','Nancy','Betty','Helen','Sandra','Donna','Carol','Ruth','Sharon','Michelle',
    'Laura','Kimberly','Deborah','Dorothy','Amy','Angela','Ashley','Brenda','Emma','Olivia',
    'Sophia','Isabella','Amanda','Stephanie','Rebecca','Virginia','Kathleen','Pamela','Martha','Debra',
    'Cynthia','Marie','Janet','Catherine','Frances','Christine','Samantha','Christina','Anna','Rachel'
  ]
};

// 일본 (헵번 로마자)
const NAMES_JAPAN = {
  surnames: [
    'Sato','Suzuki','Takahashi','Tanaka','Watanabe','Ito','Yamamoto','Nakamura','Kobayashi','Kato',
    'Yoshida','Yamada','Sasaki','Yamaguchi','Matsumoto','Inoue','Kimura','Hayashi','Shimizu','Yamazaki',
    'Mori','Abe','Ikeda','Hashimoto','Yamashita','Ishikawa','Nakajima','Maeda','Fujita','Ogawa',
    'Goto','Okada','Hasegawa','Murakami','Kondo','Ishii','Saito','Sakamoto','Endo','Aoki',
    'Fujii','Nishimura','Fukuda','Ota','Miura','Fujiwara','Okamoto','Matsuda','Nakagawa','Nakano',
    'Ishida','Hara','Shibata','Sakai','Kudo','Yokoyama','Miyazaki','Miyamoto','Uchida','Takeuchi',
    'Nakayama','Harada','Ono','Tamura','Takeda','Kaneko','Wada','Nakata','Ishihara','Sugiyama',
    'Masuda','Sugawara','Hirano','Otsuka','Kojima','Chiba','Kubo','Matsui','Iwasaki','Sakurai',
    'Kinoshita','Noguchi','Matsuo','Nomura','Kikuchi','Sano','Onishi','Sugimoto','Arai','Hamada'
  ],
  male: [
    'Hiroshi','Takashi','Kenji','Yuki','Daiki','Ryo','Sho','Haruto','Yuto','Sota',
    'Ren','Yamato','Kaito','Hayato','Riku','Itsuki','Asahi','Akira','Daisuke','Naoki',
    'Kazuki','Kenta','Shota','Takuya','Tomoya','Yuya','Tatsuya','Kosuke','Shun','Jiro',
    'Satoshi','Makoto','Osamu','Tetsuya','Yutaka','Manabu','Toru','Wataru','Koji','Nobuyuki',
    'Masashi','Hideki','Takuma','Yusuke','Keita','Ryota','Daichi','Sora','Hibiki','Minato',
    'Yusei','Kanata','Towa','Aoto','Haruki','Soma','Kazuya','Takeru','Naoto','Hayate'
  ],
  female: [
    'Yuki','Sakura','Hina','Aoi','Yui','Rin','Mei','Hana','Akari','Misaki',
    'Yua','Himari','Tsumugi','Mio','Koharu','Saki','Honoka','Riko','Ema','Yuna',
    'Kaori','Mayu','Nanami','Ayaka','Miyu','Yuka','Erika','Natsumi','Mizuki','Ai',
    'Akane','Haruka','Kana','Yoko','Naomi','Emi','Chika','Megumi','Asuka','Risa',
    'Moe','Yuri','Nao','Sayaka','Tomoko','Yumi','Keiko','Mariko','Noa','Ichika',
    'Rena','Sara','Wakana','Hinata','Tsubaki','Kotone','Suzu','Mana','Reina','Maki'
  ]
};

// 중국 (병음)
const NAMES_CHINA = {
  surnames: [
    'Wang','Li','Zhang','Liu','Chen','Yang','Zhao','Huang','Zhou','Wu',
    'Xu','Sun','Hu','Zhu','Gao','Lin','He','Guo','Ma','Luo',
    'Liang','Song','Zheng','Xie','Han','Tang','Feng','Yu','Dong','Xiao',
    'Cheng','Cao','Yuan','Deng','Fu','Shen','Zeng','Peng','Lu','Su',
    'Jiang','Cai','Jia','Ding','Wei','Xue','Ye','Yan','Pan','Du'
  ],
  male: [
    'Wei','Jun','Hao','Lei','Tao','Bin','Yang','Bo','Jie','Feng',
    'Bing','Chao','Peng','Liang','Yong','Qiang','Jian','Ming','Hong','Hua',
    'Jin','Kun','Long','Xin','Yi','Zheng','Xiang','Yu','Sheng','Hui'
  ],
  female: [
    'Fang','Min','Jing','Li','Na','Xia','Yan','Ying','Hong','Mei',
    'Lan','Juan','Hui','Ling','Ping','Qin','Ting','Xin','Xue','Yu',
    'Yue','Yuan','Wen','Xiu','Jia','Lan','Qing','Shan','Yang','Zhen'
  ]
};

// 중화권 (대만·홍콩)
const NAMES_GREATER_CHINA = {
  taiwanSurnames: [
    'Chen','Lin','Huang','Chang','Lee','Wang','Wu','Liu','Tsai','Yang',
    'Hsu','Cheng','Hsieh','Kuo','Hung','Chiu','Tseng','Hsiao','Pan','Chou',
    'Chan','Chien','Chuang','Hsia','Ko','Lai','Liao','Lu','Shih','Su',
    'Teng','Tung','Weng','Yu','Yeh'
  ],
  taiwanGiven: [
    'Mei-ling','Chih-hao','Yi-chen','Hsiao-ming','Pei-ling','Chia-hao','Hsin-yi','Wei-ting','Yu-hsuan','Tzu-ying',
    'Cheng-yu','Yu-jen','Chih-yuan','Pei-yu','Yu-chi','Hao-jen','Wen-hua','Chia-ling',
    'Chun-chieh','Ya-ting','Shih-han','Chien-hung','Mei-hua','Tzu-hsuan','Yu-ting','Chih-wei','Hsiu-ying','Kuan-lin',
    'Pei-chun','Wan-chen','Yi-hsuan','Cheng-hao','Hui-min','Jung-chi','Li-hua','Ming-chen','Shu-fen','Wei-chen',
    'Yu-fang','Chia-wei','Cheng-en','Chia-hui','Ching-wen','Han-wei','Hsin-ru','Kai-wen','Ling-wei','Pei-shan',
    'Shu-hui','Ting-wei','Ya-chen','Yi-jun','Yu-han','Chun-yu','Fang-yi','Hui-ju','Jia-hao','Kuan-ting',
    'Meng-ju','Pei-jun','Shih-chieh','Tzu-chi','Wen-ling','Ya-hui','Yi-ting','Yu-chen','Chih-ming','Hsiao-wen'
  ],
  hkSurnames: [
    'Chan','Wong','Cheung','Lee','Lau','Wu','Ho','Ng','Tam','Leung',
    'Yip','Tsang','Lam','Mak','Chiu','Pang','Fung','Tang','Yeung','Ko'
  ],
  hkGiven: [
    'Jacky','Vivian','Kelvin','Michelle','Andy','Stephanie','Ronald','Carmen','Eric','Christy',
    'Tony','Sharon','Kenneth','Vanessa','Patrick','Cherry','Edwin','Bonnie','Raymond','Connie'
  ]
};

// 추가국 (개별 국가 모드 사용 시) — 각국 surname·given 20개씩으로 조합 공간 확대
const NAMES_OTHER = {
  KR: { surnames: ['Kim','Lee','Park','Choi','Jung','Kang','Cho','Yoon','Jang','Lim','Han','Shin','Seo','Kwon','Hwang','Ahn','Song','Hong','Jeon','Moon'], given: ['Min-jun','Seo-yeon','Ji-ho','Ha-eun','Joon-ho','Soo-bin','Tae-min','Yu-na','Ji-woo','Hyun-woo','Do-yoon','Ye-jin','Si-woo','Soo-ah','Jun-seo','Da-eun','Min-seo','Ha-yoon','Eun-woo','Seo-jun'] },
  TH: { surnames: ['Suksawat','Chaiyaporn','Wongchai','Boonmee','Srisawat','Phongphan','Thongchai','Rattanakorn','Charoenkit','Saetang','Sangsuwan','Phromma','Intara','Kittisak','Chanthawong','Bunnag','Sirikul','Wattana','Mongkol','Thanawat'], given: ['Somchai','Niran','Suda','Apinya','Pranee','Kanya','Wichai','Manee','Anong','Surasak','Chitra','Nattapong','Siriporn','Thanya','Kamol','Ratana','Prasert','Wanida','Somsak','Naree'] },
  VN: { surnames: ['Nguyen','Tran','Le','Pham','Hoang','Phan','Vu','Vo','Dang','Bui','Do','Ho','Ngo','Duong','Ly','Truong','Dinh','Mai','Cao','Luong'], given: ['Minh','Anh','Linh','Huong','Tuan','Lan','Hai','Thuy','Trang','Hieu','Phuong','Quang','Ngoc','Thanh','Duc','Nhung','Long','Hoa','Nam','Yen'] },
  ID: { surnames: ['Wijaya','Sutanto','Hartono','Susanto','Hidayat','Pratama','Setiawan','Permana','Saputra','Kusuma','Nugroho','Santoso','Wibowo','Halim','Gunawan','Suryadi','Tanjung','Maulana','Firmansyah','Rahardjo'], given: ['Budi','Siti','Dewi','Andi','Putri','Bambang','Indra','Rina','Agus','Wahyu','Joko','Ayu','Eko','Sri','Rizki','Dian','Fajar','Lestari','Hadi','Maya'] },
  MY: { surnames: ['Tan','Lim','Wong','Chan','Lee','Ng','Ahmad','Ibrahim','Yusof','Rahman','Hassan','Ismail','Aziz','Razak','Othman','Karim','Salleh','Omar','Bakar','Hamid'], given: ['Muhammad','Siti','Ahmad','Nur','Amir','Aisyah','Hakim','Farah','Hafiz','Aina','Zainab','Faizal','Liyana','Syafiq','Hidayah','Iskandar','Adila','Razif','Nadia','Imran'] },
  PH: { surnames: ['Santos','Reyes','Cruz','Bautista','Garcia','Gonzales','Mendoza','Lopez','Ramos','Pascual','Aquino','Castillo','Villanueva','Flores','Torres','Domingo','Salvador','Mercado','Aguilar','Navarro'], given: ['Juan','Maria','Jose','Ana','Carlos','Rosa','Pedro','Luz','Ramon','Cristina','Miguel','Angelica','Francisco','Teresa','Antonio','Grace','Manuel','Lourdes','Ricardo','Elena'] },
  IN: { surnames: ['Patel','Sharma','Singh','Kumar','Verma','Gupta','Reddy','Khan','Mehta','Joshi','Nair','Rao','Iyer','Chopra','Malhotra','Agarwal','Desai','Pillai','Bhat','Menon'], given: ['Arjun','Priya','Rohan','Aishwarya','Vikram','Anjali','Rahul','Neha','Sanjay','Pooja','Aditya','Kavya','Karan','Divya','Nikhil','Sneha','Varun','Meera','Aakash','Ritu'] },
  DE: { surnames: ['Mueller','Schmidt','Schneider','Fischer','Weber','Meyer','Wagner','Becker','Schulz','Hoffmann','Koch','Bauer','Richter','Klein','Wolf','Schroeder','Neumann','Schwarz','Zimmermann','Braun'], given: ['Hans','Anna','Klaus','Maria','Peter','Petra','Wolfgang','Sabine','Michael','Andrea','Thomas','Julia','Stefan','Nicole','Markus','Claudia','Andreas','Katrin','Frank','Susanne'] },
  FR: { surnames: ['Martin','Bernard','Dubois','Thomas','Robert','Richard','Petit','Durand','Leroy','Moreau','Simon','Laurent','Lefebvre','Michel','Garcia','David','Bertrand','Roux','Vincent','Fournier'], given: ['Jean','Marie','Pierre','Sophie','Michel','Catherine','Alain','Isabelle','Philippe','Sylvie','Nicolas','Camille','Julien','Nathalie','Thierry','Celine','Laurent','Aurelie','Olivier','Sandrine'] },
  ES: { surnames: ['Garcia','Rodriguez','Martinez','Lopez','Gonzalez','Perez','Sanchez','Ramirez','Torres','Flores','Gomez','Diaz','Reyes','Morales','Ortega','Castro','Romero','Alvarez','Ruiz','Jimenez'], given: ['Antonio','Maria','Jose','Carmen','Manuel','Isabel','Francisco','Ana','David','Laura','Javier','Lucia','Sergio','Elena','Pablo','Marta','Alberto','Cristina','Raul','Sara'] },
  IT: { surnames: ['Rossi','Russo','Ferrari','Esposito','Bianchi','Romano','Colombo','Ricci','Marino','Greco','Conti','Gallo','Costa','Fontana','Caruso','Rizzo','Lombardi','Moretti','Barbieri','Mancini'], given: ['Giuseppe','Maria','Antonio','Anna','Giovanni','Giulia','Mario','Sofia','Francesco','Chiara','Luca','Martina','Marco','Sara','Andrea','Elena','Matteo','Valentina','Davide','Francesca'] },
  RU: { surnames: ['Ivanov','Smirnov','Kuznetsov','Popov','Vasiliev','Petrov','Sokolov','Mikhailov','Novikov','Fedorov','Morozov','Volkov','Alekseev','Lebedev','Semenov','Egorov','Pavlov','Kozlov','Stepanov','Nikolaev'], given: ['Alexander','Olga','Sergei','Anna','Dmitri','Maria','Andrei','Elena','Mikhail','Tatiana','Vladimir','Natalia','Ivan','Irina','Nikolai','Svetlana','Pavel','Ekaterina','Alexei','Yulia'] },
  BR: { surnames: ['Silva','Santos','Oliveira','Souza','Lima','Pereira','Costa','Carvalho','Rodrigues','Almeida','Ferreira','Gomes','Martins','Araujo','Ribeiro','Barbosa','Rocha','Dias','Nascimento','Cardoso'], given: ['Joao','Maria','Carlos','Ana','Pedro','Mariana','Lucas','Beatriz','Fernando','Juliana','Rafael','Camila','Gabriel','Larissa','Bruno','Amanda','Felipe','Leticia','Rodrigo','Patricia'] },
  MX: { surnames: ['Hernandez','Garcia','Martinez','Lopez','Gonzalez','Perez','Rodriguez','Sanchez','Ramirez','Cruz','Flores','Gomez','Diaz','Reyes','Morales','Jimenez','Torres','Vazquez','Ramos','Mendoza'], given: ['Jose','Maria','Juan','Guadalupe','Luis','Carmen','Miguel','Rosa','Jesus','Patricia','Alejandro','Fernanda','Ricardo','Veronica','Eduardo','Gabriela','Roberto','Adriana','Sergio','Daniela'] }
};

/* ============================================================
 * 국가 매핑 (ISO 코드 ↔ 한글/영문)
 * ============================================================ */
const COUNTRY_MAP = {
  // 구미주
  US: { ko: '미국', en: 'United States', group: 'western' },
  UK: { ko: '영국', en: 'United Kingdom', group: 'western' },
  AU: { ko: '호주', en: 'Australia', group: 'western' },
  CA: { ko: '캐나다', en: 'Canada', group: 'western' },
  NZ: { ko: '뉴질랜드', en: 'New Zealand', group: 'western' },
  // 일본
  JP: { ko: '일본', en: 'Japan', group: 'japan' },
  // 중국
  CN: { ko: '중국', en: 'China', group: 'china' },
  // 중화권
  TW: { ko: '대만', en: 'Taiwan', group: 'greater_china' },
  HK: { ko: '홍콩', en: 'Hong Kong', group: 'greater_china' },
  // 추가
  KR: { ko: '한국', en: 'Korea', group: 'other' },
  TH: { ko: '태국', en: 'Thailand', group: 'other' },
  VN: { ko: '베트남', en: 'Vietnam', group: 'other' },
  ID: { ko: '인도네시아', en: 'Indonesia', group: 'other' },
  MY: { ko: '말레이시아', en: 'Malaysia', group: 'other' },
  PH: { ko: '필리핀', en: 'Philippines', group: 'other' },
  IN: { ko: '인도', en: 'India', group: 'other' },
  DE: { ko: '독일', en: 'Germany', group: 'other' },
  FR: { ko: '프랑스', en: 'France', group: 'other' },
  ES: { ko: '스페인', en: 'Spain', group: 'other' },
  IT: { ko: '이탈리아', en: 'Italy', group: 'other' },
  RU: { ko: '러시아', en: 'Russia', group: 'other' },
  BR: { ko: '브라질', en: 'Brazil', group: 'other' },
  MX: { ko: '멕시코', en: 'Mexico', group: 'other' },
  SG: { ko: '싱가포르', en: 'Singapore', group: 'other' },
  AE: { ko: 'UAE', en: 'United Arab Emirates', group: 'other' },
  SA: { ko: '사우디아라비아', en: 'Saudi Arabia', group: 'other' },
  TR: { ko: '튀르키예', en: 'Turkey', group: 'other' },
  NL: { ko: '네덜란드', en: 'Netherlands', group: 'other' },
  CH: { ko: '스위스', en: 'Switzerland', group: 'other' },
  SE: { ko: '스웨덴', en: 'Sweden', group: 'other' }
};

// 추가국 모드용 — 이름 풀이 없는 국가는 기본 western 풀에서 차용
const COUNTRY_FALLBACK_NAMES = NAMES_WESTERN;

// 그룹별 세부 국가 분배
const GROUP_SUB_COUNTRIES = {
  western: { US: 60, UK: 20, AU: 10, CA: 7, NZ: 3 },
  japan: { JP: 100 },
  china: { CN: 100 },
  taiwan: { TW: 100 },
  hongkong: { HK: 100 }
};

/* ============================================================
 * 상태 한·영 매핑
 * ============================================================ */
const STATUS_MAP = {
  Confirmed: { ko: '예약확정', en: 'Confirmed' },
  CheckedIn: { ko: '체크인', en: 'CheckedIn' },
  CheckedOut: { ko: '완료', en: 'CheckedOut' },
  Cancelled: { ko: '취소', en: 'Cancelled' },
  NoShow: { ko: '노쇼', en: 'NoShow' }
};

const WEEKDAY_MAP = ['일','월','화','수','목','금','토'];

/* ============================================================
 * 한국 공휴일 (2025~2027 양력) — KASI 음력 변환 기준 추정
 * ============================================================ */
const KR_HOLIDAYS = new Set([
  // 2025
  '2025-01-01','2025-01-28','2025-01-29','2025-01-30',
  '2025-03-01','2025-05-05','2025-05-13','2025-06-06',
  '2025-08-15','2025-10-03','2025-10-05','2025-10-06','2025-10-07','2025-10-08',
  '2025-10-09','2025-12-25',
  // 2026
  '2026-01-01','2026-02-16','2026-02-17','2026-02-18',
  '2026-03-01','2026-05-05','2026-05-24','2026-06-06',
  '2026-08-15','2026-09-24','2026-09-25','2026-09-26',
  '2026-10-03','2026-10-09','2026-12-25',
  // 2027
  '2027-01-01','2027-02-06','2027-02-07','2027-02-08',
  '2027-03-01','2027-05-05','2027-05-13','2027-06-06',
  '2027-08-15','2027-09-14','2027-09-15','2027-09-16',
  '2027-10-03','2027-10-09','2027-12-25'
]);

/* ============================================================
 * 자국 명절 (국가별 — 해당 국적 게스트의 이용일 가중치 가산)
 *   [start, end, weight] — YYYY-MM-DD 범위
 * ============================================================ */
const NATIONAL_HOLIDAYS = {
  CN: [
    // 춘절
    ['2025-01-28','2025-02-03', 3.0],
    ['2026-02-16','2026-02-22', 3.0],
    ['2027-02-06','2027-02-12', 3.0],
    // 청명절
    ['2025-04-04','2025-04-06', 1.5],
    ['2026-04-04','2026-04-06', 1.5],
    ['2027-04-04','2027-04-06', 1.5],
    // 노동절
    ['2025-05-01','2025-05-05', 2.5],
    ['2026-05-01','2026-05-05', 2.5],
    ['2027-05-01','2027-05-05', 2.5],
    // 단오
    ['2025-05-31','2025-06-02', 1.5],
    ['2026-06-19','2026-06-21', 1.5],
    ['2027-06-09','2027-06-11', 1.5],
    // 국경절
    ['2025-10-01','2025-10-07', 3.0],
    ['2026-10-01','2026-10-07', 3.0],
    ['2027-10-01','2027-10-07', 3.0]
  ],
  JP: [
    // 골든위크
    ['2025-04-29','2025-05-05', 3.0],
    ['2026-04-29','2026-05-05', 3.0],
    ['2027-04-29','2027-05-05', 3.0],
    // 오봉
    ['2025-08-13','2025-08-16', 2.5],
    ['2026-08-13','2026-08-16', 2.5],
    ['2027-08-13','2027-08-16', 2.5],
    // 실버위크
    ['2025-09-13','2025-09-15', 1.8],
    ['2026-09-19','2026-09-22', 1.8],
    // 연말연시
    ['2025-12-29','2026-01-03', 2.2],
    ['2026-12-29','2027-01-03', 2.2]
  ],
  TW: [
    ['2025-01-28','2025-02-03', 3.0],   // 춘절
    ['2026-02-16','2026-02-22', 3.0],
    ['2027-02-06','2027-02-12', 3.0],
    ['2025-04-04','2025-04-06', 1.5],   // 청명절
    ['2026-04-04','2026-04-06', 1.5],
    ['2027-04-04','2027-04-06', 1.5],
    ['2025-10-10','2025-10-10', 1.5],   // 국경절
    ['2026-10-10','2026-10-10', 1.5],
    ['2027-10-10','2027-10-10', 1.5]
  ],
  HK: [
    ['2025-01-28','2025-02-03', 2.8],
    ['2026-02-16','2026-02-22', 2.8],
    ['2027-02-06','2027-02-12', 2.8],
    ['2025-04-18','2025-04-21', 1.8],   // 부활절 추정
    ['2026-04-03','2026-04-06', 1.8],
    ['2027-03-26','2027-03-29', 1.8]
  ],
  // 구미주 그룹 — US/UK/AU/CA/NZ 공통 (영어권 휴가 패턴)
  US: [
    ['2025-05-26','2025-05-26', 1.5],   // 메모리얼데이
    ['2025-11-27','2025-11-30', 1.8],   // 추수감사절
    ['2025-12-20','2026-01-03', 2.5],   // 크리스마스·연말
    ['2026-05-25','2026-05-25', 1.5],
    ['2026-11-26','2026-11-29', 1.8],
    ['2026-12-20','2027-01-03', 2.5],
    // 봄방학·여름휴가
    ['2025-03-15','2025-04-10', 1.8],
    ['2025-07-01','2025-08-31', 1.5],
    ['2026-03-15','2026-04-10', 1.8],
    ['2026-07-01','2026-08-31', 1.5]
  ],
  UK: [
    ['2025-12-20','2026-01-03', 2.5],
    ['2026-12-20','2027-01-03', 2.5],
    ['2025-07-01','2025-08-31', 1.5],
    ['2026-07-01','2026-08-31', 1.5]
  ],
  AU: [
    ['2025-12-20','2026-01-03', 2.5],
    ['2025-12-01','2026-01-31', 1.5],   // 호주 여름
    ['2026-12-20','2027-01-03', 2.5]
  ],
  CA: [
    ['2025-12-20','2026-01-03', 2.5],
    ['2026-12-20','2027-01-03', 2.5]
  ],
  NZ: [
    ['2025-12-20','2026-01-03', 2.5],
    ['2026-12-20','2027-01-03', 2.5]
  ]
};

/* ============================================================
 * 요일·인원·예약일·상태 가중치
 * ============================================================ */
const WEEKDAY_WEIGHT = [1.8, 1.0, 1.0, 1.1, 1.6, 2.2, 2.4]; // 일~토

const GUEST_DISTRIBUTION = [
  { n: 1,  w: 38   },
  { n: 2,  w: 32   },
  { n: 3,  w: 12   },
  { n: 4,  w: 8    },
  { n: 5,  w: 4    },
  { n: 6,  w: 3    },
  { n: 7,  w: 1.5  },
  { n: 8,  w: 0.8  },
  { n: 9,  w: 0.5  },
  { n: 10, w: 0.2  }
];

const BOOKING_LEAD_DISTRIBUTION = [
  { min: 0,  max: 3,   w: 3  },
  { min: 4,  max: 7,   w: 8  },
  { min: 8,  max: 14,  w: 18 },
  { min: 15, max: 21,  w: 25 },
  { min: 22, max: 28,  w: 20 },
  { min: 29, max: 45,  w: 14 },
  { min: 46, max: 60,  w: 7  },
  { min: 61, max: 90,  w: 4  },
  { min: 91, max: 120, w: 1  }
];

const STATUS_DISTRIBUTION = {
  past:   { CheckedOut: 80, Cancelled: 15, NoShow: 5 },
  today:  { CheckedIn: 70, Confirmed: 20, NoShow: 10 },
  future: { Confirmed: 88, Cancelled: 12 }
};

/* ============================================================
 * 사전 정의 상품명 프리셋 (사용자가 자유 입력하면 자동 누적됨)
 * ============================================================ */
const DEFAULT_PRODUCTS = [];
</script>
