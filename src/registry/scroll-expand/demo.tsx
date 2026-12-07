"use client";

import { ScrollExpand, type ScrollExpandProps } from "./scroll-expand";

// paisagem própria (cristas em camadas, sol baixo), gerada como SVG
const LANDSCAPE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3a57"/><stop offset=".55" stop-color="#b9806b"/><stop offset="1" stop-color="#f0c088"/></linearGradient>
<radialGradient id="g"><stop offset="0" stop-color="#fbe3b4" stop-opacity=".45"/><stop offset="1" stop-color="#fbe3b4" stop-opacity="0"/></radialGradient>
<linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9b68a" stop-opacity="0"/><stop offset=".6" stop-color="#e9b68a" stop-opacity=".9"/><stop offset="1" stop-color="#e9b68a" stop-opacity="0"/></linearGradient>
</defs>
<rect width="1600" height="1000" fill="url(#s)"/>
<circle cx="1000" cy="450" r="320" fill="url(#g)"/>
<circle cx="1000" cy="450" r="78" fill="#fbe3b4"/>
<path d="M0 640 L170 520 L300 590 L470 430 L640 570 L760 500 L930 620 L1130 470 L1300 580 L1450 500 L1600 590 V1000 H0Z" fill="#7a5f7d"/>
<path d="M0 720 L140 640 L330 700 L520 580 L700 690 L880 610 L1060 700 L1240 600 L1420 690 L1600 630 V1000 H0Z" fill="#5b4a6e"/>
<rect y="640" width="1600" height="120" fill="url(#m)" opacity=".5"/>
<path d="M0 810 L180 740 L360 800 L560 710 L760 800 L960 730 L1160 810 L1380 740 L1600 800 V1000 H0Z" fill="#3a3358"/>
<path d="M0 900 L220 850 L460 905 L720 840 L980 910 L1240 850 L1600 905 V1000 H0Z" fill="#1f1d38"/>
</svg>`;

const SRC = `data:image/svg+xml;utf8,${encodeURIComponent(LANDSCAPE)}`;

export function Demo(props: ScrollExpandProps) {
  return (
    <ScrollExpand src={SRC} alt="Montanhas ao nascer do sol" {...props}>
      <p className="m-0 text-[32px] leading-[1.1] font-bold tracking-[-0.02em]">Cada pixel, em todo lugar</p>
      <p className="mt-3 mb-0 max-w-[480px] text-base leading-6 text-white/70">
        O quadro se abre conforme você rola e entrega o palco inteiro à sua mídia.
      </p>
    </ScrollExpand>
  );
}
