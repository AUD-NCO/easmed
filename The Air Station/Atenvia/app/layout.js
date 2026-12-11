import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "./carbon.scss";
import "@carbon/charts-react/styles.css";
import "./globals.css";

export const metadata = {
  title: "Atenvia",
  description: "Patient sleep therapy data for clinics, by The Air Station.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="desktop-gate" role="alert">
          <img src="/atenvia-logo.svg" alt="Atenvia" width={137} height={32} />
          <h2>Please open Atenvia on a desktop</h2>
          <p>Atenvia is built for larger screens. Use a laptop or desktop browser at least 1024 px wide to view patient data.</p>
        </div>
        {children}
      </body>
    </html>
  );
}
