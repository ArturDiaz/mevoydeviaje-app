/**
 * Galería del hotel. Si el paquete tiene fotos reales (js/packages.js → hotel.photos) usa esas;
 * si no, ilustraciones de ejemplo: habitación, desayuno, baño y el exterior según `view`.
 */
const svg = (inner) => `<svg viewBox="0 0 320 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;

const ART = {
  room: svg(`
    <rect width="320" height="210" fill="#efe4d6"/><rect y="158" width="320" height="52" fill="#b98f68"/>
    <rect x="24" y="26" width="84" height="92" rx="3" fill="#fff"/><rect x="30" y="32" width="72" height="80" fill="#a9d8f5"/>
    <path d="M30 96l22-26 16 17 12-12 22 24v13H30z" fill="#6fa58a"/><path d="M66 32v80" stroke="#fff" stroke-width="4"/>
    <path d="M14 20h18v104H14zM100 20h18v104h-18z" fill="#fff" opacity=".85"/>
    <rect x="134" y="72" width="162" height="62" rx="8" fill="#8a5a3c"/><rect x="142" y="112" width="146" height="56" rx="8" fill="#fff"/>
    <rect x="150" y="98" width="60" height="28" rx="9" fill="#fdfdfd" stroke="#dfd8ce"/><rect x="220" y="98" width="60" height="28" rx="9" fill="#fdfdfd" stroke="#dfd8ce"/>
    <path d="M142 142h146v20a8 8 0 0 1-8 8H150a8 8 0 0 1-8-8z" fill="#2f6fb7"/><path d="M142 142h146v7H142z" fill="#5c97d6"/>
    <rect x="182" y="26" width="66" height="34" rx="2" fill="#fff" stroke="#8a5a3c" stroke-width="3"/><path d="M186 56l18-18 12 11 9-8 19 15z" fill="#f2a93b"/>
    <rect x="300" y="124" width="20" height="44" fill="#8a5a3c"/><path d="M302 96h18v18h-24z" fill="#ffd98a"/><path d="M310 114v10" stroke="#6d4a33" stroke-width="3"/>`),
  breakfast: svg(`
    <rect width="320" height="210" fill="#f7ead9"/><circle cx="262" cy="40" r="70" fill="#ffe9b8" opacity=".8"/>
    <path d="M0 74h320v136H0z" fill="#c79a6d"/><path d="M0 74h320v8H0z" fill="#dcb48a"/>
    <ellipse cx="116" cy="146" rx="82" ry="42" fill="#a87c52" opacity=".35"/><ellipse cx="116" cy="138" rx="80" ry="40" fill="#fff"/><ellipse cx="116" cy="137" rx="58" ry="28" fill="#f3f5f8"/>
    <path d="M70 134c4-22 36-26 46-8-12 2-20 8-24 18-8 2-18-2-22-10z" fill="#e09a45"/><path d="M80 126l8 12M92 120l6 12M104 118l2 10" stroke="#b9722a" stroke-width="3"/>
    <ellipse cx="136" cy="140" rx="24" ry="13" fill="#fff" stroke="#e8e4dc"/><circle cx="136" cy="138" r="8" fill="#ffbf2f"/>
    <circle cx="104" cy="154" r="6" fill="#e0344b"/><circle cx="118" cy="157" r="6" fill="#e0344b"/>
    <path d="M222 100h44v34a16 16 0 0 1-16 16h-12a16 16 0 0 1-16-16z" fill="#fff"/><path d="M266 108h8a10 10 0 0 1 0 20h-8" fill="none" stroke="#fff" stroke-width="6"/><ellipse cx="244" cy="101" rx="22" ry="6" fill="#6b4024"/>
    <path d="M236 88c-6-8 6-12 0-20M250 88c-6-8 6-12 0-20" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
    <path d="M32 46h30l-4 50H36z" fill="#fff" opacity=".7"/><path d="M33 58h28l-3 38H36z" fill="#ffa02e"/>`),
  bath: svg(`
    <rect width="320" height="210" fill="#dfeaf0"/><path d="M0 0h320v150H0z" fill="#eef5f8"/>
    <path d="M0 50h320M0 100h320M53 0v150M106 0v150M160 0v150M213 0v150M266 0v150" stroke="#d3e1e9" stroke-width="2"/><path d="M0 150h320v60H0z" fill="#c3b3a0"/>
    <circle cx="86" cy="62" r="40" fill="#fff"/><circle cx="86" cy="62" r="34" fill="#b9deee"/><path d="M66 78l36-36M80 84l28-28" stroke="#fff" stroke-width="5" opacity=".7"/>
    <rect x="26" y="124" width="120" height="12" rx="3" fill="#8a5a3c"/><path d="M56 110h60a24 14 0 0 1-60 0z" fill="#fff"/><path d="M86 108v-12h12" fill="none" stroke="#8c9aa5" stroke-width="5"/><path d="M34 136h104v44H34z" fill="#a4714e"/>
    <path d="M176 122h126v26a28 28 0 0 1-28 28h-70a28 28 0 0 1-28-28z" fill="#fff"/><rect x="170" y="116" width="138" height="10" rx="5" fill="#f8fbfd" stroke="#d3dde4"/>
    <circle cx="206" cy="112" r="9" fill="#fff"/><circle cx="222" cy="108" r="12" fill="#fff"/><circle cx="240" cy="112" r="9" fill="#fff"/>
    <rect x="236" y="30" width="54" height="7" rx="3" fill="#8c9aa5"/><path d="M242 36h42v50h-42z" fill="#5c97d6"/><path d="M242 74h42v5h-42z" fill="#fff"/>`),
  patio: svg(`
    <rect width="320" height="210" fill="#9ed3f2"/><path d="M0 92l58-52 46 38 52-56 62 60 40-30 62 46v70H0z" fill="#6f9a86"/><path d="M156 22l20 20-14 6-10-4-14 6z" fill="#fff"/>
    <path d="M0 88h320v76H0z" fill="#f6ecdc"/><path d="M-6 74h332l-10 18H4z" fill="#c4603a"/><path d="M0 82h320" stroke="#a84c2a" stroke-width="3"/>
    <path d="M20 164v-36a20 20 0 0 1 40 0v36zM84 164v-36a20 20 0 0 1 40 0v36zM196 164v-36a20 20 0 0 1 40 0v36zM260 164v-36a20 20 0 0 1 40 0v36z" fill="#a78463"/><path d="M140 164v-40a20 20 0 0 1 40 0v40z" fill="#5a3a26"/>
    <path d="M0 164h320v46H0z" fill="#d6c4ac"/><path d="M0 184h320M80 164l-24 46M160 164v46M240 164l24 46" stroke="#c2ae94" stroke-width="2"/>
    <ellipse cx="160" cy="188" rx="46" ry="12" fill="#a5b1b8"/><ellipse cx="160" cy="184" rx="38" ry="8" fill="#6bc3e6"/><path d="M160 184v-20" stroke="#fff" stroke-width="4"/><circle cx="160" cy="162" r="5" fill="#fff"/>
    <circle cx="36" cy="172" r="15" fill="#4d8f5f"/><circle cx="286" cy="172" r="15" fill="#4d8f5f"/><path d="M26 180h20l-3 18H29zM276 180h20l-3 18h-14z" fill="#b8562f"/><g fill="#fd6b9e"><circle cx="30" cy="166" r="3"/><circle cx="41" cy="171" r="3"/><circle cx="281" cy="167" r="3"/><circle cx="291" cy="173" r="3"/></g>`),
  playa: svg(`
    <rect width="320" height="210" fill="#8fdcf5"/><circle cx="258" cy="38" r="20" fill="#fff3b8"/><path d="M0 84h320v46H0z" fill="#1fa9c9"/><path d="M0 108q40-8 80 0t80 0 80 0 80 0v26H0z" fill="#5fd3dd"/><path d="M0 128q80-12 160 0t160-2v84H0z" fill="#f6e2b6"/>
    <path d="M58 172q120-34 226 6-6 28-108 28T58 172z" fill="#fff"/><path d="M68 174q110-28 206 4-8 20-98 20T68 174z" fill="#35bfe0"/><path d="M104 180q20-6 40 0M170 188q20-6 40 0" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/>
    <path d="M46 160q6-60 22-96" stroke="#8a5f3b" stroke-width="7" fill="none"/><path d="M68 64q-34-20-54 8 30-8 54-8zM68 64q-20-32-46-26 30 8 46 26zM68 64q10-34 40-28-26 6-40 28zM68 64q34-14 52 14-24-14-52-14z" fill="#2f9a5d"/>
    <path d="M206 116q30-34 66 0z" fill="#ff6f61"/><path d="M226 116q12-26 26 0z" fill="#fff"/><path d="M239 98v50" stroke="#8a5f3b" stroke-width="4"/><path d="M196 146h34l10-14" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>`),
  ciudad: svg(`
    <rect width="320" height="210" fill="#bfe0f7"/><path d="M0 70h30V44h34v30h22V54h26v40h208V60h-26V36h-30v30h-20v144H0z" fill="#93b4cf"/>
    <rect x="84" y="24" width="152" height="160" fill="#f3e6d3"/><path d="M78 16h164v12H78z" fill="#b98f68"/>
    <g fill="#5d86ab"><rect x="100" y="42" width="24" height="28"/><rect x="148" y="42" width="24" height="28"/><rect x="196" y="42" width="24" height="28"/><rect x="100" y="86" width="24" height="28"/><rect x="148" y="86" width="24" height="28"/><rect x="196" y="86" width="24" height="28"/></g>
    <path d="M96 72h32v6H96zM144 72h32v6h-32zM192 72h32v6h-32zM96 116h32v6H96zM144 116h32v6h-32zM192 116h32v6h-32z" fill="#6a7682"/>
    <path d="M138 184v-44h44v44z" fill="#5a3a26"/><path d="M160 140v44" stroke="#f3e6d3" stroke-width="3"/><path d="M126 134h68l8 12h-84z" fill="#0a55dc"/><path d="M96 142h24v42H96zM200 142h24v42h-24z" fill="#ffd98a"/>
    <path d="M0 184h320v26H0z" fill="#8c959e"/><path d="M20 198h40M100 198h40M180 198h40M260 198h40" stroke="#fff" stroke-width="3"/>
    <path d="M44 184v-40M276 184v-40" stroke="#6d4a33" stroke-width="5"/><circle cx="44" cy="134" r="22" fill="#4d9a63"/><circle cx="276" cy="134" r="22" fill="#4d9a63"/>`),
};
const OUTSIDE = { patio: 'El hotel', playa: 'Piscina y playa', ciudad: 'El hotel' };

const list = (hotel) =>
  hotel.photos.length
    ? hotel.photos.map(([src, label]) => [`<img src="${new URL(src, document.baseURI).href}" alt="${label}" />`, label])
    : [[ART[hotel.view], OUTSIDE[hotel.view]], [ART.room, 'Habitación'], [ART.breakfast, 'Desayuno'], [ART.bath, 'Baño']];

/** Primera imagen, para la miniatura */
export const hotelThumb = (hotel) => `<span class="hotel-thumb">${list(hotel)[0][0]}</span>`;

export const hotelGallery = (hotel) => `
  <div class="hotel-gal" role="group" aria-label="Fotos del hotel">
    ${list(hotel).map(([pic, label], i, all) => `
      <figure class="hotel-gal__item">${pic}<figcaption>${label}<span>${i + 1}/${all.length}</span></figcaption></figure>`).join('')}
  </div>`;
