import React, { useState } from "react";
import {
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useColors } from "@/hooks/useColors";
import { supabase } from "@/lib/supabase";

const { width } = Dimensions.get("window");

type Mode = "options" | "email" | "phone" | "otp";

export default function LoginScreen() {
  const colors = useColors();
  const [mode, setMode] = useState<Mode>("options");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);

  async function handleGoogleSignIn() {
    setLoading(true); setError("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google" });
    if (error) setError(error.message);
    setLoading(false);
  }

  async function handleEmailAuth() {
    if (!email.trim() || !password.trim()) { setError("Enter email and password"); return; }
    if (password.length < 6) { setError("Password must be at least 6 characters"); return; }
    setLoading(true); setError("");
    const fn = isSignUp
      ? supabase.auth.signUp({ email: email.trim(), password })
      : supabase.auth.signInWithPassword({ email: email.trim(), password });
    const { error } = await fn;
    if (error) setError(error.message);
    else await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setLoading(false);
  }

  async function handleSendOTP() {
    const fullPhone = `+91${phone.replace(/\D/g, "")}`;
    if (phone.length < 10) { setError("Enter a valid 10-digit number"); return; }
    setLoading(true); setError("");
    const { error } = await supabase.auth.signInWithOtp({ phone: fullPhone });
    if (error) setError(error.message);
    else setMode("otp");
    setLoading(false);
  }

  async function handleVerifyOTP() {
    const fullPhone = `+91${phone.replace(/\D/g, "")}`;
    setLoading(true); setError("");
    const { error } = await supabase.auth.verifyOtp({ phone: fullPhone, token: otp, type: "sms" });
    if (error) setError(error.message);
    else await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setLoading(false);
  }

  function back() { setMode("options"); setError(""); setPassword(""); setOtp(""); }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={["#4F46E522", "#0F0F13"]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.6 }}
      />

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.inner}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* Logo */}
          <View style={styles.logoWrap}>
            <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
              <Text style={styles.logoRupee}>₹</Text>
            </View>
            <Text style={[styles.appName, { color: colors.foreground }]}>BharatSplit</Text>
            <Text style={[styles.tagline, { color: colors.mutedForeground }]}>Split bills, not friendships</Text>
          </View>

          {/* Options screen */}
          {mode === "options" && (
            <View style={styles.options}>
              <TouchableOpacity
                style={[styles.googleBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={handleGoogleSignIn}
                disabled={loading}
                activeOpacity={0.85}
              >
                <Text style={styles.googleG}>G</Text>
                <Text style={[styles.googleText, { color: colors.foreground }]}>Continue with Google</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.googleBtn, { backgroundColor: colors.card, borderColor: colors.border, marginTop: 12 }]}
                onPress={() => setMode("email")}
                activeOpacity={0.85}
              >
                <Feather name="mail" size={18} color={colors.primary} />
                <Text style={[styles.googleText, { color: colors.foreground }]}>Continue with Email</Text>
              </TouchableOpacity>

              <View style={styles.divider}>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                <Text style={[styles.dividerText, { color: colors.mutedForeground }]}>or</Text>
                <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              </View>

              <TouchableOpacity
                style={[styles.phoneBtn, { backgroundColor: colors.primary }]}
                onPress={() => setMode("phone")}
                activeOpacity={0.85}
              >
                <Feather name="smartphone" size={18} color="#fff" />
                <Text style={styles.phoneBtnText}>Use Phone Number</Text>
              </TouchableOpacity>

              <Text style={[styles.terms, { color: colors.placeholder }]}>
                By continuing you agree to our Terms & Privacy Policy
              </Text>
            </View>
          )}

          {/* Email / Password */}
          {mode === "email" && (
            <View style={styles.formWrap}>
              <Text style={[styles.formTitle, { color: colors.foreground }]}>
                {isSignUp ? "Create account" : "Welcome back"}
              </Text>
              <Text style={[styles.formSub, { color: colors.mutedForeground }]}>
                {isSignUp ? "Sign up with your email" : "Sign in to your account"}
              </Text>

              <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="mail" size={16} color={colors.placeholder} style={{ marginRight: 10 }} />
                <TextInput
                  style={[styles.textInput, { color: colors.foreground, flex: 1 }]}
                  value={email}
                  onChangeText={t => { setEmail(t); setError(""); }}
                  placeholder="you@example.com"
                  placeholderTextColor={colors.placeholder}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  autoFocus
                />
              </View>

              <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border, marginTop: 12 }]}>
                <Feather name="lock" size={16} color={colors.placeholder} style={{ marginRight: 10 }} />
                <TextInput
                  style={[styles.textInput, { color: colors.foreground, flex: 1 }]}
                  value={password}
                  onChangeText={t => { setPassword(t); setError(""); }}
                  placeholder="Password (min 6 chars)"
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry={!showPass}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                />
                <TouchableOpacity onPress={() => setShowPass(v => !v)}>
                  <Feather name={showPass ? "eye-off" : "eye"} size={16} color={colors.placeholder} />
                </TouchableOpacity>
              </View>

              {error ? <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text> : null}

              <TouchableOpacity
                style={[styles.submitBtn, { backgroundColor: loading ? colors.elevated : colors.primary, marginTop: 20 }]}
                onPress={handleEmailAuth}
                disabled={loading}
                activeOpacity={0.85}
              >
                <Text style={styles.submitText}>
                  {loading ? (isSignUp ? "Creating..." : "Signing in...") : (isSignUp ? "Create Account" : "Sign In")}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => { setIsSignUp(v => !v); setError(""); }} style={styles.backLink}>
                <Text style={[styles.backLinkText, { color: colors.primary }]}>
                  {isSignUp ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={back} style={styles.backLink}>
                <Text style={[styles.backLinkText, { color: colors.mutedForeground }]}>← Back</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Phone OTP */}
          {mode === "phone" && (
            <View style={styles.formWrap}>
              <Text style={[styles.formTitle, { color: colors.foreground }]}>Enter your number</Text>
              <Text style={[styles.formSub, { color: colors.mutedForeground }]}>We'll send you a verification code</Text>

              <View style={[styles.phoneInputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.countryCode, { color: colors.foreground }]}>🇮🇳 +91</Text>
                <TextInput
                  style={[styles.phoneInput, { color: colors.foreground }]}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="9876543210"
                  placeholderTextColor={colors.placeholder}
                  keyboardType="phone-pad"
                  maxLength={10}
                  autoFocus
                />
              </View>

              {error ? <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text> : null}

              <TouchableOpacity
                style={[styles.submitBtn, { backgroundColor: loading ? colors.elevated : colors.primary }]}
                onPress={handleSendOTP}
                disabled={loading}
                activeOpacity={0.85}
              >
                <Text style={styles.submitText}>{loading ? "Sending..." : "Send OTP"}</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={back} style={styles.backLink}>
                <Text style={[styles.backLinkText, { color: colors.mutedForeground }]}>← Back</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* OTP verify */}
          {mode === "otp" && (
            <View style={styles.formWrap}>
              <Text style={[styles.formTitle, { color: colors.foreground }]}>Enter OTP</Text>
              <Text style={[styles.formSub, { color: colors.mutedForeground }]}>Sent to +91 {phone}</Text>

              <TextInput
                style={[styles.otpInput, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                value={otp}
                onChangeText={setOtp}
                placeholder="------"
                placeholderTextColor={colors.placeholder}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                textAlign="center"
              />

              {error ? <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text> : null}

              <TouchableOpacity
                style={[styles.submitBtn, { backgroundColor: loading ? colors.elevated : colors.primary }]}
                onPress={handleVerifyOTP}
                disabled={loading}
                activeOpacity={0.85}
              >
                <Text style={styles.submitText}>{loading ? "Verifying..." : "Verify OTP"}</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => { setMode("phone"); setOtp(""); setError(""); }} style={styles.backLink}>
                <Text style={[styles.backLinkText, { color: colors.mutedForeground }]}>Resend OTP</Text>
              </TouchableOpacity>
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 28, paddingTop: 80, paddingBottom: 40 },
  logoWrap: { alignItems: "center", marginBottom: 56 },
  logoCircle: { width: 80, height: 80, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: 16, shadowColor: "#6366F1", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 20 },
  logoRupee: { fontSize: 40, color: "#fff", fontFamily: "Inter_700Bold" },
  appName: { fontSize: 32, fontFamily: "Inter_700Bold", marginBottom: 8 },
  tagline: { fontSize: 16, fontFamily: "Inter_400Regular" },
  options: { gap: 0 },
  googleBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", borderRadius: 14, borderWidth: 1, paddingVertical: 16, gap: 12 },
  googleG: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#4285F4" },
  googleText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: 20, gap: 12 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  phoneBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", borderRadius: 14, paddingVertical: 16, gap: 10, marginBottom: 24 },
  phoneBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#fff" },
  terms: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 18 },
  formWrap: { gap: 0 },
  formTitle: { fontSize: 24, fontFamily: "Inter_700Bold", marginBottom: 8 },
  formSub: { fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 28 },
  inputRow: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 14 },
  textInput: { fontSize: 16, fontFamily: "Inter_400Regular" },
  phoneInputRow: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, marginBottom: 14 },
  countryCode: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginRight: 12, paddingVertical: 16 },
  phoneInput: { flex: 1, fontSize: 18, fontFamily: "Inter_400Regular", paddingVertical: 16, letterSpacing: 2 },
  otpInput: { borderRadius: 14, borderWidth: 1, paddingVertical: 18, fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: 10, marginBottom: 14 },
  error: { fontSize: 13, fontFamily: "Inter_500Medium", marginTop: 10, marginBottom: 4 },
  submitBtn: { borderRadius: 14, paddingVertical: 16, alignItems: "center", marginBottom: 16 },
  submitText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  backLink: { alignItems: "center", paddingVertical: 8 },
  backLinkText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
