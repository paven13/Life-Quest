import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LifeQuest — My Personal Life RPG",
  description: "Futuristic real-life RPG command center to overcome procrastination, manage deadlines, conquer workouts, and regulate digital habits.",
  keywords: ["LifeQuest", "RPG", "Self Improvement", "Habit Tracker", "Pomodoro", "Distraction Control"],
};

export const viewport: Viewport = {
  themeColor: "#07090e",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#07090e] text-slate-100 selection:bg-cyan-500 selection:text-black">
        {children}
      </body>
    </html>
  );
}
