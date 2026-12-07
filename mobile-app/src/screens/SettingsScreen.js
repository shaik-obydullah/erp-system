import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ScrollView, ActivityIndicator } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';
import { getApiUrl, setApiUrl } from '../api/client';

export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const { projectName, currencySign, vatPercentage, refreshConfig } = useConfig();
  const [serverUrl, setServerUrlState] = useState('');
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { (async () => setServerUrlState(await getApiUrl()))(); }, []);

  const saveUrl = async () => {
    if (!serverUrl.trim()) { Alert.alert('Error', 'Server URL cannot be empty.'); return; }
    setSaving(true);
    try {
      const clean = await setApiUrl(serverUrl);
      setServerUrlState(clean);
      Alert.alert('Saved', 'Server URL updated. New requests will use this address.');
    } catch (e) {
      Alert.alert('Error', e?.message || 'Failed to save URL.');
    } finally { setSaving(false); }
  };

  const onRefreshConfig = async () => {
    setRefreshing(true);
    try {
      await refreshConfig();
      Alert.alert('Refreshed', 'Configuration reloaded from server.');
    } catch (e) {
      Alert.alert('Error', e?.message || 'Failed to refresh config.');
    } finally { setRefreshing(false); }
  };

  const confirmLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <View style={styles.card}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}><Ionicons name="person" size={24} color="#4f46e5" /></View>
          <View>
            <Text style={styles.name}>{user?.name || 'Admin'}</Text>
            <Text style={styles.meta}>Signed in</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Server Connection</Text>
        <Text style={styles.label}>API Base URL</Text>
        <TextInput
          style={styles.input}
          value={serverUrl}
          onChangeText={setServerUrlState}
          autoCapitalize="none"
          placeholder="http://192.168.1.100:8084/api/v1"
        />
        <Text style={styles.hint}>
          Set this to your ERP server's LAN IP so your tablet can connect. Make sure the tablet and server are on the same Wi‑Fi.
        </Text>
        <TouchableOpacity style={[styles.primaryBtn, saving && { opacity: 0.7 }]} onPress={saveUrl} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Save Server URL</Text>}
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>App Configuration</Text>
        <Row label="Project" value={projectName || '-'} />
        <Row label="Currency" value={currencySign || '-'} />
        <Row label="VAT %" value={String(vatPercentage ?? 0)} />
        <TouchableOpacity style={[styles.secondaryBtn, refreshing && { opacity: 0.7 }]} onPress={onRefreshConfig} disabled={refreshing}>
          {refreshing ? <ActivityIndicator color="#4f46e5" /> : <Text style={styles.secondaryBtnText}>Refresh from Server</Text>}
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={confirmLogout}>
        <Ionicons name="log-out-outline" size={18} color="#dc2626" />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>

      <Text style={styles.footer}>ERP Mobile POS v1.0.0</Text>
    </ScrollView>
  );
}

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#eef2ff', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 17, fontWeight: '700', color: '#111827' },
  meta: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#111827' },
  hint: { fontSize: 12, color: '#6b7280', marginTop: 8, lineHeight: 18 },
  primaryBtn: { backgroundColor: '#4f46e5', borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 14 },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  secondaryBtn: { borderWidth: 1, borderColor: '#c7d2fe', borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 14, backgroundColor: '#eef2ff' },
  secondaryBtnText: { color: '#4f46e5', fontWeight: '700', fontSize: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  rowLabel: { color: '#6b7280', fontSize: 14 },
  rowValue: { color: '#111827', fontSize: 14, fontWeight: '600' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', borderRadius: 10, paddingVertical: 14, marginTop: 4 },
  logoutText: { color: '#dc2626', fontWeight: '700', fontSize: 15 },
  footer: { textAlign: 'center', color: '#9ca3af', fontSize: 12, marginTop: 16, marginBottom: 24 },
});
