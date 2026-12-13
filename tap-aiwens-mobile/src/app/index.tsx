
import { useState } from "react";
import { useRouter } from "expo-router";
import { supabase } from "../lib/supabase";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
export default function HomeScreen() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

const router = useRouter();

const [loading, setLoading] = useState(false);
const [message, setMessage] = useState("");

const handleAuth = async () => {
  setMessage("");

  if (!email.trim() || !password) {
    setMessage("Please enter your email and password.");
    return;
  }

  if (mode === "signup" && !name.trim()) {
    setMessage("Please enter your full name.");
    return;
  }

  if (password.length < 6) {
    setMessage("Your password must contain at least 6 characters.");
    return;
  }

  try {
    setLoading(true);

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) throw error;

      router.replace("/(tabs)");
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: name.trim(),
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        router.replace("/(tabs)");
      } else {
        setMessage(
          "Account created! Please check your email to confirm your account before signing in."
        );
        setMode("login");
      }
    }
  } catch (error: any) {
    setMessage(error.message || "Something went wrong. Please try again.");
  } finally {
    setLoading(false);
  }
};

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoContainer}>
            <View style={styles.logo}>
              <Text style={styles.logoIcon}>🌍</Text>
            </View>
            <Text style={styles.brand}>TAP AIWENS</Text>
            <Text style={styles.tagline}>
              Connecting the world, one recharge at a time.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.heading}>
              {mode === "login" ? "Welcome back!" : "Create your account"}
            </Text>

            <Text style={styles.subtitle}>
              {mode === "login"
                ? "Sign in to continue to your Tap Aiwens account."
                : "Join Tap Aiwens and stay connected worldwide."}
            </Text>

            <View style={styles.tabs}>
              <Pressable
                style={[styles.tab, mode === "login" && styles.activeTab]}
                onPress={() => setMode("login")}
              >
                <Text
                  style={[
                    styles.tabText,
                    mode === "login" && styles.activeTabText,
                  ]}
                >
                  Sign In
                </Text>
              </Pressable>

              <Pressable
                style={[styles.tab, mode === "signup" && styles.activeTab]}
                onPress={() => setMode("signup")}
              >
                <Text
                  style={[
                    styles.tabText,
                    mode === "signup" && styles.activeTabText,
                  ]}
                >
                  Create Account
                </Text>
              </Pressable>
            </View>

            {mode === "signup" && (
              <View style={styles.field}>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your full name"
                  placeholderTextColor="#94A3B8"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>
            )}

            <View style={styles.field}>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor="#94A3B8"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter your password"
                  placeholderTextColor="#94A3B8"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <Pressable onPress={() => setShowPassword(!showPassword)}>
                  <Text style={styles.showText}>
                    {showPassword ? "Hide" : "Show"}
                  </Text>
                </Pressable>
              </View>
            </View>

            {mode === "login" && (
              <Pressable style={styles.forgot}>
                <Text style={styles.forgotText}>Forgot password?</Text>
              </Pressable>
            )}

            <Pressable
  style={[styles.button, loading && { opacity: 0.6 }]}
  onPress={handleAuth}
  disabled={loading}
>
  {message !== "" && (
  <Text style={{ color: "#DC2626", marginBottom: 15, fontSize: 13 }}>
    {message}
  </Text>
)}
              <Text style={styles.buttonText}>
  {loading
    ? "Please wait..."
    : mode === "login"
      ? "Sign In"
      : "Create My Account"}
</Text>
              <Text style={styles.arrow}> →</Text>
            </Pressable>

            <Text style={styles.security}>
              🔒 Your account is protected by secure authentication.
            </Text>
          </View>

          <Text style={styles.footer}>
            Recharge worldwide. Stay connected.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 35,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 30,
  },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: "#E8F0FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  logoIcon: {
    fontSize: 40,
  },
  brand: {
    fontSize: 25,
    fontWeight: "900",
    color: "#123B78",
    letterSpacing: 2,
  },
  tagline: {
    marginTop: 8,
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 24,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  heading: {
    fontSize: 26,
    fontWeight: "800",
    color: "#0F172A",
  },
  subtitle: {
    fontSize: 14,
    color: "#64748B",
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 24,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    padding: 5,
    borderRadius: 13,
    marginBottom: 25,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 10,
  },
  activeTab: {
    backgroundColor: "#FFFFFF",
    elevation: 2,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
  },
  activeTabText: {
    color: "#1555A5",
  },
  field: {
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 9,
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 15,
    color: "#0F172A",
    backgroundColor: "#FFFFFF",
  },
  passwordContainer: {
    height: 54,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
  },
  passwordInput: {
    flex: 1,
    fontSize: 15,
    color: "#0F172A",
  },
  showText: {
    color: "#1555A5",
    fontWeight: "700",
    fontSize: 13,
  },
  forgot: {
    alignSelf: "flex-end",
    marginBottom: 22,
  },
  forgotText: {
    color: "#1555A5",
    fontWeight: "700",
    fontSize: 13,
  },
  button: {
    height: 56,
    backgroundColor: "#1555A5",
    borderRadius: 13,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 16,
  },
  arrow: {
    color: "#FFFFFF",
    fontSize: 20,
  },
  security: {
    marginTop: 22,
    textAlign: "center",
    fontSize: 11,
    color: "#94A3B8",
  },
  footer: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 12,
    marginTop: 25,
  },
});
