import { Html, Head, Main, NextScript } from 'next/document'

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="application-name" content="SATSOLE" />
        <meta name="description" content="SATSOLE — Village directory, family & voter portal for San Satsole, Karakachia, Khunta, Mayurbhanj" />
        <meta name="theme-color" content="#065f46" />
        <meta name="msapplication-TileColor" content="#065f46" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="SATSOLE" />
        <meta name="mobile-web-app-capable" content="yes" />

        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="SATSOLE" />
        <meta property="og:title" content="SATSOLE" />
        <meta property="og:description" content="SATSOLE — Village directory, family & voter portal for San Satsole, Karakachia, Khunta, Mayurbhanj" />
        <meta property="og:image" content="/icons/icon-512x512.png" />

        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content="SATSOLE" />
        <meta name="twitter:description" content="SATSOLE — Village directory, family & voter portal for San Satsole, Karakachia, Khunta, Mayurbhanj" />
        <meta name="twitter:image" content="/icons/icon-512x512.png" />

        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/icons/icon-192x192.png" sizes="192x192" type="image/png" />
        <link rel="icon" href="/gemini-svg.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png" />

        <link
          href="https://fonts.googleapis.com/icon?family=Material+Icons+Outlined"
          rel="stylesheet"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </Head>
      <body className="bg-gray-50 text-gray-800 font-sans antialiased">
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
