// screens/AuthScreen.tsx
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from "../firebase";

export default function AuthScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);

  const diagnoseNetwork = async () => {
    try {
      const res = await fetch("https://www.google.com/generate_204", { method: "HEAD" });
      console.log("Connectivity check status:", res.status);
    } catch (err) {
      console.log("Connectivity check failed:", err);
    }
  };

  const handleRegister = async () => {
    if (!email || !password || !displayName) {
      Alert.alert("Error", "Isi email, password, dan username");
      return;
    }
    try {
      setLoading(true);
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      await updateProfile(cred.user, { displayName });
      Alert.alert("Berhasil", "Akun berhasil dibuat, kamu sudah login");
    } catch (e: any) {
      // Log detail error untuk debug (lihat Metro atau Xcode logs)
      console.warn("Register error", e?.code, e?.message);
      diagnoseNetwork();
      Alert.alert(
        "Register gagal",
        mapAuthError(e?.code, e?.message)
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Isi email dan password");
      return;
    }
    try {
      setLoading(true);
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (e: any) {
      // Log detail error untuk debug (lihat Metro atau Xcode logs)
      console.warn("Login error", e?.code, e?.message);
      diagnoseNetwork();
      Alert.alert("Login gagal", mapAuthError(e?.code, e?.message));
    } finally {
      setLoading(false);
    }
  };

  const mapAuthError = (code?: string, message?: string) => {
    if (code === "auth/network-request-failed") {
      return "Tidak bisa terhubung ke Firebase. Cek koneksi internet dan pastikan Metro / bundler masih berjalan, lalu coba lagi.";
    }
    if (code === "auth/invalid-credential" || code === "auth/invalid-email") {
      return "Email atau password tidak valid.";
    }
    if (code === "auth/user-not-found" || code === "auth/wrong-password") {
      return "Email atau password salah.";
    }
    return `${code ?? "error"}: ${message ?? "Terjadi kesalahan"}`;
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>
          {mode === "login" ? "Welcome back" : "Create account"}
        </Text>
        <Text style={styles.subtitle}>
          Masuk untuk bergabung di ruang obrolan.
        </Text>

        <View style={styles.card}>
          {mode === "register" && (
            <TextInput
              style={styles.input}
              placeholder="Username"
              value={displayName}
              onChangeText={setDisplayName}
              placeholderTextColor="#8c9aae"
            />
          )}

          <TextInput
            style={styles.input}
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            placeholderTextColor="#8c9aae"
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            placeholderTextColor="#8c9aae"
          />

          <Pressable
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={mode === "login" ? handleLogin : handleRegister}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading
                ? "Memproses..."
                : mode === "login"
                ? "Login"
                : "Register"}
            </Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={() =>
              setMode((prev) => (prev === "login" ? "register" : "login"))
            }
          >
            <Text style={styles.secondaryText}>
              {mode === "login"
                ? "Belum punya akun? Register"
                : "Sudah punya akun? Login"}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f1626" },
  container: { flex: 1, padding: 24, justifyContent: "center" },
  title: { fontSize: 28, color: "#e9eef7", fontWeight: "700" },
  subtitle: { color: "#9fb0c8", marginTop: 6, marginBottom: 18 },
  card: {
    backgroundColor: "#161f35",
    borderRadius: 16,
    padding: 18,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
    elevation: 4,
  },
  input: {
    backgroundColor: "#0f1524",
    borderWidth: 1,
    borderColor: "#26314d",
    color: "#e9eef7",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  button: {
    backgroundColor: "#28a7ff",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#0f1626", fontWeight: "700", fontSize: 16 },
  secondaryButton: { paddingVertical: 12, alignItems: "center" },
  secondaryText: { color: "#87a2c5", fontWeight: "600" },
});
