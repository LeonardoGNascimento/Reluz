import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { CommandPalette } from "@/components/docs/command-palette";
import { Header } from "@/components/docs/header";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-display", subsets: ["latin"], axes: ["opsz"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "reluz", template: "%s · reluz" },
  description: "Componentes React com movimento. Veja ao vivo, ajuste e copie para o seu projeto.",
};

const MANDOLATE_CONFIG =
  "%7B%22id%22%3A%22mandolate-pedinte%22%2C%22pixKey%22%3A%22leonardogabrielllpedroso%40gmail.com%22%2C%22receiverName%22%3A%22Leonardo%20Nascimento%22%2C%22receiverCity%22%3A%22Curitiba%22%2C%22phrases%22%3A%5B%22Tio%2C%20quer%20um%20mandolate%3F%22%2C%22Tio%2C%20ajuda%20a%C3%AD%22%2C%22Tio%2C%20n%C3%A3o%20fecha%20n%C3%A3o%22%2C%22Tio%2C%20vai%20mesmo%20me%20ignorar%3F%22%5D%2C%22descriptions%22%3A%5B%22Ajuda%20a%20manter%20o%20site%20a%C3%AD%2C%20tio.%20Faz%20um%20Pix%20na%20firmeza.%22%2C%22Ajuda%20a%20manter%20o%20site%20a%C3%AD%2C%20tio.%20Faz%20um%20Pix%20na%20firmeza.%22%2C%22Ajuda%20a%20manter%20o%20site%20a%C3%AD%2C%20tio.%20Faz%20um%20Pix%20na%20firmeza.%22%2C%22Ajuda%20a%20manter%20o%20site%20a%C3%AD%2C%20tio.%20Faz%20um%20Pix%20na%20firmeza.%22%5D%2C%22values%22%3A%5B3%2C7%2C15%5D%2C%22dismissLabel%22%3A%22T%C3%B4%20sem%20trocado%22%2C%22presentationMode%22%3A%22corner%22%2C%22visualStyle%22%3A%22classico%22%2C%22firstDelaySeconds%22%3A12%2C%22repeatDelaySeconds%22%3A45%2C%22maxPerVisit%22%3A2%2C%22cooldownDays%22%3A3%2C%22maxTotalImpressions%22%3A10%2C%22annoyanceLevel%22%3A3%2C%22badgeEnabled%22%3Afalse%2C%22badgeStyle%22%3A%22faixa%22%2C%22urlRules%22%3A%5B%5D%7D";

// escuro é a assinatura: só vira claro (papel) quando a pessoa escolheu.
const themeScript = `try{if(localStorage.getItem("reluz-theme")!=="light")document.documentElement.classList.add("dark")}catch(e){document.documentElement.classList.add("dark")}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-svh">
        <Header />
        {children}
        <CommandPalette />
        {/* Mandolate: pedido de Pix no canto da tela (widget próprio do autor). */}
        {/* Tag simples com defer (e não next/script lazyOnload): o widget lê a config por document.currentScript, e o
            lazyOnload espera o navegador ficar ocioso, o que nunca acontece com os fundos em WebGL rodando. */}
        <script src="https://mandolate.eterna.gripe/widget.js" data-config={MANDOLATE_CONFIG} defer />
      </body>
    </html>
  );
}
