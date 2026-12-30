"use client";

import { motion } from "framer-motion";
import Link from "next/link";

export default function Support() {
  // Apple-style easing curve (Ease Out Expo)
  const ease = [0.16, 1, 0.3, 1] as const;

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 24, opacity: 0 },
    show: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.8, ease },
    },
  };

  return (
    <div
      style={{
        minHeight: "100dvh",
        width: "100%",
        background: "#ffffff",
        color: "#222",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Glassmorphic Top Navigation */}
      <div className="w-full bg-[#f4f4f6]/70 backdrop-blur-xl border-b border-gray-200/50 flex justify-center sticky top-0 z-50">
        <div className="w-full max-w-[800px] px-10 py-4 flex justify-between items-center">
          <button
            onClick={() => window.history.back()}
            className="flex items-center gap-1.5 text-sm font-medium text-[#86868b] hover:text-[#1d1d1f] transition-colors bg-transparent border-none cursor-pointer p-0"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <Link href="/" className="flex items-center h-5 cursor-pointer">
            <img
              src="/morin.svg"
              alt="Brand Logo"
              className="h-full w-auto object-contain opacity-80"
            />
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <div
        style={{
          flex: 1,
          maxWidth: 800,
          width: "100%",
          margin: "0 auto",
          padding: "56px 40px",
        }}
      >
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          style={cardStyle}
        >
          <motion.div
            variants={itemVariants}
            style={{ marginBottom: 56, textAlign: "center" }}
          >
            <h1
              style={{
                fontSize: 34,
                fontWeight: 700,
                letterSpacing: "-0.03em",
                margin: "0 0 12px 0",
                color: "#111",
              }}
            >
              Support Center
            </h1>
            <p style={{ fontSize: 16, color: "#666", margin: 0 }}>
              Get help with your account, your practice, and anything else.
            </p>
          </motion.div>

          <div style={contentStyle}>
            <Section variants={itemVariants} title="1. Contact Us">
              <p>
                Questions, problems or ideas? Reach out to us through:
              </p>
              <ul style={listStyle}>
                <li>
                  <strong>Email:</strong>{" "}
                  <a href="mailto:bilegt6969@gmail.com" style={linkStyle}>
                    bilegt6969@gmail.com
                  </a>
                </li>
                <li>
                  <strong>Phone:</strong>{" "}
                  <a href="tel:+97690195589" style={linkStyle}>
                    +976 9019-5589
                  </a>
                </li>
                <li>
                  <strong>Hours:</strong> Monday - Friday, 9:00 AM - 6:00 PM
                  (Ulaanbaatar Time)
                </li>
              </ul>
            </Section>

            <Section variants={itemVariants} title="2. Common Issues">
              <ul style={listStyle}>
                <li>
                  <strong>Cannot sign in:</strong> Use “Forgot
                  password?” on the{" "}
                  <Link href="/sign-in" style={linkStyle}>
                    sign-in page
                  </Link>{" "}
                  to reset your password. If that does not work, email us.
                </li>
                <li>
                  <strong>Mistake in a question:</strong> Press
                  “Report” above the question and tell us what is
                  wrong.
                </li>
                <li>
                  <strong>Progress is missing:</strong> Answers are saved to
                  your account only while you are signed in. Check that you are
                  using the same account you practiced with.
                </li>
              </ul>
            </Section>

            <Section variants={itemVariants} title="3. Your Account and Data">
              <p>
                You can change your name and email, download your data, or
                delete your account from the{" "}
                <Link href="/account" style={linkStyle}>
                  Account page
                </Link>
                .
              </p>
            </Section>

            <Section variants={itemVariants} title="4. FAQ">
              <p>
                <strong>Q: Is Mori Prep free?</strong>
                <br />
                A: Yes. Practice is free.
              </p>
              <p>
                <strong>Q: Is the estimated score an official SAT score?</strong>
                <br />
                A: No. It is a rough estimate from your answers, not an official
                College Board score.
              </p>
            </Section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

// Sub-components

function Section({
  title,
  children,
  variants,
}: {
  title: string;
  children: React.ReactNode;
  variants: any;
}) {
  return (
    <motion.div variants={variants} style={{ marginBottom: 40 }}>
      <h2
        style={{
          fontSize: 19,
          fontWeight: 600,
          letterSpacing: "-0.01em",
          margin: "0 0 16px 0",
          color: "#111",
        }}
      >
        {title}
      </h2>
      <div
        style={{
          color: "#555",
          lineHeight: 1.6,
          fontSize: 15,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {children}
      </div>
    </motion.div>
  );
}

// Styles

const cardStyle: React.CSSProperties = {
  padding: "24px 0",
  boxSizing: "border-box",
};

const contentStyle: React.CSSProperties = {
  marginBottom: 48,
};

const listStyle: React.CSSProperties = {
  margin: "4px 0",
  paddingLeft: 20,
};

const linkStyle: React.CSSProperties = {
  color: "#111",
  textDecoration: "underline",
};
