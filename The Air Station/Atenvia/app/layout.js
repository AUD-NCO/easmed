import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/600.css";
import "./carbon.scss";
import InputModality from "@/components/InputModality";
import "@carbon/charts-react/styles.css";

export const metadata = {
  title: "Atenvia",
  description: "Patient sleep therapy data for clinics, by The Air Station.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <InputModality />
        <div className="at-desktop-gate" role="alert">
          <img src="/atenvia-logo.svg" alt="Atenvia" width={137} height={32} />
          <h2 className="at-page-title">Please open Atenvia on a desktop</h2>
          <p className="at-body">Atenvia is built for larger screens. Use a laptop or desktop browser at least 1056 px wide to view patient data.</p>
        </div>
        {children}
      </body>
    </html>
  );
}
