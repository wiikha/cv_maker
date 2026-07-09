import "./globals.css";


export const metadata = {
  title: "Ma'lumotnoma (CV) generator",
  description: "Davlat standarti bo'yicha ma'lumotnoma (CV) tayyorlash xizmati",
};

export default function RootLayout({ children }) {
  return (
    <html lang="uz">
      <body>
        <header className="topnav">
          <div className="topnav-inner">
        <img src="uwed.png" alt="UWED" className="topnav-logo" />
            <span className="topnav-text">
              Powered by <strong>UWED Students</strong>
            </span>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}