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
          <span className="logo"><span className="logo-mark" />Atenvia</span>
          <h2>Please open Atenvia on a desktop</h2>
          <p>Atenvia is built for larger screens. Use a laptop or desktop browser at least 1024 px wide to view patient data.</p>
        </div>
        {children}
      </body>
    </html>
  );
}
