import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Alert,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../context/AuthContext';
import { getApiUrl, setApiUrl } from '../api/client';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('admin@erp.com');
  const [password, setPassword] = useState('password');
  const [serverUrl, setServerUrl] = useState('');
  const [showServer, setShowServer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { (async () => setServerUrl(await getApiUrl()))(); }, []);

  const onLogin = async () => {
    setError('');
    if (!email || !password) { setError('Email and password are required.'); return; }
    setLoading(true);
    try {
      if (serverUrl.trim()) await setApiUrl(serverUrl);
      await login(email.trim(), password);
    } catch (e) {
      setError(e?.message || e?.error || 'Login failed. Check server URL and credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#eef2ff' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.logoWrap}>
            <Ionicons name="cart" size={36} color="#4f46e5" />
          </View>
          <Text style={styles.title}>ERP POS</Text>
          <Text style={styles.subtitle}>Sign in to your account</Text>

          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="admin@erp.com"
            placeholderTextColor="#9ca3af"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Password"
            placeholderTextColor="#9ca3af"
          />

          <TouchableOpacity style={styles.serverToggle} onPress={() => setShowServer((v) => !v)}>
            <Ionicons name={showServer ? 'chevron-up' : 'server-outline'} size={16} color="#4f46e5" />
            <Text style={styles.serverToggleText}>{showServer ? 'Hide server settings' : 'Server settings'}</Text>
          </TouchableOpacity>

          {showServer ? (
            <View style={styles.serverBox}>
              <Text style={styles.label}>API Server URL</Text>
              <TextInput
                style={styles.input}
                value={serverUrl}
                onChangeText={setServerUrl}
                autoCapitalize="none"
                placeholder="http://10.132.42.107:8084/api/v1"
                placeholderTextColor="#9ca3af"
              />
              <Text style={styles.hint}>
                Use your computer's LAN IP so the tablet can connect. Example: http://10.132.42.107:8084/api/v1
              </Text>
            </View>
          ) : null}

          <TouchableOpacity style={[styles.button, loading && styles.buttonDisabled]} onPress={onLogin} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign In</Text>}
          </TouchableOpacity>
        </View>
        <Text style={styles.footer}>Connect your tablet to the same Wi‑Fi as the ERP server.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 24, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, elevation: 4 },
  logoWrap: { width: 64, height: 64, borderRadius: 16, backgroundColor: '#eef2ff', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12 },
  title: { fontSize: 28, fontWeight: '700', color: '#111827', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#6b7280', textAlign: 'center', marginBottom: 20, marginTop: 4 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#111827', backgroundColor: '#f9fafb' },
  button: { backgroundColor: '#4f46e5', borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 20 },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  errorBox: { backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1, borderRadius: 8, padding: 10, marginBottom: 8 },
  errorText: { color: '#b91c1c', fontSize: 13 },
  serverToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 },
  serverToggleText: { color: '#4f46e5', fontSize: 13, fontWeight: '600' },
  serverBox: { marginTop: 4, padding: 12, backgroundColor: '#f8fafc', borderRadius: 10, borderWidth: 1, borderColor: '#e5e7eb' },
  hint: { fontSize: 12, color: '#6b7280', marginTop: 8, lineHeight: 18 },
  footer: { textAlign: 'center', color: '#6b7280', fontSize: 12, marginTop: 16 },
});
