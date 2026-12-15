import { signIn, signUp } from "../auth/actions";

type LoginPageProps = {
  searchParams: Promise<{ error?: string; message?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const errorMessages: Record<string, string> = {
    configuration: "Konfigurasi Supabase belum lengkap. Periksa Environment Variables di Vercel.",
    missing: "Email dan password wajib diisi.",
    invalid: "Email atau password salah. Jika belum punya akun, gunakan formulir Buat akun.",
    signup: "Pendaftaran gagal. Email mungkin sudah terdaftar, atau password kurang dari 6 karakter.",
    callback: "Verifikasi email gagal atau tautan sudah kedaluwarsa.",
  };

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20, background: "#f6f7fb", fontFamily: "Arial, sans-serif" }}>
      <section style={{ width: "100%", maxWidth: 440, background: "#fff", border: "1px solid #eaecf2", borderRadius: 18, padding: 30, boxShadow: "0 16px 50px #25213f0d" }}>
        <div style={{ width: 44, height: 44, borderRadius: 13, background: "#25213f", color: "#fff", display: "grid", placeItems: "center", fontSize: 20, marginBottom: 18 }}>▶</div>
        <h1 style={{ margin: 0, fontSize: 25, color: "#202437" }}>Welcome to vid.project</h1>
        <p style={{ color: "#8990a1", fontSize: 13, lineHeight: 1.6, marginBottom: 22 }}>Login atau buat akun untuk mengelola video dan akun sosialmu.</p>
        {params.error && <p role="alert" style={{ background: "#fff0f0", color: "#b42318", padding: 11, borderRadius: 8, fontSize: 12 }}>{errorMessages[params.error] || "Terjadi kesalahan."}</p>}
        {params.message === "check-email" && <p style={{ background: "#eefaf3", color: "#18794e", padding: 11, borderRadius: 8, fontSize: 12 }}>Pendaftaran berhasil. Cek email untuk konfirmasi sebelum login.</p>}

        <h2 style={sectionTitle}>Login</h2>
        <form action={signIn} style={formStyle}>
          <label style={labelStyle}>Email
            <input name="email" type="email" required autoComplete="email" placeholder="nama@email.com" style={inputStyle} />
          </label>
          <label style={labelStyle}>Password
            <input name="password" type="password" required autoComplete="current-password" placeholder="Password akun" style={inputStyle} />
          </label>
          <button type="submit" style={buttonStyle}>Login</button>
        </form>

        <div style={{ borderTop: "1px solid #eaecf2", margin: "24px 0 20px" }} />
        <h2 style={sectionTitle}>Buat akun baru</h2>
        <p style={{ color: "#8990a1", fontSize: 12, lineHeight: 1.5 }}>Belum punya akun? Isi formulir ini untuk mendaftar. Gunakan email yang aktif.</p>
        <form action={signUp} style={formStyle}>
          <label style={labelStyle}>Email untuk akun baru
            <input name="email" type="email" required autoComplete="email" placeholder="nama@email.com" style={inputStyle} />
          </label>
          <label style={labelStyle}>Buat password
            <input name="password" type="password" required minLength={6} autoComplete="new-password" placeholder="Minimal 6 karakter" style={inputStyle} />
          </label>
          <button type="submit" style={{ ...buttonStyle, background: "#f0edff", color: "#6d5ce7" }}>Daftar akun</button>
        </form>
      </section>
    </main>
  );
}

const sectionTitle = { margin: "0 0 12px", fontSize: 16, color: "#202437" };
const formStyle = { display: "grid", gap: 11 };
const labelStyle = { fontSize: 12, color: "#555d70" };
const inputStyle = { display: "block", width: "100%", marginTop: 7, padding: "12px 13px", border: "1px solid #e2e5ed", borderRadius: 9, fontSize: 13, outlineColor: "#6d5ce7", boxSizing: "border-box" as const };
const buttonStyle = { border: 0, borderRadius: 9, padding: 13, background: "#6d5ce7", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" };
